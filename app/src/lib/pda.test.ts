import { describe, expect, it } from "vitest";
import { PublicKey } from "@solana/web3.js";
import { vaultPdaFor, cardPdaFor } from "./vault";

const DEMO_MINT = new PublicKey(
  "5PR1AFny4CvLkvwc7bfRhkhTnc5e7xz1gk276mtj1AKR"
);

const DEMO_VAULT =
  "J58tHCcyPBtVU9dTv4tKa9A1ddSGaNHwedf5CUNn4u7H";

const DEMO_USER = new PublicKey(
  "4tyT7ARRAofJiTnE2FkXaP1dFjw9N1Mn3U7o3yGotENW"
);

const DEMO_CARD =
  "9cNQB2FrLCEMgnm4wFabtA5ewjnc7QiYUXoPEouwQmwQ";

describe("Devnet PDA verification", () => {
  it("derives the deployed vault PDA", () => {
    expect(
      vaultPdaFor(DEMO_MINT).toBase58()
    ).toBe(DEMO_VAULT);
  });

  it("derives the deployed user card PDA", () => {
    expect(
      cardPdaFor(
        new PublicKey(DEMO_VAULT),
        DEMO_USER
      ).toBase58()
    ).toBe(DEMO_CARD);
  });
});
