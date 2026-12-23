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

  if (!initial.positionNftMint.equals(PublicKey.default)) {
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
    !accountB.mint.equals(mintB)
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


  const input = process.argv[2] || "";

  if (!/^[0-9]+([.][0-9]{1,6})?$/.test(input)) {
    throw new Error("Enter a valid TOKEN_A amount");
  }

  const [whole, fraction = ""] = input.split(".");
  const amount = new BN(whole).mul(new BN(UNIT))
    .add(new BN(fraction.padEnd(6, "0")));

  const available = new BN(
    (await getAccount(connection, accA)).amount.toString()
  );

  if (amount.isZero() || amount.gt(available)) {
    throw new Error("Invalid amount or insufficient balance");
  }

  const { builder, minOut } = await buildSwap(amount);

  console.log("Network: Devnet");
  console.log("Swap TOKEN_A to TOKEN_B:", input);
  console.log("Minimum TOKEN_B:", minOut.toNumber() / UNIT);

  const readline = require("readline/promises");
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const answer = await rl.question("Type YES to confirm: ");
  rl.close();

  if (answer !== "YES") {
    console.log("Cancelled");
    return;
  }

  const signature = await builder.rpc();

  console.log("Swap successful:", signature);
  console.log(
    "https://explorer.solana.com/tx/" +
    signature + "?cluster=devnet"
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
