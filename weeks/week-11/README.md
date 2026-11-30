## Week 11 — Raydium CLMM Pool

Status: Pool and wallet liquidity position successfully created on Devnet.

### Objective

Create a Raydium concentrated liquidity pool using test tokens
and provide initial liquidity for future vault swaps.

### Implementation and Personal Contribution

- Adapted the instructor's pool creation script to reuse the
  existing TOKEN_A mint from Week 8.
- Created TOKEN_B and minted test tokens.
- Created a dedicated Raydium CLMM pool.
- Added a separate open-wallet-position.ts script based on
  the instructor's integration test example.
- Added pool token validation and duplicate position protection
  using the local configuration.
- Opened a wallet-owned liquidity position on Devnet.

### Devnet Addresses

| Account | Address |
|---|---|
| TOKEN_A | 5PR1AFny4CvLkvwc7bfRhkhTnc5e7xz1gk276mtj1AKR |
| TOKEN_B | 6AoATVdv3zJCD62UhhZCHxp91rNbXzuoqzWWiBBd |
| CLMM Pool | ABsmdkLBGEugZ2pwMYfY4ndu5wyfrshxhDxV9MmrtDyk |
| CLMM Program | DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH |
| AMM Config | CD4aJtX11cqTCAc83nxSPkkh5JW2yjD6uwHeovjqQ1qu |
| Position | HXHfs6i1bCEyRanTqfXzgxCbPgcxn9Qvf7PFH1LVzoxi |
| Position Owner | 7RJPSGcGbHnCau58EcaWfWygHNCKah49dLWF8rb9ofj4 |

### Pool Parameters

| Parameter | Value |
|---|---|
| Network | Solana Devnet |
| Protocol | Raydium CLMM |
| Token decimals | 6 |
| Initial price | 1 TOKEN_A : 1 TOKEN_B |
| Trading fee | 0.25% |
| Tick spacing | 60 |
| Minted amount per token | 1,000,000 |
| Requested lower price | 0.5 |
| Requested upper price | 2.0 |
| Lower tick | -6960 |
| Upper tick | 6960 |
| Base liquidity amount | 10,000 TOKEN_A |
| Maximum second token amount | 20,000 TOKEN_B |

### Price Range Justification

The initial price of 1 simplifies accounting and testing.
A wide requested range of 0.5 to 2.0 keeps liquidity active
across a broad range of price movements and provides a suitable
environment for subsequent swap integration tests.

The actual range is determined by the selected ticks.
The maximum second token amount is a spending limit,
not the actual deposited amount.

### Transaction Evidence

- [CLMM Pool](https://explorer.solana.com/address/ABsmdkLBGEugZ2pwMYfY4ndu5wyfrshxhDxV9MmrtDyk?cluster=devnet)
- [Pool Creation](https://explorer.solana.com/tx/46C14PczMaWyJWSpNmnsYehcQwQ8LmQWzeq1TafCeYVyk5EM45pAMPkErgcHy3B9AbdCdnBa1BShz9RH4sbdXpnA?cluster=devnet)
- [Open Wallet Position](https://explorer.solana.com/tx/x1Ar5f4poKeDock5AuagGWXsNCqTgFt7PwoLFgAxg1GDLisjYcLyieCALtNMceLcQKLtB9XGeqJMY1p2gLdLndo?cluster=devnet)
- [Position Account](https://explorer.solana.com/address/HXHfs6i1bCEyRanTqfXzgxCbPgcxn9Qvf7PFH1LVzoxi?cluster=devnet)

### Scripts

- scripts/create-clmm-pool.ts
- scripts/open-wallet-position.ts

Commands for initial setup:

    yarn create-pool
    yarn ts-node scripts/open-wallet-position.ts

These commands create on-chain accounts and should not be
repeated for the existing pool without checking its state.

### Conclusion

The existing vault token is now paired with TOKEN_B in a
dedicated Raydium CLMM pool. Initial liquidity was provided
by the administrator's wallet.

This wallet-owned position is distinct from the vault-owned
position planned for Week 13.

The actual deposited second-token amount has not yet been
independently verified from transaction balance changes.

