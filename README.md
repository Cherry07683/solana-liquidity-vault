# Solana Liquidity Vault

A decentralized liquidity vault built on Solana using Rust, Anchor, SPL Token, Raydium CLMM, and React.

Network: Solana Devnet

## Week 8 — Vault Initialization

Status: Completed and manually verified on Devnet.

### Completed Tasks

- Development environment configured.
- Smart contract successfully compiled and deployed.
- TOKEN_A mint created.
- VaultState PDA initialized.
- Vault Token Account and Share Mint created.
- Test wallet funded with 1000 TOKEN_A.
- UserCard PDA successfully created.
- All four core accounts verified on Devnet.

### Devnet Addresses

| Account | Address |
|---|---|
| Program ID | 51HTESUFQL99aqE8Wy1cU4HSTEhBr6gEx4zBViJ738qF |
| Admin | 7RJPSGcGbHnCau58EcaWfWygHNCKah49dLWF8rb9ofj4 |
| TOKEN_A | 5PR1AFny4CvLkvwc7bfRhkhTnc5e7xz1gk276mtj1AKR |
| User Wallet | 4tyT7ARRAofJiTnE2FkXaP1dFjw9N1Mn3U7o3yGotENW |
| VaultState | J58tHCcyPBtVU9dTv4tKa9A1ddSGaNHwedf5CUNn4u7H |
| Vault Token Account | 4pPFBVuWeHK9uFe4Eax7MWZkiPNEcA2zc9qRjMGHhC |
| Share Mint | 9yGhsuuGZbcGzfRKSzLVnT4vLRevhDCkhf6ExXCWwTpM |
| UserCard | 9cNQB2FrLCEMgnm4wFabtA5ewjnc7QiYUXoPEouwQmwQ |

### Account Architecture

    Simple Vault Program
            |
      VaultState PDA
            |
            +-- Vault Token Account
            +-- Share Mint
            +-- UserCard PDA
                  |
                  +-- User Wallet

### PDA Seeds

| Account | Seeds |
|---|---|
| VaultState | vault, token_mint |
| Vault Token Account | vault_tokens, token_mint |
| Share Mint | share_mint, token_mint |
| UserCard | user_card, vault_state, user |

### Account Verification

| Account | Size | Status |
|---|---|---|
| VaultState | 250 bytes | Verified |
| Vault Token Account | 165 bytes | Verified |
| Share Mint | 82 bytes | Verified |
| UserCard | 89 bytes | Verified |

### Transaction Evidence

