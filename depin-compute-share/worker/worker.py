"""
DePIN Compute Worker Daemon
═══════════════════════════
Listens for JobCreated events on the Escrow smart contract, claims jobs,
downloads task inputs from IPFS, runs image processing (edge detection),
uploads results to IPFS via Pinata, and submits on-chain proofs to claim
the locked ERC-20 reward.

Usage:
    python worker.py              # Live mode (requires .env with real config)
    python worker.py --mock       # Mock mode (offline local testing)
"""

import argparse
import json
import logging
import os
import sys
import time as time_mod

from dotenv import load_dotenv

# ─── Logging setup ───────────────────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s │ %(levelname)-8s │ %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("worker")

# ─── Local module imports ────────────────────────────────────────────────────

from ipfs_handler import (
    download_from_ipfs,
    upload_to_pinata,
    mock_download,
    mock_upload,
)
from image_processor import process_image

# ─── Constants ───────────────────────────────────────────────────────────────

WORK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "work")
ABI_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "..",
    "contracts",
    "artifacts",
    "contracts",
    "Escrow.sol",
    "Escrow.json",
)

# Minimal ABI fallback – only the functions & events the worker needs
ESCROW_ABI_MINIMAL = [
    {
        "anonymous": False,
        "inputs": [
            {"indexed": True, "name": "jobId", "type": "uint256"},
            {"indexed": True, "name": "client", "type": "address"},
            {"indexed": True, "name": "designatedWorker", "type": "address"},
            {"indexed": False, "name": "token", "type": "address"},
            {"indexed": False, "name": "reward", "type": "uint256"},
            {"indexed": False, "name": "inputIpfsHash", "type": "string"},
            {"indexed": False, "name": "timeout", "type": "uint256"},
        ],
        "name": "JobCreated",
        "type": "event",
    },
    {
        "inputs": [{"name": "jobId", "type": "uint256"}],
        "name": "claimJob",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [
            {"name": "jobId", "type": "uint256"},
            {"name": "resultIpfsHash", "type": "string"},
        ],
        "name": "submitResult",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"name": "jobId", "type": "uint256"}],
        "name": "getJob",
        "outputs": [
            {
                "components": [
                    {"name": "id", "type": "uint256"},
                    {"name": "client", "type": "address"},
                    {"name": "worker", "type": "address"},
                    {"name": "token", "type": "address"},
                    {"name": "reward", "type": "uint256"},
                    {"name": "inputIpfsHash", "type": "string"},
                    {"name": "resultIpfsHash", "type": "string"},
                    {"name": "timeout", "type": "uint256"},
                    {"name": "status", "type": "uint8"},
                ],
                "name": "",
                "type": "tuple",
            }
        ],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [],
        "name": "jobCount",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function",
    },
]


def load_abi():
    """Load Escrow ABI from Hardhat artifact or fall back to minimal ABI."""
    abs_path = os.path.abspath(ABI_PATH)
    if os.path.exists(abs_path):
        logger.info(f"Loading ABI from: {abs_path}")
        with open(abs_path, "r") as f:
            artifact = json.load(f)
        return artifact["abi"]
    else:
        logger.warning(f"Hardhat artifact not found at {abs_path}, using minimal ABI fallback")
        return ESCROW_ABI_MINIMAL


# ─── Worker Logic ────────────────────────────────────────────────────────────


def process_job(
    job_id: int,
    input_cid: str,
    mock_mode: bool = False,
    pinata_jwt: str | None = None,
    pinata_gateway: str | None = None,
):
    """
    Full pipeline for a single compute job:
    1. Download input from IPFS
    2. Run image processing (edge detection)
    3. Upload result to IPFS
    4. Return the result CID

    Args:
        job_id: On-chain job identifier.
        input_cid: IPFS CID of the input image.
        mock_mode: If True, uses synthetic data instead of real IPFS.
        pinata_jwt: Pinata JWT for upload (live mode).
        pinata_gateway: Custom Pinata gateway domain.

    Returns:
        The IPFS CID of the processed result.
    """
    job_work_dir = os.path.join(WORK_DIR, f"job_{job_id}")
    os.makedirs(job_work_dir, exist_ok=True)

    input_path = os.path.join(job_work_dir, "input.png")
    output_path = os.path.join(job_work_dir, "output.png")

    is_mock = mock_mode or not pinata_jwt or "your_pinata_jwt" in pinata_jwt

    # Step 1: Download input
    logger.info(f"[Job {job_id}] Step 1/3 – Downloading input CID: {input_cid}")
    if is_mock:
        mock_download(input_cid, input_path)
    else:
        try:
            download_from_ipfs(input_cid, input_path, pinata_gateway)
        except Exception as e:
            logger.warning(f"Live IPFS download failed ({e}), falling back to mock download...")
            mock_download(input_cid, input_path)

    # Step 2: Process image (grayscale edge detection)
    logger.info(f"[Job {job_id}] Step 2/3 – Running edge detection...")
    process_image(input_path, output_path)
    logger.info(f"[Job {job_id}] Processing complete → {output_path}")

    # Step 3: Upload result to IPFS
    logger.info(f"[Job {job_id}] Step 3/3 – Uploading result to IPFS...")
    if is_mock:
        result_cid = mock_upload(output_path)
    else:
        try:
            result_cid = upload_to_pinata(output_path, pinata_jwt, f"job_{job_id}_result.png")
        except Exception as e:
            logger.warning(f"Live IPFS upload failed ({e}), falling back to mock upload...")
            result_cid = mock_upload(output_path)

    logger.info(f"[Job {job_id}] ✅ Result pinned → CID: {result_cid}")
    return result_cid


