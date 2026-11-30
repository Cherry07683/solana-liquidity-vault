import { BN } from "@coral-xyz/anchor";
import { Connection, Keypair } from "@solana/web3.js";
import {
  Raydium,
  DEV_API_URLS,
  TxVersion,
  TickUtils,
} from "@raydium-io/raydium-sdk-v2";
import Decimal from "decimal.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const RPC_URL =
  process.env.DEVNET_RPC ?? "https://api.devnet.solana.com";

const UNIT = 1_000_000;
const LOWER_PRICE = 0.5;
const UPPER_PRICE = 2.0;
const BASE_AMOUNT = 10_000;
const OTHER_AMOUNT_MAX = 20_000;

async function main() {
  const walletPath =
    process.env.ANCHOR_WALLET ??
    path.join(os.homedir(), ".config", "solana", "id.json");

  const owner = Keypair.fromSecretKey(
    Uint8Array.from(
      JSON.parse(fs.readFileSync(walletPath, "utf-8"))
    )
  );

  const connection = new Connection(RPC_URL, "confirmed");

  const config = JSON.parse(
    fs.readFileSync("devnet-pool.json", "utf-8")
  );

  if (config.cluster !== "devnet") {
    throw new Error("Only Devnet is supported");
  }

  if (config.walletPosition) {
    throw new Error("Wallet position already recorded");
  }

  console.log("Network: Devnet");
  console.log("Owner:", owner.publicKey.toBase58());
  console.log("Pool:", config.poolId);

  const raydium = await Raydium.load({
    owner,
    connection,
    cluster: "devnet",
    disableFeatureCheck: true,
    disableLoadToken: true,
    blockhashCommitment: "finalized",
    urlConfigs: DEV_API_URLS,
  });

  const { poolInfo: info, poolKeys } =
    await raydium.clmm.getPoolInfoFromRpc(config.poolId);

  const actualMints = [info.mintA.address, info.mintB.address];

  if (
    !actualMints.includes(config.tokenA) ||
    !actualMints.includes(config.tokenB)
  ) {
    throw new Error("Pool token mismatch");
  }

  const tickAt = (price: number) =>
    TickUtils.getPriceAndTick({
      poolInfo: info,
      price: new Decimal(price),
      baseIn: true,
    }).tick;

  const tickLower = tickAt(LOWER_PRICE);
  const tickUpper = tickAt(UPPER_PRICE);

  console.log("Current price:", info.price);
  console.log("Requested price range:", LOWER_PRICE, UPPER_PRICE);
  console.log("Lower tick:", tickLower);
  console.log("Upper tick:", tickUpper);
  console.log("Base mint:", info.mintA.address);

  const lp = await raydium.clmm.openPositionFromBase({
    poolInfo: info,
    poolKeys,
    tickLower,
    tickUpper,
    base: "MintA",
    baseAmount: new BN(BASE_AMOUNT * UNIT),
    otherAmountMax: new BN(OTHER_AMOUNT_MAX * UNIT),
    ownerInfo: { useSOLBalance: false },
    nft2022: true,
    txVersion: TxVersion.V0,
  } as any);

  const { txId } = await lp.execute({
    sendAndConfirm: true,
  });

  const position = String(lp.extInfo.personalPosition);

  console.log("Position:", position);
  console.log(
    "Transaction:",
    `https://explorer.solana.com/tx/${txId}?cluster=devnet`
  );

  config.walletPosition = {
    owner: owner.publicKey.toBase58(),
    personalPosition: position,
    lowerPrice: LOWER_PRICE,
    upperPrice: UPPER_PRICE,
    tickLower,
    tickUpper,
    baseAmount: BASE_AMOUNT,
    otherAmountMax: OTHER_AMOUNT_MAX,
    tx: txId,
  };

  fs.writeFileSync(
    "devnet-pool.json",
    JSON.stringify(config, null, 2) + "\n"
  );

  console.log("Wallet position saved successfully");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
