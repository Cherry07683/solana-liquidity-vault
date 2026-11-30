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

Pending.

## Week 14 — Frontend MVP

In progress.

- Frontend dependencies installed.
- 27/27 frontend tests passed.
- Production build successful.
- Local application launched.
- Wallet connection and UserCard creation verified.
- Administrator interface pending.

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