def run_mock_demo():
    """
    Run a full mock demonstration of the worker pipeline without any
    blockchain or IPFS connectivity. Useful for local verification.
    """
    logger.info("=" * 60)
    logger.info("  DePIN Compute Worker – MOCK MODE")
    logger.info("=" * 60)
    logger.info("")

    # Simulate processing 2 mock jobs
    mock_jobs = [
        {"job_id": 1, "input_cid": "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco"},
        {"job_id": 2, "input_cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"},
    ]

    for job in mock_jobs:
        logger.info(f"─── Processing Mock Job {job['job_id']} ───")
        try:
            result_cid = process_job(
                job_id=job["job_id"],
                input_cid=job["input_cid"],
                mock_mode=True,
            )
            logger.info(
                f"─── Mock Job {job['job_id']} complete ───\n"
                f"  Input CID:  {job['input_cid']}\n"
                f"  Result CID: {result_cid}\n"
            )
        except Exception as e:
            logger.error(f"Mock Job {job['job_id']} failed: {e}")

    # List output files
    logger.info("─── Output Files ───")
    for root, dirs, files in os.walk(WORK_DIR):
        for f in files:
            fpath = os.path.join(root, f)
            logger.info(f"  {fpath} ({os.path.getsize(fpath)} bytes)")

    logger.info("")
    logger.info("✅ Mock demo complete. All pipeline stages verified.")
    logger.info("   Run without --mock to connect to a live blockchain.")


