import * as anchor from "@coral-xyz/anchor";
import { BN, Program } from "@coral-xyz/anchor";
import {
  Connection,
  PublicKey,
  Keypair,
  ComputeBudgetProgram,
} from "@solana/web3.js";
import {
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  getAccount,
} from "@solana/spl-token";
import {
  Raydium,
  DEV_API_URLS,
  TickUtils,
  PositionInfoLayout,
  getPdaTickArrayAddress,
  getPdaPersonalPositionAddress,
  getPdaExBitmapAccount,
} from "@raydium-io/raydium-sdk-v2";
import Decimal from "decimal.js";
import * as fs from "fs";
import { SimpleVault } from "../../target/types/simple_vault";

async function main() {
  const env = anchor.AnchorProvider.env();

  const connection = new Connection(
    env.connection.rpcEndpoint,
    "confirmed"
  );

  const provider = new anchor.AnchorProvider(
    connection,
    env.wallet,
    {
      commitment: "confirmed",
      preflightCommitment: "confirmed",
    }
  );

  anchor.setProvider(provider);

  const program =
    anchor.workspace.SimpleVault as Program<SimpleVault>;

  const admin = (provider.wallet as anchor.Wallet).payer;

  const config = JSON.parse(
    fs.readFileSync("devnet-pool.json", "utf-8")
  );

  if (config.cluster !== "devnet") {
    throw new Error("Devnet only");
  }

  if (!config.swapEvidence) {
    throw new Error("Complete Week 12 first");
  }

  if (false) {
    throw new Error("Position evidence already exists");
  }

  const UNIT = 1_000_000;
  const CLMM = new PublicKey(config.clmmProgram);
  const poolId = new PublicKey(config.poolId);
  const mintA = new PublicKey(config.tokenA);
  const mintB = new PublicKey(config.tokenB);

  const derive = (seed: string) =>
    PublicKey.findProgramAddressSync(
      [Buffer.from(seed), mintA.toBuffer()],
      program.programId
    )[0];

  const state = derive("vault");
  const accA = derive("vault_tokens");
  const accB = derive("vault_tokens_b");

  const fetchVault = () =>
    program.account.vaultState.fetch(state);

  const balance = async (address: PublicKey) =>
    Number((await getAccount(connection, address)).amount)
      / UNIT;

  const initial = await fetchVault();

  if (!initial.admin.equals(admin.publicKey)) {
    throw new Error("Unauthorized administrator");
  }

  if (!initial.positionNftMint.equals(PublicKey.default)) {
    throw new Error("A position is already open");
  }

  const before = {
    tokenA: await balance(accA),
    tokenB: await balance(accB),
  };

  console.log("Before opening:", before);

  const raydium = await Raydium.load({
    owner: admin,
    connection,
    cluster: "devnet",
    disableFeatureCheck: true,
    disableLoadToken: true,
    blockhashCommitment: "finalized",
    urlConfigs: DEV_API_URLS,
  });

  const { poolInfo: info, poolKeys } =
    await raydium.clmm.getPoolInfoFromRpc(config.poolId);

  const aIsToken0 =
    info.mintA.address === mintA.toBase58();

  if (
    !(
      aIsToken0
        ? info.mintB.address === mintB.toBase58()
        : info.mintA.address === mintB.toBase58() &&
          info.mintB.address === mintA.toBase58()
    )
  ) {
    throw new Error("Wrong pool");
  }

  const lowerPrice = 0.8;
  const upperPrice = 1.25;

  if (
    info.price <= lowerPrice ||
    info.price >= upperPrice
  ) {
    throw new Error("Current price outside selected range");
  }

  const tickAt = (price: number) =>
    TickUtils.getPriceAndTick({
      poolInfo: info,
      price: new Decimal(price),
      baseIn: true,
    }).tick;

  const tickLower = tickAt(lowerPrice);
  const tickUpper = tickAt(upperPrice);

  const startIndex = (tick: number) =>
    TickUtils.getTickArrayStartIndexByTick(tick, 60);

  const nft = Keypair.generate();

  const nftAccount = getAssociatedTokenAddressSync(
    nft.publicKey,
    state,
    true,
    TOKEN_2022_PROGRAM_ID
  );

  const personalPosition =
    getPdaPersonalPositionAddress(
      CLMM,
      nft.publicKey
    ).publicKey;

  const bitmap =
    getPdaExBitmapAccount(CLMM, poolId).publicKey;

  const accounts = {
    admin: admin.publicKey,
    vaultState: state,
    vaultTokenAccount: accA,
    vaultTokenAccountB: accB,
    poolState: poolId,
    positionNftMint: nft.publicKey,
    positionNftAccount: nftAccount,
    personalPosition,
    tickArrayLower: getPdaTickArrayAddress(
      CLMM,
      poolId,
      startIndex(tickLower)
    ).publicKey,
    tickArrayUpper: getPdaTickArrayAddress(
      CLMM,
      poolId,
      startIndex(tickUpper)
    ).publicKey,
    tokenVault0: new PublicKey(poolKeys.vault.A),
    tokenVault1: new PublicKey(poolKeys.vault.B),
    vault0Mint: new PublicKey(info.mintA.address),
    vault1Mint: new PublicKey(info.mintB.address),
    clmmProgram: CLMM,
  };

  const amount0 = new BN(10 * UNIT);

  const amount1 = new BN(
    Math.floor(
      (aIsToken0 ? before.tokenB : before.tokenA) * UNIT
    )
  );

  console.log("Pool price:", info.price);
  console.log("Ticks:", tickLower, tickUpper);
  console.log("Position NFT:", nft.publicKey.toBase58());
  console.log("Personal position:", personalPosition.toBase58());
  console.log("Token 0 maximum:", amount0.toNumber() / UNIT);
  console.log("Token 1 maximum:", amount1.toNumber() / UNIT);


  const readline = require("readline/promises");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const answer = await rl.question(
    "Type YES to open position: "
  );

  rl.close();

  if (answer !== "YES") {
    console.log("Cancelled");
    return;
  }

  const openTx = await program.methods
    .openPosition(
      tickLower,
      tickUpper,
      startIndex(tickLower),
      startIndex(tickUpper),
      amount0,
      amount1,
      true
    )
    .accounts(accounts as any)
    .remainingAccounts([
      {
        pubkey: bitmap,
        isSigner: false,
        isWritable: true,
      },
    ])
    .preInstructions([
      ComputeBudgetProgram.setComputeUnitLimit({
        units: 1_000_000,
      }),
    ])
    .signers([nft])
    .rpc();

  console.log("Open position transaction:", openTx);

  config.adminPositionEvidence = {
    nftMint: nft.publicKey.toBase58(),
    nftAccount: nftAccount.toBase58(),
    personalPosition: personalPosition.toBase58(),
    lowerPrice,
    upperPrice,
    tickLower,
    tickUpper,
    openTx,
    before,
  };

  fs.writeFileSync(
    "devnet-pool.json",
    JSON.stringify(config, null, 2) + "\n"
  );

  const nftInfo = await getAccount(
    connection,
    nftAccount,
    undefined,
    TOKEN_2022_PROGRAM_ID
  );

  const current = await fetchVault();

  const positionInfo =
    await connection.getAccountInfo(personalPosition);

  if (!positionInfo) {
    throw new Error("Position account not found");
  }

  const liquidity = PositionInfoLayout.decode(
    positionInfo.data
  ).liquidity.toString();

  const after = {
    tokenA: await balance(accA),
    tokenB: await balance(accB),
  };

  if (
    !nftInfo.owner.equals(state) ||
    nftInfo.amount !== BigInt(1) ||
    !current.positionNftMint.equals(nft.publicKey) ||
    !current.inMarket ||
    BigInt(liquidity) <= BigInt(0)
  ) {
    throw new Error("Position verification failed");
  }

  for (const address of [accA, accB]) {
    const account = await getAccount(connection, address);

    if (account.delegate !== null) {
      throw new Error("Delegate was not revoked");
    }
  }

  const spent0 = aIsToken0
    ? before.tokenA - after.tokenA
    : before.tokenB - after.tokenB;

  const spent1 = aIsToken0
    ? before.tokenB - after.tokenB
    : before.tokenA - after.tokenA;

  if (
    spent0 <= 0 ||
    spent0 > amount0.toNumber() / UNIT + 0.000001 ||
    spent1 <= 0 ||
    spent1 > amount1.toNumber() / UNIT + 0.000001
  ) {
    throw new Error("Token amount verification failed");
  }

  console.log("After opening:", after);
  console.log("Liquidity:", liquidity);
  console.log("NFT owner:", nftInfo.owner.toBase58());
  console.log("NFT ownership: PASS");
  console.log("Delegate revocation: PASS");
  console.log("Token limits: PASS");

  Object.assign(config.adminPositionEvidence, {
    after,
    liquidity,
    nftOwner: nftInfo.owner.toBase58(),
    ownershipVerified: true,
    delegatesRevoked: true,
    tokenLimitsVerified: true,
  });

  fs.writeFileSync(
    "devnet-pool.json",
    JSON.stringify(config, null, 2) + "\n"
  );

  console.log("Position evidence saved successfully");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
