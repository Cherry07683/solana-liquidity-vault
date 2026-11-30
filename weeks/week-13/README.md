## Week 13 — Liquidity Position Management

Status: Core liquidity management workflow successfully verified on Solana Devnet.

### Objectives

- Open a Raydium CLMM position through the vault.
- Verify PDA ownership of the position NFT.
- Collect trading fees without removing liquidity.
- Close the position and return assets to the vault.
- Demonstrate rebalancing using a different price range.
- Convert all TOKEN_B back into TOKEN_A.
- Synchronize vault accounting and restore normal operation.

### Position Architecture

```text
Administrator
      |
      v
Simple Vault Program
      |
      | CPI
      v
Raydium CLMM Program
      |
      v
Liquidity Position
      |
      v
Position NFT owned by Vault PDA
```

### Devnet Accounts

| Account | Address |
|---|---|
| Vault PDA | J58tHCcyPBtVU9dTv4tKa9A1ddSGaNHwedf5CUNn4u7H |
| Raydium Pool | ABsmdkLBGEugZ2pwMYfY4ndu5wyfrshxhDxV9MmrtDyk |
| Original Position NFT | 3XFMquc9JAe7m46RzZagASUcGRQDE8WbCLf9RsKuie |
| Original Personal Position | 6NCm3kN3iZRpvByJKSmdS7GjWgP351YX8tHTB5drVD2D |
| Rebalanced Position NFT | ABFsCPeh4SAW1766Vn4by52outC6RzaZeTTKh4ChKdcn |
| Rebalanced Personal Position | BCxzifjmSQKDFbSadxiLiRa6btcr9Qo19guTbpQ9tHuy |

Both positions were subsequently closed.

### Open Position

The first position was opened with a target price range of
0.8 to 1.25 and tick boundaries of -2280 and 2280.

| Metric | Result |
|---|---:|
| TOKEN_A invested | 20 |
| TOKEN_B invested | 19.676265 |
| Liquidity (raw units) | 184134220 |
| NFT ownership verification | PASS |
| Delegate revocation | PASS |
| Maximum token limits | PASS |

The position NFT was owned by the Vault PDA rather than
the administrator's personal wallet.

Temporary token delegation was revoked after the CPI.

### Fee Collection

Two wallet trades of 100 test tokens each were executed
to generate trading fees.

| Metric | Result |
|---|---:|
| TOKEN_A fees collected | 0.001130 |
| TOKEN_B fees collected | 0.001130 |
| Liquidity before collection | 184134220 |
| Liquidity after collection | 184134220 |

Fee collection succeeded without reducing position liquidity.

### Close Position

The original position was successfully closed.

- Liquidity was returned to the vault.
- The personal position account was closed.
- The active position NFT reference was cleared.
- Non-admin collect and close operations were rejected in simulation.

### Rebalancing

The original position was closed and a new position
was opened using a narrower target price range.

| Metric | Original | Rebalanced |
|---|---:|---:|
| Target lower price | 0.8 | 0.9 |
| Target upper price | 1.25 | 1.1 |
| Lower tick | -2280 | -1080 |
| Upper tick | 2280 | 960 |
| TOKEN_A invested | 20 | 10 |
| TOKEN_B invested | 19.676265 | 10.831857 |
| Liquidity (raw units) | 184134220 | 209512769 |

The narrower range concentrates liquidity around the
current market price but increases out-of-range risk.

Higher raw liquidity does not guarantee higher returns.

The rebalanced position was also successfully closed.

### Reverse Swap and Vault Synchronization

All remaining TOKEN_B was converted into TOKEN_A.

The reverse swap used a 1% slippage tolerance.
The swap and sync_vault instructions were executed
atomically in the same transaction.

| Metric | Before Sync | After Sync |
|---|---:|---:|
| TOKEN_A balance | 69.998624 | 99.851683 |
| TOKEN_B balance | 29.902332 | 0 |
| Total tokens | 100 | 99.851683 |
| Total shares | 100 | 100 |
| In market | true | false |

Final share price: 0.99851683 TOKEN_A.

