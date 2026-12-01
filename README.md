# DePIN Compute Share

DePIN Compute Share is a decentralized compute marketplace with an ERC-20 escrow, a Next.js client dashboard, and a Python worker that performs image edge detection.

## Architecture

- **Contracts:** Solidity escrow and mock ERC-20 token deployed with Hardhat.
- **Frontend:** Next.js dashboard for wallet connection, job creation, status tracking, and IPFS uploads.
- **Worker:** Python daemon that listens for jobs, downloads inputs from IPFS, processes images, and submits result CIDs on-chain.

## Project Structure

```text
DEPIN/
└── depin-compute-share/
    ├── contracts/  # Escrow and MockERC20 contracts
    ├── frontend/   # Next.js application
    └── worker/     # Python compute worker
```

## Prerequisites

- Node.js 20 or newer
- npm
- Python 3.10 or newer
- A wallet with testnet funds for Polygon Amoy or Arbitrum Sepolia
- A Pinata account and JWT, if using live IPFS uploads

## Contracts

Install dependencies and run the Hardhat tests:

```bash
cd depin-compute-share/contracts
npm install
npm test
```

Compile the contracts:

```bash
npm run compile
```

Start a local blockchain:

```bash
npx hardhat node
```

In another terminal, deploy locally or to a configured testnet:

```bash
npx hardhat run scripts/deploy.js --network hardhat
npm run deploy:amoy
npm run deploy:sepolia
```

The deploy script outputs the Escrow and mock token addresses. Save these values for the frontend and worker.

Create `contracts/.env` for testnet deployment:

```dotenv
PRIVATE_KEY=your_wallet_private_key
POLYGON_AMOY_RPC=https://rpc-amoy.polygon.technology
ARBITRUM_SEPOLIA_RPC=https://sepolia-rollup.arbitrum.io/rpc
```

## Frontend

Install and start the Next.js application:

```bash
cd ../frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

Create `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_ESCROW_ADDRESS=0x...
NEXT_PUBLIC_TOKEN_ADDRESS=0x...
NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545
PINATA_JWT=your_pinata_jwt
```

For a testnet, use the corresponding RPC URL in `NEXT_PUBLIC_RPC_URL`.

Useful frontend commands:

```bash
npm run lint
npm run build
npm run start
```

## Worker

Install the Python dependencies:

```bash
cd ../worker
python -m venv .venv
```

Activate the virtual environment:

- Windows: `.venv\Scripts\activate`
- macOS/Linux: `source .venv/bin/activate`

Then install dependencies and run a local mock demonstration:

```bash
pip install -r requirements.txt
python worker.py --mock
```

Create `worker/.env` for live mode:

```dotenv
RPC_URL=http://127.0.0.1:8545
ESCROW_CONTRACT_ADDRESS=0x...
WORKER_PRIVATE_KEY=your_worker_private_key
PINATA_JWT=your_pinata_jwt
PINATA_GATEWAY=gateway.pinata.cloud
```

Run the live worker:

```bash
python worker.py
```

The live worker listens for `JobCreated` events, claims eligible jobs, downloads the input CID, performs edge detection, uploads the result to Pinata, and calls `submitResult` on the escrow contract.

## Job Lifecycle

1. A client approves the mock ERC-20 token and creates a job with a reward, input CID, timeout, and optional designated worker.
2. An eligible worker claims the job.
3. The worker processes the input and uploads the result to IPFS.
4. The worker submits the result CID to receive the escrowed reward.
5. If the timeout expires before completion, the client can refund the reward.

## Security

- Never commit private keys or JWT credentials.
- Use test accounts and testnet funds while developing.
- Replace the mock ERC-20 token and test deployment with audited assets for production.
- Review the escrow and deployment configuration before using real funds.

## License

MIT
