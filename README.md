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

Pending.

## Week 12 — Swap Integration

Pending.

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
