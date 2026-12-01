import { ethers } from "ethers";

// ─── Default contract address (Hardhat local deployment) ────────────────────
export const DEFAULT_ESCROW_ADDRESS =
  process.env.NEXT_PUBLIC_ESCROW_ADDRESS ||
  "0x5FbDB2315678afecb367f032d93F642f64180aa3";

export const DEFAULT_TOKEN_ADDRESS =
  process.env.NEXT_PUBLIC_TOKEN_ADDRESS ||
  "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

// ─── Escrow ABI (extracted from Hardhat artifacts) ──────────────────────────
export const ESCROW_ABI = [
  { inputs: [], name: "EmptyIpfsHash", type: "error" },
  { inputs: [], name: "InvalidAmount", type: "error" },
  { inputs: [], name: "InvalidDuration", type: "error" },
  { inputs: [], name: "InvalidJobStatus", type: "error" },
  { inputs: [], name: "InvalidToken", type: "error" },
  { inputs: [], name: "JobExpired", type: "error" },
  { inputs: [], name: "JobNotFound", type: "error" },
  { inputs: [], name: "ReentrancyGuardReentrantCall", type: "error" },
  {
    inputs: [{ name: "token", type: "address" }],
    name: "SafeERC20FailedOperation",
    type: "error",
  },
  { inputs: [], name: "TimeoutNotExpired", type: "error" },
  { inputs: [], name: "UnauthorizedClient", type: "error" },
  { inputs: [], name: "UnauthorizedWorker", type: "error" },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "jobId", type: "uint256" },
      { indexed: true, name: "worker", type: "address" },
    ],
    name: "JobClaimed",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "jobId", type: "uint256" },
      { indexed: true, name: "worker", type: "address" },
      { indexed: false, name: "resultIpfsHash", type: "string" },
      { indexed: false, name: "reward", type: "uint256" },
    ],
    name: "JobCompleted",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "jobId", type: "uint256" },
      { indexed: true, name: "client", type: "address" },
      { indexed: true, name: "designatedWorker", type: "address" },
      { indexed: false, name: "token", type: "address" },
      { indexed: false, name: "reward", type: "uint256" },
      { indexed: false, name: "inputIpfsHash", type: "string" },
      { indexed: false, name: "timeout", type: "uint256" },
    ],
    name: "JobCreated",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "jobId", type: "uint256" },
      { indexed: true, name: "client", type: "address" },
      { indexed: false, name: "amount", type: "uint256" },
    ],
    name: "JobRefunded",
    type: "event",
  },
  {
    inputs: [{ name: "jobId", type: "uint256" }],
    name: "claimJob",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "jobId", type: "uint256" }],
    name: "claimRefund",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "token", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "inputIpfsHash", type: "string" },
      { name: "durationSec", type: "uint256" },
      { name: "designatedWorker", type: "address" },
    ],
    name: "createJob",
    outputs: [{ name: "jobId", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "jobId", type: "uint256" }],
    name: "getJob",
    outputs: [
      {
        components: [
          { name: "id", type: "uint256" },
          { name: "client", type: "address" },
          { name: "worker", type: "address" },
          { name: "token", type: "address" },
          { name: "reward", type: "uint256" },
          { name: "inputIpfsHash", type: "string" },
          { name: "resultIpfsHash", type: "string" },
          { name: "timeout", type: "uint256" },
          { name: "status", type: "uint8" },
        ],
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "jobCount",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "", type: "uint256" }],
    name: "jobs",
    outputs: [
      { name: "id", type: "uint256" },
      { name: "client", type: "address" },
      { name: "worker", type: "address" },
      { name: "token", type: "address" },
      { name: "reward", type: "uint256" },
      { name: "inputIpfsHash", type: "string" },
      { name: "resultIpfsHash", type: "string" },
      { name: "timeout", type: "uint256" },
      { name: "status", type: "uint8" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { name: "jobId", type: "uint256" },
      { name: "resultIpfsHash", type: "string" },
    ],
    name: "submitResult",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
];

// ─── ERC-20 ABI (approval + balanceOf) ──────────────────────────────────────
export const ERC20_ABI = [
  {
    inputs: [
      { name: "spender", type: "address" },
      { name: "value", type: "uint256" },
    ],
    name: "approve",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    name: "allowance",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "symbol",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "decimals",
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view",
    type: "function",
  },
];

// ─── Job Status Enum ────────────────────────────────────────────────────────
export const JOB_STATUS = ["Created", "Claimed", "Completed", "Refunded"] as const;
export type JobStatus = (typeof JOB_STATUS)[number];

export interface Job {
  id: bigint;
  client: string;
  worker: string;
  token: string;
  reward: bigint;
  inputIpfsHash: string;
  resultIpfsHash: string;
  timeout: bigint;
  status: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

export function getEscrowContract(signerOrProvider: ethers.Signer | ethers.Provider) {
  return new ethers.Contract(DEFAULT_ESCROW_ADDRESS, ESCROW_ABI, signerOrProvider);
}

export function getTokenContract(
  address: string,
  signerOrProvider: ethers.Signer | ethers.Provider
) {
  return new ethers.Contract(address, ERC20_ABI, signerOrProvider);
}

export function ipfsUrl(
  cid: string,
  jobId?: number | bigint,
  kind?: "input" | "output"
): string {
  const params = new URLSearchParams();
  if (jobId !== undefined) params.set("jobId", String(jobId));
  if (kind) params.set("kind", kind);
  const qs = params.toString();
  return `/api/ipfs/${cid}${qs ? `?${qs}` : ""}`;
}
