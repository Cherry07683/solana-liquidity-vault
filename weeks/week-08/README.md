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
