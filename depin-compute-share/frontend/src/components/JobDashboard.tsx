"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import {
  getEscrowContract,
  JOB_STATUS,
  ipfsUrl,
  type Job,
} from "@/lib/contract";

interface JobDashboardProps {
  provider: ethers.Provider | null;
  refreshTrigger: number;
}

interface JobDisplay extends Job {
  timeRemaining: number;
}

export default function JobDashboard({
  provider,
  refreshTrigger,
}: JobDashboardProps) {
  const [jobs, setJobs] = useState<JobDisplay[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewingImage, setViewingImage] = useState<string | null>(null);

  const [nodeOffline, setNodeOffline] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setNodeOffline(false);
    try {
      // Use a direct RPC provider for read-only calls so it works
      // regardless of MetaMask's connected network
      const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545";
      const readProvider = new ethers.JsonRpcProvider(rpcUrl, undefined, {
        staticNetwork: true,
      });

      // Test connection with a short timeout / catch
      const escrow = getEscrowContract(readProvider);
      const count = await escrow.jobCount().catch((rpcErr) => {
        setNodeOffline(true);
        return null;
      });

      if (count === null) {
        setLoading(false);
        return;
      }

      const jobCount = Number(count);
      if (jobCount === 0) {
        setJobs([]);
        setLoading(false);
        return;
      }

      const now = Math.floor(Date.now() / 1000);
      const fetchedJobs: JobDisplay[] = [];

      for (let i = 1; i <= jobCount; i++) {
        try {
          const job = await escrow.getJob(i);
          fetchedJobs.push({
            id: job.id,
            client: job.client,
            worker: job.worker,
            token: job.token,
            reward: job.reward,
            inputIpfsHash: job.inputIpfsHash,
            resultIpfsHash: job.resultIpfsHash,
            timeout: job.timeout,
            status: Number(job.status),
            timeRemaining: Math.max(0, Number(job.timeout) - now),
          });
        } catch {
          // Job might not exist
        }
      }

      setJobs(fetchedJobs.reverse());
    } catch {
      setNodeOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs, refreshTrigger]);

  useEffect(() => {
    const interval = setInterval(() => {
      setJobs((prev) =>
        prev.map((job) => ({
          ...job,
          timeRemaining: Math.max(
            0,
            Number(job.timeout) - Math.floor(Date.now() / 1000)
          ),
        }))
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatCountdown = (seconds: number) => {
    if (seconds <= 0) return "Expired";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  };

  const statusBadge = (status: number) => {
    switch (status) {
      case 0:
        return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      case 1:
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      case 2:
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      case 3:
        return "bg-rose-500/10 text-rose-400 border-rose-500/20";
      default:
        return "bg-zinc-800 text-zinc-400 border-zinc-700";
    }
  };

  return (
    <div className="dash-card p-6 sm:p-7 space-y-5 border border-white/15 bg-gradient-to-br from-white/[0.04] to-transparent shadow-xl">
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div>
          <h3 className="text-xs uppercase font-bold tracking-wider text-white flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
            Task Queue & Job Stream
          </h3>
          <p className="text-xs text-zinc-400 mt-1">Live on-chain compute task state & execution status</p>
        </div>
        <button
          onClick={fetchJobs}
          disabled={loading || !provider}
          className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs font-medium text-white hover:bg-white/20 transition-all disabled:opacity-30 cursor-pointer flex items-center gap-1.5"
        >
          <svg
            className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Sync Jobs
        </button>
      </div>

      {nodeOffline && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-1">
          <div className="flex items-center gap-2 text-amber-400 font-bold">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Local Hardhat Node Offline
          </div>
          <p className="text-zinc-400 text-[11px]">
            Cannot connect to <span className="font-mono text-zinc-300">http://127.0.0.1:8545</span>. Run <code className="text-amber-300 bg-white/5 px-1 py-0.5 rounded">npx hardhat node</code> in <code className="text-zinc-300">contracts/</code> to sync live jobs.
          </p>
        </div>
      )}

      {!provider && !nodeOffline && (
        <div className="text-center py-12 text-zinc-500 text-xs font-normal border border-dashed border-white/10 rounded-xl">
          Connect wallet to sync live compute jobs from blockchain
        </div>
      )}

      {provider && jobs.length === 0 && !loading && !nodeOffline && (
        <div className="text-center py-12 text-zinc-500 text-xs border border-dashed border-white/10 rounded-xl space-y-1">
          <p className="font-medium text-zinc-300">No compute jobs in queue</p>
          <p className="text-[11px] text-zinc-500">Post a new task using the uploader form on the left</p>
        </div>
      )}

      {loading && jobs.length === 0 && (
        <div className="text-center py-12 text-zinc-400 text-xs">
          <svg className="animate-spin h-5 w-5 text-blue-400 mx-auto mb-2" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Syncing on-chain state...
        </div>
      )}

      {/* Styled Task List Matching "Top Threats" Table in Reference Image */}
      <div className="space-y-2.5">
        {jobs.map((job) => (
          <div
            key={Number(job.id)}
            className="p-3.5 rounded-xl bg-[#0e0e14] border border-white/[0.06] hover:border-white/15 transition-colors space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-white">
                  Job #{Number(job.id)}
                </span>
                <span
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${statusBadge(
                    job.status
                  )}`}
                >
                  {JOB_STATUS[job.status]}
                </span>
              </div>
              <p className="text-xs font-bold font-mono text-blue-400">
                {ethers.formatEther(job.reward)} Tokens
              </p>
            </div>

            {/* Metric Bars & Worker Info */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <p className="text-zinc-500 font-medium">Client Address</p>
                <p className="font-mono text-zinc-300 truncate">
                  {job.client.slice(0, 6)}...{job.client.slice(-4)}
                </p>
              </div>
              <div>
                <p className="text-zinc-500 font-medium">Assigned Worker</p>
                <p className="font-mono text-zinc-300 truncate">
                  {job.worker === ethers.ZeroAddress
                    ? "Open Pool"
                    : `${job.worker.slice(0, 6)}...${job.worker.slice(-4)}`}
                </p>
              </div>
              <div>
                <p className="text-zinc-500 font-medium">Timeout Clock</p>
                <p
                  className={`font-mono font-semibold ${
                    job.timeRemaining > 0 && job.status < 2
                      ? "text-blue-400"
                      : "text-zinc-500"
                  }`}
                >
                  {job.status >= 2
                    ? JOB_STATUS[job.status]
                    : formatCountdown(job.timeRemaining)}
                </p>
              </div>
              <div>
                <p className="text-zinc-500 font-medium">Input CID</p>
                <a
                  href={ipfsUrl(job.inputIpfsHash, job.id, "input")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-blue-400 hover:underline truncate block"
                >
                  {job.inputIpfsHash.slice(0, 8)}...
                </a>
              </div>
            </div>

            {job.status === 2 && job.resultIpfsHash && (
              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <span className="text-[11px] text-zinc-400">
                  Result Proof: <span className="font-mono text-zinc-200">{job.resultIpfsHash.slice(0, 14)}...</span>
                </span>
                <button
                  onClick={() => setViewingImage(ipfsUrl(job.resultIpfsHash, job.id, "output"))}
                  className="px-3 py-1 text-xs rounded-lg btn-dash-primary text-white cursor-pointer"
                >
                  View Result Image
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Image Modal */}
      {viewingImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setViewingImage(null)}
        >
          <div
            className="relative max-w-2xl max-h-[80vh] p-3 rounded-2xl dash-card border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setViewingImage(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors z-10 cursor-pointer text-xs"
            >
              ✕
            </button>
            <img
              src={viewingImage}
              alt="Processed output"
              className="max-w-full max-h-[70vh] rounded-xl object-contain"
            />
            <div className="mt-2.5 text-center">
              <a
                href={viewingImage}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-400 font-bold hover:underline"
              >
                Open Full Image in New Tab ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