- [Program Deployment](https://explorer.solana.com/tx/4o5Zxby6yMi16JCYeUz3DrnAsHcDNxmoQEa8SEKr3qHz2uqDmUKVGaYXK5Lucer5fN8oR6pRph69snAEkuC4cNJj?cluster=devnet)
- [Vault Initialization](https://explorer.solana.com/tx/3L9NvzVeJU6HqULgTndLFUx2r49J2CVmQpKjakcSMnrPPTdSwLdyJA3L94STLN8wZUZbngXwQS7iqUEv43xnQQP8?cluster=devnet)
- [UserCard Creation](https://explorer.solana.com/tx/1WX8wLTkyX7sLucf41ebW9eSYsxsgv4wnTvrjk9tMoDZJCv34518Xy9KQBHNvELKuHD2g6PhC3cCxycbAgkkqhw?cluster=devnet)

### Initial State

- Total tokens: 0
- Total shares: 0
- User balance: 1000 TOKEN_A
- Vault mode: Normal

## Week 9 — Deposit and Shares

Status: Completed and verified on Devnet.

### Share Calculation

First deposit:

    shares = amount

Subsequent deposits:

    shares = amount * total_shares / total_tokens

The contract rejects zero deposits and updates VaultState and UserCard accounting after successful token transfers and share minting.

### Manual Devnet Results

| Parameter | Initial | First Deposit | Second Deposit |
|---|---:|---:|---:|
| Deposit amount | 0 | 100 | 50 |
| Wallet TOKEN_A | 1000 | 900 | 850 |
| Vault total tokens | 0 | 100 | 150 |
| Vault total shares | 0 | 100 | 150 |
| UserCard deposited | 0 | 100 | 150 |
| UserCard shares | 0 | 100 | 150 |
| Share price | 1 | 1 | 1 |

### Transaction Evidence

- [First Deposit — 100 TOKEN_A](https://explorer.solana.com/tx/4dB6jpDK2VmQxmnELeTxVBXNGHA5KJKNxUdmF4cDeWuvFwX9E6LwAbTk7nd66W4PJnwWLSTAYx2R49zDoc?cluster=devnet)
- [Second Deposit — 50 TOKEN_A](https://explorer.solana.com/tx/2HVcToeD1dohjAEu2CjSi4WLKd2qcjKvLent3pUanzSr1b5KLFdDQDmJSvd24s8XmDEx1QJeV2BhpZ6wgEZxeF5x?cluster=devnet)

### Automated Integration Tests

- Network: Solana Devnet
- Test file: tests/vault.ts
- Passed: 12/12
- Failed: 0
- Test duration: 31 seconds
- Zero deposit rejection: Passed
- Deposit without UserCard rejection: Passed

Both manual deposits and all automated integration tests completed successfully. The proportional share calculation was tested at a share price of 1 TOKEN_A. Testing at a different share price remains pending.

## Week 10 — Withdraw and CPI

Status: Completed and verified on Solana Devnet.

### Implementation

The withdraw instruction calculates the amount of underlying tokens
according to the user's proportional share of the vault.

    amount = shares * total_tokens / total_shares

The implementation rejects zero withdrawals, insufficient shares,
missing UserCards, and withdrawals while the vault is in market mode.

### Cross-Program Invocation (CPI)

1. The user authorizes the withdrawal.
2. The vault invokes the SPL Token Program to burn the user's shares.
3. The VaultState PDA authorizes the token transfer using PDA signer seeds.
4. Underlying tokens are transferred from the vault to the user.
5. VaultState and UserCard accounting are updated.

### Manual Devnet Verification

| Metric | Before | After |
|---|---:|---:|
| User TOKEN_A balance | 850 | 900 |
| User shares | 150 | 100 |
| Vault total tokens | 150 | 100 |
| Total issued shares | 150 | 100 |
| UserCard deposited amount | 150 | 100 |
| Share price | 1 | 1 |

### Transaction Evidence

- Withdrawn shares: 50
- Received TOKEN_A: 50
- Network: Solana Devnet
- Transaction status: Finalized
- Slot: 527967381
- Transaction fee: 0.000005 SOL
- Compute units consumed: 26704
- Successful SPL Token CPI invocations: 2

[Withdraw Transaction](https://explorer.solana.com/tx/5mPTTH6PEHad3surCoo6zAbm3AFBVD6K8BoLsd5VL4Em1Be7RJZd6C1RmXBYqH5Nwz7CFDP3As38kAddo6ksX1cb?cluster=devnet)

### On-Chain Program Log

    Instruction: Withdraw
    Withdraw: 50000000 shares -> 50000000 tokens
    total_tokens=100000000
    total_shares=100000000

The token amounts in the program log use six decimal places.
Both SPL Token CPI invocations completed successfully.

### Automated Tests

The core integration test suite passed 12/12 tests on Devnet,
including partial withdrawal, full withdrawal, zero withdrawal
rejection, excessive withdrawal rejection, and withdrawal
without a UserCard rejection.

### Conclusion

The withdrawal flow successfully returned underlying tokens,
reduced the share supply, and updated vault and user accounting.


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


## Week 12 — Swap Integration

Status: Completed and verified on Solana Devnet.

### Completed Tasks

- Added a second token account to the existing vault.
- Integrated Raydium CLMM swaps through CPI.
- Verified administrator authorization.
- Verified slippage protection using a failed Devnet transaction.
- Confirmed atomic rollback after the rejected swap.
- Successfully exchanged 30 TOKEN_A for TOKEN_B.
- Recorded vault balances and pool price changes.

### Personal Contribution

Created scripts/vault-swap.ts to integrate the existing
deployed vault with the Raydium pool created in Week 11.

The script implements authorization testing, swap quoting,
1% slippage tolerance, transaction verification, balance
validation, and automatic evidence recording.

### Devnet Addresses

- VaultState: J58tHCcyPBtVU9dTv4tKa9A1ddSGaNHwedf5CUNn4u7H
- TOKEN_A: 5PR1AFny4CvLkvwc7bfRhkhTnc5e7xz16mtj1AKR
- TOKEN_B: 6AoATVdv3zJCD62UhDhMkhZCHxp91rNbXzuoqzWWiBBd
- TOKEN_A vault: 4pPFBVuWeHK9uFe4Eax7MWZkiPNEcA2zc9ZXqRjMGHhC
- TOKEN_B vault: 8R6yXUc1retyZ2i2KRmvzd4PLD7QpWTjKMjK9rUpZxuU
- Raydium pool: ABsmdkLBGEugZ2pwMYfY4ndu5wyfrshxhDxV9MmrtDyk
- CLMM program: DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH

### Successful Swap Results

| Metric | Before | After |
|---|---:|---:|
| TOKEN_A balance | 100 | 70 |
| TOKEN_B balance | 0 | 29.898705 |
| Pool price | 1.0 | 0.9982433929464438 |
| Total tokens (accounting) | 100 | 100 |
| In Market | False | True |

- Input amount: 30 TOKEN_A
- Minimum output: 29.599717 TOKEN_B
- Actual output: 29.898705 TOKEN_B
- Slippage tolerance: 1%
- Pool trading fee: 0.25%
- Pool price change: approximately -0.17566%

The actual output exceeded the required minimum.

### Slippage Protection Test

An intentionally invalid swap was submitted to Devnet.

- Input: 10 TOKEN_A
- Required minimum output: 100 TOKEN_B
- Calculated output: 9.972076 TOKEN_B
- Error: TooLittleOutputReceived
- Error number: 6018
- Transaction fee: 0.000005 SOL
- Result: Rejected
- Balance rollback: Passed

The vault balances remained unchanged after the failed swap.

### Administrator Authorization

A swap using a non-administrator signer was simulated.

Result: Unauthorized swap rejected — PASS.

### CPI Architecture

    Administrator
          |
          v
    Simple Vault Program
          |
          v
    VaultState PDA
          |
          v
    Raydium CLMM SwapV2
          |
          v
    TOKEN_A / TOKEN_B Vault Accounts

The administrator authorizes the instruction, while the
VaultState PDA signs the Raydium CPI using PDA seeds.

The smart contract verifies the administrator, token pair,
and pool token accounts.

### Vault Accounting

After the successful swap, inMarket becomes true.
Deposits and withdrawals are disabled by the contract while
the vault holds assets in the market.

The totalTokens accounting value remains unchanged until
the vault returns to TOKEN_A and sync_vault is executed.

### Transaction Evidence

- [Add Pair Token](https://explorer.solana.com/tx/4ziGZLHdhfRqUtj9Sy9czwRusuDjPxiDRyi58f6otebf1Y8AtjoKzguditcuvmX95AaprUufBCtuKqkULMLXU9ww?cluster=devnet)
- [Rejected Swap — Slippage Protection](https://explorer.solana.com/tx/3NT1vL6fqvFZ9PGbVgbxXty68Wa1YB7qPVHDxo6VqpdeXN5heTqxpNoSYuwjYKEvUjtA3Zvvats2ZAF7AJ3o6vc5?cluster=devnet)
- [Successful Swap](https://explorer.solana.com/tx/3a5mWkogVr4PtGFhYm2RBaxrXz1Z1uRNo8eYcmuDXJia3qghSi9ANfAuiyr9ZGMmXScLoiPryQjvApHcCYk3dhC8?cluster=devnet)

### Verification Summary

- Administrator authorization: PASS
- Slippage protection: PASS
- Failed transaction rollback: PASS
- Successful swap: PASS
- Final balance validation: PASS

### Implementation Notes

The script preserves the previously submitted Add Pair Token
and rejected swap transaction signatures to avoid duplicate
transactions and unnecessary fees.

It is specific to the current Devnet deployment and should
not be rerun after the successful swap.

Full Raydium integration suite testing remains pending.

### Conclusion

The vault successfully exchanged assets through Raydium
CLMM CPI and demonstrated slippage protection and
administrator authorization.

The remaining 70 TOKEN_A and 29.898705 TOKEN_B are available
for vault-owned liquidity position management in Week 13.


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

## Week 14 — Frontend MVP

**Status: Implemented and tested on Solana Devnet.**

### Completed Features

- React and TypeScript web application.
- Phantom wallet connection.
- Solflare-compatible wallet integration.
- UserCard creation.
- TOKEN_A deposits and share withdrawals.
- Wallet balances and vault statistics.
- Administrator Dashboard.
- Raydium CLMM position management.
- Solana Explorer transaction links.
- Automatic vault state updates.

### Application Architecture

User workflow:

React Frontend -> Phantom Wallet -> Anchor SDK -> Solana Devnet

Administrator workflow:

Administrator Dashboard -> Local Node.js Server ->
Manual Terminal Approval -> Administrator Scripts ->
Liquidity Vault Program -> Raydium CLMM

### Devnet Addresses

| Account | Address |
|---|---|
| Program ID | `51HTESUFQL99aqE8Wy1cU4HSTEhBr6gEx4zBViJ738qF` |
| Vault State | `J58tHCcyPBtVU9dTv4tKa9A1ddSGaNHwedf5CUNn4u7H` |
| TOKEN_A | `5PR1AFny4CvLkvwc7bfkhTnc5e7xz1gk276mtj1AKR` |
| TOKEN_B | `6AoATVdv3zJCD62UhDhMkhZCHxp91rNbXzuoqzWWiBBd` |
| Share Mint | `9yGhsuuGZbcGzfRKSzLVnT4vLRevhDCkhf6ExXCWwTpM` |
| Raydium Pool | `ABsmdkLBGEugZ2pwMYfY4ndu5wyfrshxhDxV9MmrtDyk` |
| Administrator | `7RJPSGcGbHnCau58EcaWfWygHNCKah49dLWF8rb9ofj4` |
| Phantom Test Wallet | `FPB4NRFZhydnCignwagLYrPUixLFRa1RzQTfz9iPg7Ad` |

### User Transaction Evidence

| Operation | Result | Explorer |
|---|---|---|
| Wallet funding | PASS | [Transaction](https://explorer.solana.com/tx/rsV9mpe37426rXiiKMFBt4ZEimGhZN1ywPExbEWmDWv2Asdk9RJ7x2aHUpuw78Jm9UKwjdvzusZbTGUc2L2g53x?cluster=devnet) |
| Create UserCard | PASS | [Transaction](https://explorer.solana.com/tx/2JaQrMShdDZUYqWPeaJfMdiXAqVX7T9XqiXVqzcpVTCmcSxzVBvA3vXB7ZwZHf79QcB947ZniMHYnLPgtXX8DGNT?cluster=devnet) |
| Deposit 100 TOKEN_A | PASS | [Transaction](https://explorer.solana.com/tx/5bmwZGgRguksW8heFt4RgTWFnXqtQ7mhMVRk9p3F4JHzAWCCjC2Pa5z65g5fZcZQgkAMwYRLGcLbCr8qxrSoD4oB?cluster=devnet) |
| Withdraw 50 shares | PASS | [Transaction](https://explorer.solana.com/tx/3pCbaTG9ArhZsfScUjFuvxgqeS2vyFHz8EYdnB7C27cAyHMq7Mb3FPqjJykMrdLGhiWHGtQC2TYRyMFcMgSZo7H8?cluster=devnet) |

Depositing 100 TOKEN_A minted 100.148537 shares.
Withdrawing 50 shares returned 49.925841 TOKEN_A.
These results demonstrate proportional share accounting.

### Administrator Dashboard

All five administrative operations were initiated through
the web interface and manually approved in the local terminal.

| Operation | Result | Explorer |
|---|---|---|
| Swap 30 TOKEN_A | PASS | [Transaction](https://explorer.solana.com/tx/42spiR5GaJzXHDonSuLTPE2jxndpG7sV89FDZuxE1v4LBp2wnaKR3nv9dKmbGnoQC8z671RL6zY5iwCuSQ8WRP4R?cluster=devnet) |
| Open Position | PASS | [Transaction](https://explorer.solana.com/tx/49hvHSt9S8q44KHApuQbtDfLy6wPunsjkVN479rAgHaMem6GLB6XZdqYy8gUYooG84p7dZ7zkXozsxvAdDMxgaZS?cluster=devnet) |
| Collect Fees | PASS | [Transaction](https://explorer.solana.com/tx/3jjhm4YZwVm1qgUkWtQzZDU1dzvRqfsRF75W4B5ct7BY6uonAi95UqEMBeeVJvVP2hvpyS68yfHfHgZU4f1CruFx?cluster=devnet) |
| Close Position | PASS | [Transaction](https://explorer.solana.com/tx/4skpoBWLmDi7bS7YdDafZZd2kZkNBuZMiaidmcGh17QA13oyFjYkF4G7UD4vAKBwncDXG3WRSizYFaSRSEUCjCRt?cluster=devnet) |
| Sync Vault | PASS | [Transaction](https://explorer.solana.com/tx/3ZwRdM8Wm8sVAhAojrt696YgDqjefrPwanrS8bHAAuvWwAFjsbgzLKRjxLmRzFjTod2mR7jyx2Dm42ARt4Pxmhzu?cluster=devnet) |

### Final Vault State

| Metric | Value |
|---|---:|
| TOKEN_A balance | 149.626340 |
| TOKEN_B balance | 0 |
| Total tokens | 149.626340 |
| Total shares | 150.148537 |
| Share price | 0.996522130615232 |
| In market | False |
| Open position | No |

### Testing and Verification

| Verification | Result |
|---|---|
| Phantom wallet connection | PASS |
| UserCard creation | PASS |
| Deposit and withdraw | PASS |
| Administrator operations | 5/5 PASS |
| Position NFT ownership | PASS |
| Delegate revocation | PASS |
| Token limits | PASS |
| Fee collection | PASS |
| Liquidity unchanged during fee collection | PASS |
| Position closure | PASS |
| Liquidity returned | PASS |
| TOKEN_B balance zero | PASS |
| Vault accounting synchronized | PASS |
| Shares preserved | PASS |
| Normal mode restored | PASS |
| Frontend unit tests | 27/27 PASS |
| TypeScript and Vite build | PASS |
| Admin server syntax | PASS |
| Transaction signature recognition | 3/3 PASS |
| Admin server health check | PASS |

The initial dashboard swap succeeded on-chain, but its
success message was not recognized by the server.
The signature parser was corrected and independently
tested. The server was restarted and its health check passed.

Fee collection returned zero fees during this cycle.
Non-zero fee collection was demonstrated during Week 13.

### Running the Application

Install dependencies from the project root:

    yarn install
    cd app
    yarn install
    cd ..

If generated Anchor files are missing:

    anchor build
    yarn sync-idl

Start the frontend:

    cd app
    yarn dev

In a separate terminal, from the project root,
start the administrator server:

    node scripts/admin/server.cjs

Open http://localhost:5173 in Chrome.

Connect Phantom with Solana Devnet enabled.
Administrator operations require the authorized local
wallet and the matching Devnet pool configuration.

### Personal Contribution

The instructor's repository provided the initial
smart contract and frontend template.

Project-specific contributions include:

- Connecting the frontend to the deployed vault.
- Adapting wallet integration and PDA tests.
- Testing user transactions with Phantom.
- Creating and styling the Administrator Dashboard.
- Implementing reusable administrator scripts.
- Implementing the local administrator API.
- Adding manual transaction confirmation.
- Correcting transaction signature recognition.
- Testing the complete administrator workflow.
- Documenting Devnet addresses and transactions.

### Security and Limitations

- Devnet only; no real funds are required.
- Private keys remain outside the frontend.
- The administrator server binds to localhost.
- API requests are restricted to the expected origin.
- Administrator transactions require manual approval.
- On-chain administrator authorization is enforced.
- The local server is not a production authentication system.
- The administrator dashboard is development-only.
- Position closure uses zero minimum outputs for demo purposes.
- Solflare compatibility has not been independently tested.
- The full automated Raydium integration suite has not been run.
- The corrected swap parser was tested without another on-chain swap.
- Trading costs and price changes may reduce share value.

### Conclusion

Week 14 delivers a functional local web MVP connected
to the deployed Solana Devnet liquidity vault.
User and administrator workflows were successfully
demonstrated with real Devnet transactions and
documented verification results.


## Week 15 — Final Demonstration

Pending.

## Local Development

    yarn install
    anchor build
    cd app
    yarn install
    yarn dev

## Security

- Devnet and test tokens only.
- No private keys or API credentials in the repository.
- Core on-chain integration tests: 12/12 passed. Raydium integration tests are pending.

## Documentation

The original instructor documentation is preserved in GUIDE.md.

Based on the instructor-provided Simple Vault template:
https://github.com/0xnurda/vault-dev/tree/students-vault-card

## Final Withdrawal Verification

- Network: Solana Devnet
- Initial deposit: 100 TOKEN_A
- Withdrawn amount: 99.940009 TOKEN_A
- Remaining user shares: 0
- Final wallet balance: 999.940009 TOKEN_A
- Vault mode: Normal
- UI verification: Passed
- Transaction: https://explorer.solana.com/tx/3kRMYKLBmWfchnmS5rcMgZcmnXjLWm9UMroJuPMZfqX8obsxEY3HSEh6aU3EGBaaNyy3k3e6faWDE8EVxDdNVHPa?cluster=devnet

