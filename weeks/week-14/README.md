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