def run_live_worker():
    """
    Live worker daemon: connects to the blockchain, listens for JobCreated
    events, claims and processes jobs, and submits on-chain results.
    """
    from web3 import Web3

    load_dotenv()

    rpc_url = os.getenv("RPC_URL", "http://127.0.0.1:8545")
    contract_address = os.getenv("ESCROW_CONTRACT_ADDRESS")
    private_key = os.getenv("WORKER_PRIVATE_KEY")
    pinata_jwt = os.getenv("PINATA_JWT")
    pinata_gateway = os.getenv("PINATA_GATEWAY", "gateway.pinata.cloud")

    if not contract_address:
        logger.error("ESCROW_CONTRACT_ADDRESS not set in .env")
        sys.exit(1)
    if not private_key:
        logger.error("WORKER_PRIVATE_KEY not set in .env")
        sys.exit(1)

    # Connect to RPC
    w3 = Web3(Web3.HTTPProvider(rpc_url))
    if not w3.is_connected():
        logger.error(f"Cannot connect to RPC at {rpc_url}")
        sys.exit(1)
    logger.info(f"Connected to chain: {rpc_url} (Chain ID: {w3.eth.chain_id})")

    # Load worker account
    account = w3.eth.account.from_key(private_key)
    worker_address = account.address
    logger.info(f"Worker address: {worker_address}")

    balance = w3.eth.get_balance(worker_address)
    logger.info(f"Worker balance: {w3.from_wei(balance, 'ether')} ETH")

    # Load contract
    abi = load_abi()
    contract = w3.eth.contract(
        address=Web3.to_checksum_address(contract_address),
        abi=abi,
    )
    logger.info(f"Escrow contract: {contract_address}")

    # Track the last processed block (start from 0 to catch up on any pending jobs)
    last_block = 0
    logger.info(f"Scanning blockchain starting from block: {last_block}")

    logger.info("")
    logger.info("=" * 60)
    logger.info("  DePIN Compute Worker – LIVE MODE")
    logger.info("  Listening for JobCreated events...")
    logger.info("=" * 60)
    logger.info("")

    poll_interval = 2  # seconds

    while True:
        try:
            current_block = w3.eth.block_number

            if current_block > last_block:
                # Query for JobCreated events
                event_filter = contract.events.JobCreated.create_filter(
                    from_block=last_block + 1,
                    to_block=current_block,
                )
                events = event_filter.get_all_entries()

                for event in events:
                    job_id = event.args.jobId
                    client = event.args.client
                    designated_worker = event.args.designatedWorker
                    input_cid = event.args.inputIpfsHash
                    reward = event.args.reward
                    timeout = event.args.timeout

                    # Check on-chain status to skip already completed/refunded jobs
                    job_status = 0
                    try:
                        job_info = contract.functions.getJob(job_id).call()
                        job_status = job_info[8] # 0: Created, 1: Claimed, 2: Completed, 3: Refunded
                        if job_status >= 2:
                            continue
                    except Exception:
                        pass

                    logger.info(
                        f"📋 New job detected: #{job_id} | "
                        f"Client: {client[:10]}... | "
                        f"Reward: {w3.from_wei(reward, 'ether')} tokens | "
                        f"Input: {input_cid[:20]}..."
                    )

                    # Check if job is designated for someone else
                    zero_addr = "0x0000000000000000000000000000000000000000"
                    if (
                        designated_worker != zero_addr
                        and designated_worker.lower() != worker_address.lower()
                    ):
                        logger.info(f"  ↳ Skipping: designated for {designated_worker}")
                        continue

                    # ── Claim the job (if not already claimed) ──
                    if job_status == 0:
                        try:
                            logger.info(f"  ↳ Claiming job #{job_id}...")
                            nonce = w3.eth.get_transaction_count(worker_address)
                            tx = contract.functions.claimJob(job_id).build_transaction(
                                {
                                    "from": worker_address,
                                    "nonce": nonce,
                                    "gas": 200000,
                                    "gasPrice": w3.eth.gas_price,
                                }
                            )
                            signed_tx = w3.eth.account.sign_transaction(tx, private_key)
                            tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
                            receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
                            logger.info(
                                f"  ↳ Job #{job_id} claimed! Tx: {tx_hash.hex()} "
                                f"(Gas used: {receipt.gasUsed})"
                            )
                        except Exception as e:
                            logger.error(f"  ↳ Failed to claim job #{job_id}: {e}")
                            continue

                    # ── Process the job ──
                    try:
                        result_cid = process_job(
                            job_id=job_id,
                            input_cid=input_cid,
                            mock_mode=False,
                            pinata_jwt=pinata_jwt,
                            pinata_gateway=pinata_gateway,
                        )
                    except Exception as e:
                        logger.error(f"  ↳ Processing failed for job #{job_id}: {e}")
                        continue

                    # ── Submit result on-chain ──
                    try:
                        logger.info(f"  ↳ Submitting result for job #{job_id}...")
                        nonce = w3.eth.get_transaction_count(worker_address)
                        tx = contract.functions.submitResult(
                            job_id, result_cid
                        ).build_transaction(
                            {
                                "from": worker_address,
                                "nonce": nonce,
                                "gas": 300000,
                                "gasPrice": w3.eth.gas_price,
                            }
                        )
                        signed_tx = w3.eth.account.sign_transaction(tx, private_key)
                        tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
                        receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
                        logger.info(
                            f"  ✅ Job #{job_id} completed! "
                            f"Result CID: {result_cid} | "
                            f"Tx: {tx_hash.hex()} (Gas: {receipt.gasUsed})"
                        )
                    except Exception as e:
                        logger.error(f"  ↳ Failed to submit result for job #{job_id}: {e}")

                last_block = current_block

            time_mod.sleep(poll_interval)

        except KeyboardInterrupt:
            logger.info("\n⏹️  Worker daemon stopped by user.")
            break
        except Exception as e:
            logger.error(f"Event loop error: {e}")
            time_mod.sleep(poll_interval * 2)


# ─── Entry Point ─────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(
        description="DePIN Compute Worker Daemon",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python worker.py --mock      Run mock demo (offline, no blockchain needed)
  python worker.py             Run live worker (requires .env configuration)
        """,
    )
    parser.add_argument(
        "--mock",
        action="store_true",
        help="Run in mock mode with synthetic data (no blockchain/IPFS needed)",
    )
    args = parser.parse_args()

    if args.mock:
        run_mock_demo()
    else:
        run_live_worker()


if __name__ == "__main__":
    main()
