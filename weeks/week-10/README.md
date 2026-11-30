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