Net change relative to the original 100 TOKEN_A:
-0.148317%.

The result reflects trading fees, market price movements,
and rounding during the demonstrated liquidity cycle.

### Transaction Evidence

- [Open Position](https://explorer.solana.com/tx/3VHVeJnV57KQJ7AP1pjcvrjvCvbbZcjD9gBEn9N1eNBRqccYURtPcTAruUt3X9vtZdwsF5QXuSrt7RXvyTrugda6?cluster=devnet)
- [Wallet Trade A to B](https://explorer.solana.com/tx/3CxnVbtN1K33KCBaxgRPJpEcFnC9G5mxfVD3wLFq9paKZSkJNrz4QTTrpa9K5Z1KxuSh3PCa8hFaybEJ3ygVxmmh?cluster=devnet)
- [Wallet Trade B to A](https://explorer.solana.com/tx/2Ua77EyLXGHr4NSZP3xUUjTkkE4nXGxoCeP7hAvD4GKVw5ytpFX5VdPhxauaiNBk6WWYD88zzMXcdsN9nBbuUcFt?cluster=devnet)
- [Collect Fees](https://explorer.solana.com/tx/4q863m9LEEN6VYb3xMWAQKZMR9kedYV1wZrz8Sw1fW8mi9rzExxXtQiWBCCQbiHfy7gDXZW7Frppx49EDrNuMioS?cluster=devnet)
- [Close Original Position](https://explorer.solana.com/tx/3eYSEj9LSmJ395xBHn6udbaHMEihC9eR8QPW1o2ato28LFabhN2GYmnQrxwEM2SjS6y75ErAC9LJZy3RqSvn2WjY?cluster=devnet)
- [Open Rebalanced Position](https://explorer.solana.com/tx/GCV9v9ikJF9AQrbRE9ZtZcSr26UexKb5RWtChhWPuoJCTbmrSP8zRR5WioHYH5w29scchGjGTTb61ei43itKmdB?cluster=devnet)
- [Collect Rebalanced Position Fees](https://explorer.solana.com/tx/31VrtPhQpLaCvFbuxPWR3tfLC9JBF3QhPX67rqLmwftXYb1BqQRU44wicJuEfRiKxzv7MyXostSH1je4bkBz5Yx6?cluster=devnet)
- [Close Rebalanced Position](https://explorer.solana.com/tx/3ZRm4MSmqSod74Z5hCdxZPs86KxeYkfk2By3ct3Y4YJSWVuztimo6XXhtenpFg2RW51esYGUMnLcwqPTinS1oBPS?cluster=devnet)
- [Reverse Swap and Sync Vault](https://explorer.solana.com/tx/4zsQ5npooK7hQMRr5eW2vwjNqvcK2V6V3wHeMkpRq47M9juRyp3P1XmDckFzeWZamYndSTmAsvDXKZdV6DPDomMV?cluster=devnet)

### Implementation Contribution

The instructor-provided on-chain instructions were
integrated with five deployment-specific TypeScript scripts:

- scripts/vault-position.ts
- scripts/manage-position.ts
- scripts/rebalance-position.ts
- scripts/close-rebalanced-position.ts
- scripts/sync-vault.ts

The scripts implement transaction execution, account
verification, balance checks, authorization simulations,
and local evidence recording.

These scripts represent a sequential Devnet demonstration
and should not be rerun blindly against the completed vault.

### Security and Testing Limitations

- PDA ownership verified.
- Temporary token delegates revoked.
- Maximum input limits verified.
- Unauthorized collect and close operations rejected.
- Reverse swap slippage protection enabled.
- Vault accounting and share supply verified.
- Closing transactions used zero minimum output amounts,
  which do not provide withdrawal slippage protection.
- Separate negative tests for opening positions and minimum
  closing amounts remain pending.
- The complete Raydium integration test suite remains pending.
- All operations used Devnet test assets only.

### Conclusion

The complete core liquidity management cycle was
demonstrated successfully on Solana Devnet.

The vault returned to normal mode with zero TOKEN_B,
no active position, synchronized accounting, and
100 outstanding shares.

