"use client";

import { useState } from "react";
import { ethers } from "ethers";
import {
  getEscrowContract,
  getTokenContract,
  DEFAULT_ESCROW_ADDRESS,
  DEFAULT_TOKEN_ADDRESS,
} from "@/lib/contract";

interface CreateJobFormProps {
  signer: ethers.Signer | null;
  address: string | null;
  uploadedCid: string | null;
  onJobCreated: () => void;
}

export default function CreateJobForm({
  signer,
  address,
  uploadedCid,
  onJobCreated,
}: CreateJobFormProps) {
  const [ipfsHash, setIpfsHash] = useState("");
  const [rewardAmount, setRewardAmount] = useState("10");
  const [duration, setDuration] = useState("3600");
  const [designatedWorker, setDesignatedWorker] = useState("");
  const [tokenAddress, setTokenAddress] = useState(DEFAULT_TOKEN_ADDRESS);
  const [status, setStatus] = useState<
    "idle" | "approving" | "creating" | "success" | "error"
  >("idle");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveCid = ipfsHash || uploadedCid || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signer || !address) return;

    setStatus("idle");
    setErrorMsg(null);
    setTxHash(null);

    try {
      const escrow = getEscrowContract(signer);
      const token = getTokenContract(tokenAddress, signer);
      const amount = ethers.parseEther(rewardAmount);

      setStatus("approving");
      const currentAllowance = await token.allowance(
        address,
        DEFAULT_ESCROW_ADDRESS
      );
      if (currentAllowance < amount) {
        const approveTx = await token.approve(DEFAULT_ESCROW_ADDRESS, amount);
        await approveTx.wait();
      }

      setStatus("creating");
      const worker = designatedWorker || ethers.ZeroAddress;
      const tx = await escrow.createJob(
        tokenAddress,
        amount,
        effectiveCid,
        BigInt(duration),
        worker
      );
      const receipt = await tx.wait();
      setTxHash(receipt.hash);
      setStatus("success");
      onJobCreated();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      if (msg.includes("user rejected")) {
        setErrorMsg("Transaction rejected");
      } else if (msg.includes("insufficient")) {
        setErrorMsg("Insufficient token balance or allowance");
      } else {
        setErrorMsg(msg.slice(0, 100));
      }
      setStatus("error");
    }
  };

  const isDisabled = !signer || !effectiveCid || status === "approving" || status === "creating";

  return (
    <div className="dash-card p-6 sm:p-7 space-y-5 border border-white/15 bg-gradient-to-br from-white/[0.04] to-transparent shadow-xl">
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <h3 className="text-xs uppercase font-bold tracking-wider text-white flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.8)]" />
          Post Compute Job & Lock Escrow
        </h3>
        <span className="text-[10px] font-mono text-zinc-400 px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
          Smart Contract Escrow
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-white/90 flex items-center justify-between">
            <span>Input IPFS Hash (CID)</span>
            <span className="text-[10px] font-normal text-zinc-400">Required payload identifier</span>
          </label>
          <input
            type="text"
            value={effectiveCid}
            onChange={(e) => setIpfsHash(e.target.value)}
            placeholder="Qm... (auto-filled from uploader)"
            className="w-full px-3.5 py-2.5 text-xs dash-input font-mono placeholder:text-zinc-500 border-white/15 bg-white/[0.03]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-white/90">
              Reward (Tokens)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={rewardAmount}
              onChange={(e) => setRewardAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs dash-input font-mono font-bold text-emerald-400 border-white/15 bg-white/[0.03]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-white/90">
              Timeout (Sec)
            </label>
            <input
              type="number"
              min="60"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs dash-input font-mono border-white/15 bg-white/[0.03]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-white/90">
            ERC-20 Token Address
          </label>
          <input
            type="text"
            value={tokenAddress}
            onChange={(e) => setTokenAddress(e.target.value)}
            placeholder="0x..."
            className="w-full px-3.5 py-2.5 text-xs dash-input font-mono border-white/15 bg-white/[0.03]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-white/90 flex items-center justify-between">
            <span>Designated Worker</span>
            <span className="text-[10px] font-normal text-zinc-400">Optional for open market</span>
          </label>
          <input
            type="text"
            value={designatedWorker}
            onChange={(e) => setDesignatedWorker(e.target.value)}
            placeholder="0x... (leave empty for open market)"
            className="w-full px-3.5 py-2.5 text-xs dash-input font-mono border-white/15 bg-white/[0.03]"
          />
        </div>

        <button
          type="submit"
          disabled={isDisabled}
          className="w-full py-3 text-xs btn-dash-primary flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 font-bold tracking-wide mt-2"
        >
          {status === "approving" && (
            <>
              <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Approving Tokens...
            </>
          )}
          {status === "creating" && (
            <>
              <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Creating Escrow Job...
            </>
          )}
          {(status === "idle" || status === "success" || status === "error") &&
            "Deploy Job to Escrow"}
        </button>
      </form>

      {status === "success" && txHash && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs animate-fade-in flex items-start gap-3">
          <svg className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <div>
            <p className="text-emerald-300 font-bold text-xs">Job escrow created successfully</p>
            <p className="text-[11px] text-zinc-300 font-mono mt-1 break-all bg-black/30 p-2 rounded-lg border border-emerald-500/20">Tx: {txHash}</p>
          </div>
        </div>
      )}

      {status === "error" && errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 animate-fade-in font-medium">
          ⚠️ {errorMsg}
        </div>
      )}

      {!signer && (
        <p className="text-xs text-zinc-400 text-center font-medium bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
          Connect wallet above to lock tokens & deploy job
        </p>
      )}
    </div>
  );
}
