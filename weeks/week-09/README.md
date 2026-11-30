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
