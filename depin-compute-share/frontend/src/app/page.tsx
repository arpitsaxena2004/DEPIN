"use client";

import { useState, useCallback } from "react";
import { ethers } from "ethers";
import Sidebar from "@/components/Sidebar";
import WalletConnect from "@/components/WalletConnect";
import FileUploader from "@/components/FileUploader";
import CreateJobForm from "@/components/CreateJobForm";
import JobDashboard from "@/components/JobDashboard";
import NetworkIntegrityGauge from "@/components/NetworkIntegrityGauge";
import PredictiveDeploymentTopology from "@/components/PredictiveDeploymentTopology";

export default function Home() {
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [uploadedCid, setUploadedCid] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [timeframe, setTimeframe] = useState("This week");

  const handleProviderChange = useCallback(
    (
      newProvider: ethers.BrowserProvider | null,
      newSigner: ethers.Signer | null,
      newAddress: string | null
    ) => {
      setProvider(newProvider);
      setSigner(newSigner);
      setAddress(newAddress);
    },
    []
  );

  const handleCidReceived = useCallback((cid: string) => {
    setUploadedCid(cid);
  }, []);

  const handleJobCreated = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  const [activeTab, setActiveTab] = useState("dashboard");

  const handleTabChange = useCallback((tabId: string) => {
    setActiveTab(tabId);
    let targetId = "";
    if (tabId === "dashboard") targetId = "section-overview";
    else if (tabId === "network") targetId = "section-topology";
    else if (tabId === "escrow") targetId = "section-escrow";
    else if (tabId === "ipfs") targetId = "section-ipfs";
    else if (tabId === "nodes") targetId = "section-jobs";

    if (targetId) {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, []);

  // Dynamic stat metrics based on timeframe dropdown selection
  const timeframeStats = {
    "This week": { jobs: "245", jobsChange: "↑ 13.8%", tasks: "158", tasksChange: "↓ 4.1%", workers: "37", workersChange: "↑ 1.6%", escrow: "3,845", escrowChange: "↑ 11.8%" },
    "This month": { jobs: "1,020", jobsChange: "↑ 24.2%", tasks: "740", tasksChange: "↑ 12.5%", workers: "84", workersChange: "↑ 8.3%", escrow: "15,420", escrowChange: "↑ 18.6%" },
    "All time": { jobs: "4,590", jobsChange: "↑ 89.1%", tasks: "3,910", tasksChange: "↑ 76.4%", workers: "142", workersChange: "↑ 35.0%", escrow: "68,900", escrowChange: "↑ 42.1%" },
  }[timeframe] || { jobs: "245", jobsChange: "↑ 13.8%", tasks: "158", tasksChange: "↓ 4.1%", workers: "37", workersChange: "↑ 1.6%", escrow: "3,845", escrowChange: "↑ 11.8%" };

  return (
    <div className="flex min-h-screen bg-[#08080c] text-white">
      {/* Left Vertical Navigation Sidebar */}
      <Sidebar activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Main Dashboard Canvas */}
      <div className="flex-1 min-w-0 p-6 sm:p-8 lg:p-10 space-y-8 overflow-y-auto scroll-smooth">
        {/* ─── Top Bar / Header ───────────────────────────────────────── */}
        <header id="section-overview" className="flex items-center justify-between flex-wrap gap-6 pb-4 border-b border-white/15 scroll-mt-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              DePIN Compute Command Center
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 mt-1 font-medium">
              Decentralized Edge Compute Protocol & Escrow Analytics
            </p>
          </div>

          <div className="flex items-center gap-3.5">
            {/* Interactive Timeframe Dropdown */}
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="bg-white/10 border border-white/20 text-xs text-white font-semibold px-4 py-2.5 rounded-xl focus:outline-none focus:border-blue-400 cursor-pointer shadow-sm hover:bg-white/15 transition-all"
            >
              <option className="bg-[#12131d] text-white">This week</option>
              <option className="bg-[#12131d] text-white">This month</option>
              <option className="bg-[#12131d] text-white">All time</option>
            </select>

            {/* Wallet Connect Button */}
            <WalletConnect onProviderChange={handleProviderChange} />
          </div>
        </header>

        {/* ─── 4 Metric Cards (Top Row) ────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Total Jobs Posted */}
          <div className="dash-card p-6 space-y-4 border border-white/15">
            <div className="flex items-center justify-between text-xs text-zinc-300">
              <span className="flex items-center gap-2 font-bold tracking-wide text-white">
                <span className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.8)]" />
                Total Jobs Posted
              </span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-extrabold font-mono text-white tracking-tight">{timeframeStats.jobs}</p>
                <div className="flex items-center gap-1 mt-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20 font-bold w-fit">
                  <span>{timeframeStats.jobsChange}</span>
                </div>
              </div>
              <div className="flex items-end gap-1.5 h-10">
                {[40, 65, 30, 85, 55, 90, 75].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className="w-2 bg-gradient-to-t from-emerald-500 to-cyan-400 rounded-sm"
                  />
                ))}
              </div>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium">Filtered by: {timeframe}</p>
          </div>

          {/* Card 2: Tasks Completed */}
          <div className="dash-card p-6 space-y-4 border border-white/15">
            <div className="flex items-center justify-between text-xs text-zinc-300">
              <span className="flex items-center gap-2 font-bold tracking-wide text-white">
                <span className="w-2 h-2 rounded-full bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.8)]" />
                Tasks Completed
              </span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-extrabold font-mono text-white tracking-tight">{timeframeStats.tasks}</p>
                <div className="flex items-center gap-1 mt-1.5 text-xs text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-lg border border-rose-500/20 font-bold w-fit">
                  <span>{timeframeStats.tasksChange}</span>
                </div>
              </div>
              <div className="flex items-end gap-1.5 h-10">
                {[60, 45, 80, 50, 75, 40, 65].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className="w-2 bg-gradient-to-t from-rose-500 to-orange-400 rounded-sm"
                  />
                ))}
              </div>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium">Filtered by: {timeframe}</p>
          </div>

          {/* Card 3: Active Worker Nodes */}
          <div className="dash-card p-6 space-y-4 border border-white/15">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="flex items-center gap-2 font-bold tracking-wide text-white">
                <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
                Active Worker Nodes
              </span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-extrabold font-mono text-white tracking-tight">{timeframeStats.workers}</p>
                <div className="flex items-center gap-1 mt-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20 font-bold w-fit">
                  <span>{timeframeStats.workersChange}</span>
                </div>
              </div>
              <div className="flex items-end gap-1.5 h-10">
                {[30, 50, 40, 70, 60, 85, 95].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className="w-2 bg-gradient-to-t from-emerald-500 to-teal-400 rounded-sm"
                  />
                ))}
              </div>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium">Filtered by: {timeframe}</p>
          </div>

          {/* Card 4: Tokens Escrowed */}
          <div className="dash-card p-6 space-y-4 border border-white/15">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="flex items-center gap-2 font-bold tracking-wide text-white">
                <span className="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_6px_rgba(192,132,252,0.8)]" />
                Tokens Escrowed
              </span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-extrabold font-mono text-white tracking-tight">{timeframeStats.escrow}</p>
                <div className="flex items-center gap-1 mt-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20 font-bold w-fit">
                  <span>{timeframeStats.escrowChange}</span>
                </div>
              </div>
              <div className="relative w-10 h-10">
                <svg className="w-10 h-10 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="3.5"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="3.5"
                    strokeDasharray="75, 100"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-zinc-300 font-medium">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" /> Active</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-400" /> Locked</span>
            </div>
          </div>
        </div>

        {/* ─── Middle Section (Network Integrity Arc + Topology Diagram) ── */}
        <div id="section-topology" className="grid grid-cols-1 lg:grid-cols-12 gap-8 scroll-mt-6">
          <div className="lg:col-span-5">
            <NetworkIntegrityGauge />
          </div>
          <div className="lg:col-span-7">
            <PredictiveDeploymentTopology />
          </div>
        </div>

        {/* ─── Bottom Section (Task Upload & Escrow Form + Live Task Feed) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-8">
            <div id="section-ipfs" className="scroll-mt-6">
              <FileUploader onCidReceived={handleCidReceived} />
            </div>
            <div id="section-escrow" className="scroll-mt-6">
              <CreateJobForm
                signer={signer}
                address={address}
                uploadedCid={uploadedCid}
                onJobCreated={handleJobCreated}
              />
            </div>
          </div>

          <div id="section-jobs" className="lg:col-span-7 scroll-mt-6">
            <JobDashboard
              provider={provider}
              refreshTrigger={refreshTrigger}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
