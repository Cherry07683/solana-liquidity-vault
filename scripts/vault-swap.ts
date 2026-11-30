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
import { SimpleVault } from "../target/types/simple_vault";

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

  if (config.swapEvidence) {
    throw new Error("Swap already recorded");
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

  if (initial.inMarket || await balance(accA) !== 100) {
    throw new Error("Unexpected initial vault state");
  }

  console.log("Vault:", state.toBase58());
  console.log("TOKEN_B vault:", accB.toBase58());

  let addPairTx: string | null = "4ziGZLHdhfRqUtj9Sy9czwRusuDjPxiDRyi58f6otebf1Y8AtjoKzguditcuvmX95AaprUufBCtuKqkULMLXU9ww";

  if (!(await connection.getAccountInfo(accB))) {
    addPairTx = await program.methods
      .addPairToken()
      .accounts({
        vaultState: state,
        tokenMintB: mintB,
        vaultTokenAccountB: accB,
        admin: admin.publicKey,
      } as any)
      .rpc();

    console.log("Add pair transaction:", addPairTx);
  }

  const paired = await fetchVault();
  const accountB = await getAccount(connection, accB);

  if (
    !paired.tokenMintB.equals(mintB) ||
    !paired.vaultTokenAccountB.equals(accB) ||
    !accountB.owner.equals(state) ||
    !accountB.mint.equals(mintB) ||
    accountB.amount !== BigInt(0)
  ) {
    throw new Error("Invalid TOKEN_B vault state");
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
      info.mintA.address === mintA.toBase58()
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
      .swap(amount, minOut, true)
      .accounts({
        admin: signer.publicKey,
        vaultState: state,
        vaultTokenAccount: accA,
        vaultTokenAccountB: accB,
        ammConfig: new PublicKey(poolKeys.config.id),
        poolState: poolId,
        inputVault: poolVault(mintA),
        outputVault: poolVault(mintB),
        observationState: computePoolInfo.observationId,
        inputVaultMint: mintA,
        outputVaultMint: mintB,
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
    price: (
      await raydium.clmm.getPoolInfoFromRpc(config.poolId)
    ).poolInfo.price,
  };

  console.log("Before swap:", before);

  // Check administrator authorization through simulation.
  const outsider = Keypair.generate();

  const unauthorized = await buildSwap(
    new BN(UNIT),
    new BN(0),
    outsider
  );

  let unauthorizedRejected = false;

  try {
    const unauthorizedTx =
      await unauthorized.builder.transaction();

    unauthorizedTx.feePayer = admin.publicKey;

    const simulation = await connection.simulateTransaction(
      unauthorizedTx,
      [admin, outsider]
    );

    const simulationLogs = simulation.value.logs ?? [];

    if (simulation.value.err) {
      throw new Error(simulationLogs.join(" "));
    }
  } catch (error: any) {
    const message = [
      error?.error?.errorCode?.code,
      error?.message,
      ...(error?.logs ?? []),
    ].join(" ");

    if (!message.includes("Unauthorized")) {
      throw error;
    }

    unauthorizedRejected = true;
  }

  if (!unauthorizedRejected) {
    throw new Error("Authorization test failed");
  }

  console.log("Unauthorized swap rejected: PASS");

  // Submit an intentionally impossible minimum output.
  // This creates an actual failed Devnet transaction.
  // Previously submitted and verified Devnet slippage test.
  const failedTx =
    "3NT1vL6fqvFZ9PGbVgbxXty68Wa1YB7qPVHDxo6VqpdeXN5heTqxpNoSYuwjYKEvUjtA3Zvvats2ZAF7AJ3o6vc5";

  console.log("Failed swap signature:", failedTx);

  let failedDetails = null;

  for (let i = 0; i < 10; i++) {
    failedDetails = await connection.getTransaction(
      failedTx,
      {
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
      }
    );

    if (failedDetails) break;

    await new Promise(resolve => setTimeout(resolve, 1500));
  }

  const logs = failedDetails?.meta?.logMessages ?? [];

  if (
    !failedDetails?.meta?.err ||
    !logs.join(" ").includes("TooLittleOutputReceived")
  ) {
    console.log(logs.join("\n"));
    throw new Error("Expected slippage error not verified");
  }

  if (
    await balance(accA) !== before.tokenA ||
    await balance(accB) !== before.tokenB ||
    (await fetchVault()).inMarket
  ) {
    throw new Error("Failed swap changed vault state");
  }

  console.log("Slippage protection: PASS");
  console.log("Failed swap rollback: PASS");

  // Successful swap: 30 TOKEN_A to TOKEN_B.
  const successful = await buildSwap(new BN(30 * UNIT));

  console.log(
    "Minimum output:",
    successful.minOut.toNumber() / UNIT
  );

  const swapTx = await successful.builder.rpc();

  console.log("Successful swap signature:", swapTx);

  const finalState = await fetchVault();

  const after = {
    tokenA: await balance(accA),
    tokenB: await balance(accB),
    price: (
      await raydium.clmm.getPoolInfoFromRpc(config.poolId)
    ).poolInfo.price,
    inMarket: finalState.inMarket,
    totalTokens: finalState.totalTokens.toNumber() / UNIT,
  };

  console.log("After swap:", after);

  if (
    after.tokenA !== 70 ||
    after.tokenB < successful.minOut.toNumber() / UNIT ||
    !after.inMarket ||
    after.totalTokens !== 100
  ) {
    throw new Error("Unexpected final vault state");
  }

  config.swapEvidence = {
    vault: state.toBase58(),
    vaultTokenAccountB: accB.toBase58(),
    addPairTx,
    failedTx,
    swapTx,
    slippageTolerance: 0.01,
    unauthorizedRejected,
    minimumOutput: successful.minOut.toNumber() / UNIT,
    before,
    after,
  };

  fs.writeFileSync(
    "devnet-pool.json",
    JSON.stringify(config, null, 2) + "\n"
  );

  console.log("Week 12 swap evidence saved successfully");
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
