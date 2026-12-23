import * as anchor from "@coral-xyz/anchor";
import { BN, Program } from "@coral-xyz/anchor";
import {
  Connection,
  PublicKey,
  Keypair,
  ComputeBudgetProgram,
  AccountMeta,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getAccount,
} from "@solana/spl-token";
import {
  Raydium,
  DEVNET_PROGRAM_ID,
  DEV_API_URLS,
  PoolUtils,
  getPdaExBitmapAccount,
} from "@raydium-io/raydium-sdk-v2";
import * as fs from "fs";
import { SimpleVault } from "../../target/types/simple_vault";

const UNIT = 1_000_000;
const CLMM = DEVNET_PROGRAM_ID.CLMM_PROGRAM_ID;
const MEMO = new PublicKey(
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"
);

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

  if (
    config.cluster !== "devnet" ||
    !connection.rpcEndpoint.includes("devnet")
  ) {
    throw new Error("Devnet only");
  }

  if (false) {
    throw new Error("Sync already recorded");
  }

  const mintA = new PublicKey(config.tokenA);
  const mintB = new PublicKey(config.tokenB);
  const poolId = new PublicKey(config.poolId);

  const pda = (seed: string) =>
    PublicKey.findProgramAddressSync(
      [Buffer.from(seed), mintA.toBuffer()],
      program.programId
    )[0];

  const state = pda("vault");
  const accA = pda("vault_tokens");
  const accB = pda("vault_tokens_b");

  const fetchVault = () =>
    program.account.vaultState.fetch(state);

  const balance = async (account: PublicKey) =>
    Number((await getAccount(connection, account)).amount) / UNIT;

  const initial = await fetchVault();

  if (!initial.admin.equals(admin.publicKey)) {
    throw new Error("Wrong administrator");
  }


  if (
    !initial.inMarket ||
    !initial.positionNftMint.equals(PublicKey.default)
  ) {
    throw new Error("Close the active position first");
  }

  const accountB = await getAccount(connection, accB);

  if (
    !accountB.owner.equals(state) ||
    !accountB.mint.equals(mintB) ||
    accountB.amount === BigInt(0)
  ) {
    throw new Error("Invalid TOKEN_B balance");
  }

  const raydium = await Raydium.load({
    owner: admin,
    connection,
    cluster: "devnet",
    disableFeatureCheck: true,
    disableLoadToken: true,
    blockhashCommitment: "finalized",
    urlConfigs: DEV_API_URLS,
  });

  const writable = (pubkey: PublicKey): AccountMeta => ({
    pubkey,
    isSigner: false,
    isWritable: true,
  });

  async function buildSwap(
    amount: BN,
    minimum?: BN,
    signer: Keypair = admin
  ) {
    const {
      poolInfo: info,
      poolKeys,
      computePoolInfo,
      tickData,
    } = await raydium.clmm.getPoolInfoFromRpc(
      poolId.toBase58()
    );

    const mints = [info.mintA.address, info.mintB.address];

    if (
      !mints.includes(mintA.toBase58()) ||
      !mints.includes(mintB.toBase58())
    ) {
      throw new Error("Wrong pool");
    }

    const out =
      info.mintA.address === mintB.toBase58()
        ? info.mintB
        : info.mintA;

    const quote = PoolUtils.computeAmountOutFormat({
      poolInfo: computePoolInfo,
      tickArrayCache: tickData[poolId.toBase58()],
      amountIn: amount,
      tokenOut: out,
      slippage: 0.01,
      epochInfo: await raydium.fetchEpochInfo(),
    } as any);

    const poolVault = (mint: PublicKey) =>
      new PublicKey(
        info.mintA.address === mint.toBase58()
          ? poolKeys.vault.A
          : poolKeys.vault.B
      );

    const minOut = minimum ?? quote.minAmountOut.amount.raw;

    const builder = program.methods
      .swap(new BN("18446744073709551615"), minOut, false)
      .accounts({
        admin: signer.publicKey,
        vaultState: state,
        vaultTokenAccount: accA,
        vaultTokenAccountB: accB,
        ammConfig: new PublicKey(poolKeys.config.id),
        poolState: poolId,
        inputVault: poolVault(mintB),
        outputVault: poolVault(mintA),
        observationState: computePoolInfo.observationId,
        inputVaultMint: mintB,
        outputVaultMint: mintA,
        clmmProgram: CLMM,
        tokenProgram: TOKEN_PROGRAM_ID,
        tokenProgram2022: TOKEN_2022_PROGRAM_ID,
        memoProgram: MEMO,
      } as any)
      .remainingAccounts([
        writable(
          getPdaExBitmapAccount(CLMM, poolId).publicKey
        ),
        ...quote.remainingAccounts.map(writable),
      ])
      .preInstructions([
        ComputeBudgetProgram.setComputeUnitLimit({
          units: 1_000_000,
        }),
      ])
      .signers(signer === admin ? [] : [signer]);

    return { builder, minOut };
  }


  const before = {
    tokenA: await balance(accA),
    tokenB: await balance(accB),
    totalTokens: initial.totalTokens.toNumber() / UNIT,
    inMarket: initial.inMarket,
  };

  console.log("Before sync:", before);

  const allB = new BN(
    (await getAccount(connection, accB)).amount.toString()
  );

  const reverse = await buildSwap(allB);

  const syncIx = await program.methods
    .syncVault()
    .accounts({
      admin: admin.publicKey,
      vaultState: state,
      vaultTokenAccount: accA,
      vaultTokenAccountB: accB,
    } as any)
    .instruction();

  console.log("Swapping all TOKEN_B:", allB.toNumber() / UNIT);
  console.log("Minimum TOKEN_A output:", reverse.minOut.toNumber() / UNIT);


  const readline = require("readline/promises");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const answer = await rl.question(
    "Type YES to synchronize vault: "
  );

  rl.close();

  if (answer !== "YES") {
    console.log("Cancelled");
    return;
  }

  const tx = await reverse.builder
    .postInstructions([syncIx])
    .rpc();

  console.log("Swap B to A + Sync transaction:", tx);

  config.adminSyncEvidence = {
    tx,
    before,
    minimumOutput: reverse.minOut.toNumber() / UNIT,
    slippageTolerance: 0.01,
  };

  const save = () => fs.writeFileSync(
    "devnet-pool.json",
    JSON.stringify(config, null, 2) + "\n"
  );

  save();

  const finalState = await fetchVault();
  const realA = (await getAccount(connection, accA)).amount;
  const realB = (await getAccount(connection, accB)).amount;

  const after = {
    tokenA: Number(realA) / UNIT,
    tokenB: Number(realB) / UNIT,
    totalTokens: finalState.totalTokens.toNumber() / UNIT,
    totalShares: finalState.totalShares.toNumber() / UNIT,
    inMarket: finalState.inMarket,
  };

  console.log("After sync:", after);

  if (
    realB !== BigInt(0) ||
    finalState.inMarket ||
    !finalState.positionNftMint.equals(PublicKey.default) ||
    finalState.totalTokens.toString() !== realA.toString() ||
    !finalState.totalShares.eq(initial.totalShares)
  ) {
    throw new Error("Vault synchronization verification failed");
  }

  const sharePrice = after.totalShares > 0
    ? after.totalTokens / after.totalShares
    : 1;

  Object.assign(config.adminSyncEvidence, {
    after,
    sharePrice,
    verified: true,
  });

  save();

  console.log("TOKEN_B balance zero: PASS");
  console.log("Vault accounting synchronized: PASS");
  console.log("Shares preserved: PASS");
  console.log("Normal vault mode restored: PASS");
  console.log("Share price:", sharePrice);
  console.log("Admin synchronization evidence saved");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
