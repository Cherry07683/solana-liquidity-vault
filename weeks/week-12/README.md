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

