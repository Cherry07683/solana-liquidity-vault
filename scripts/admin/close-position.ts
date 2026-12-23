import * as anchor from "@coral-xyz/anchor";
import { BN, Program } from "@coral-xyz/anchor";
import {
  Connection,
  PublicKey,
  ComputeBudgetProgram,
  SystemProgram,
  Keypair,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getAccount,
} from "@solana/spl-token";
import {
  Raydium,
  DEV_API_URLS,
  TxVersion,
  PoolUtils,
  TickUtils,
  PositionInfoLayout,
  getPdaTickArrayAddress,
  getPdaExBitmapAccount,
} from "@raydium-io/raydium-sdk-v2";
import * as fs from "fs";
import { SimpleVault } from "../../target/types/simple_vault";

async function main() {
  const env = anchor.AnchorProvider.env();
  const connection = new Connection(
    env.connection.rpcEndpoint, "confirmed"
  );

  const provider = new anchor.AnchorProvider(
    connection, env.wallet,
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

  const evidence = config.adminPositionEvidence;

  if (config.cluster !== "devnet" || !evidence?.ownershipVerified) {
    throw new Error("Verified Devnet position required");
  }

  if (evidence.closeTx) {
    throw new Error("Position management already started");
  }

  const UNIT = 1_000_000;
  const mintA = new PublicKey(config.tokenA);
  const mintB = new PublicKey(config.tokenB);
  const CLMM = new PublicKey(config.clmmProgram);
  const poolId = new PublicKey(config.poolId);

  const derive = (seed: string) =>
    PublicKey.findProgramAddressSync(
      [Buffer.from(seed), mintA.toBuffer()],
      program.programId
    )[0];

  const state = derive("vault");
  const accA = derive("vault_tokens");
  const accB = derive("vault_tokens_b");

  const nftMint = new PublicKey(evidence.nftMint);
  const personalPosition = new PublicKey(
    evidence.personalPosition
  );

  const fetchVault = () =>
    program.account.vaultState.fetch(state);

  const initial = await fetchVault();

  if (
    !initial.admin.equals(admin.publicKey) ||
    !initial.positionNftMint.equals(nftMint)
  ) {
    throw new Error("Wrong administrator or position");
  }

  const save = () => fs.writeFileSync(
    "devnet-pool.json",
    JSON.stringify(config, null, 2) + "\n"
  );

  const balances = async () => ({
    tokenA: Number(
      (await getAccount(connection, accA)).amount
    ) / UNIT,
    tokenB: Number(
      (await getAccount(connection, accB)).amount
    ) / UNIT,
  });

  const liquidity = async () => {
    const account = await connection.getAccountInfo(
      personalPosition
    );

    if (!account) throw new Error("Position not found");

    return PositionInfoLayout.decode(
      account.data
    ).liquidity.toString();
  };

  const raydium = await Raydium.load({
    owner: admin,
    connection,
    cluster: "devnet",
    disableFeatureCheck: true,
    disableLoadToken: true,
    blockhashCommitment: "finalized",
    urlConfigs: DEV_API_URLS,
  });

  const poolInfo = () =>
    raydium.clmm.getPoolInfoFromRpc(config.poolId);

  const { poolKeys } = await poolInfo();

  const startIndex = (tick: number) =>
    TickUtils.getTickArrayStartIndexByTick(tick, 60);

  const accounts = {
    admin: admin.publicKey,
    vaultState: state,
    vaultTokenAccount: accA,
    vaultTokenAccountB: accB,
    poolState: poolId,
    positionNftMint: nftMint,
    positionNftAccount: new PublicKey(evidence.nftAccount),
    personalPosition,
    tokenVault0: new PublicKey(poolKeys.vault.A),
    tokenVault1: new PublicKey(poolKeys.vault.B),
    tickArrayLower: getPdaTickArrayAddress(
      CLMM, poolId, startIndex(evidence.tickLower)
    ).publicKey,
    tickArrayUpper: getPdaTickArrayAddress(
      CLMM, poolId, startIndex(evidence.tickUpper)
    ).publicKey,
    vault0Mint: new PublicKey(poolKeys.mintA.address),
    vault1Mint: new PublicKey(poolKeys.mintB.address),
    clmmProgram: CLMM,
    tokenProgram: TOKEN_PROGRAM_ID,
    tokenProgram2022: TOKEN_2022_PROGRAM_ID,
    memoProgram: new PublicKey(
      "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"
    ),
    systemProgram: SystemProgram.programId,
  };

  const remaining = [{
    pubkey: getPdaExBitmapAccount(CLMM, poolId).publicKey,
    isSigner: false,
    isWritable: true,
  }];

  const cu = ComputeBudgetProgram.setComputeUnitLimit({
    units: 1_000_000,
  });


  console.log("Closing Devnet position:", nftMint.toBase58());
  console.log("Minimum output: 0 for both tokens (demo only)");

  const readline = require("readline/promises");
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const answer = await rl.question(
    "Type YES to confirm: "
  );

  rl.close();

  if (answer !== "YES") {
    console.log("Cancelled");
    return;
  }

  const beforeClose = await balances();

  const closeTx = await program.methods
    .closePosition(new BN(0), new BN(0))
    .accounts(accounts as any)
    .remainingAccounts(remaining)
    .preInstructions([cu])
    .rpc();

  evidence.closeTx = closeTx;
  save();

  console.log("Close position transaction:", closeTx);

  const afterClose = await balances();
  const finalState = await fetchVault();

  if (
    !finalState.positionNftMint.equals(PublicKey.default) ||
    await connection.getAccountInfo(personalPosition) ||
    afterClose.tokenA <= beforeClose.tokenA ||
    afterClose.tokenB <= beforeClose.tokenB
  ) {
    throw new Error("Close position verification failed");
  }

  Object.assign(evidence, {
    beforeClose,
    afterClose,
    positionClosed: true,
    inMarketAfterClose: finalState.inMarket,
  });

  save();

  console.log("After closing:", afterClose);
  console.log("Position closed: PASS");
  console.log("Liquidity returned: PASS");

}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
