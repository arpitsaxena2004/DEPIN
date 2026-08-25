"use client";

import { useState } from "react";

export default function NetworkIntegrityGauge() {
  const [showModal, setShowModal] = useState(false);

  return (
    <div className="dash-card p-6 sm:p-7 space-y-5 flex flex-col justify-between relative border border-white/15 bg-gradient-to-br from-white/[0.04] to-transparent shadow-xl h-full">
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div>
          <h3 className="text-xs uppercase font-bold tracking-wider text-white flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse" />
            Network Integrity & Trust
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Ensures accuracy & proof verification of compute nodes
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all cursor-pointer shadow-sm"
        >
          View Breakdown
        </button>
      </div>

      {/* SVG Arc Gauge Chart */}
      <div className="relative flex flex-col items-center justify-center pt-2">
        <svg className="w-56 h-28" viewBox="0 0 200 100">
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="50%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
          {/* Background Arc Track */}
          <path
            d="M 20 90 A 80 80 0 0 1 180 90"
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="16"
            strokeLinecap="round"
          />
          {/* Value Arc Fill */}
          <path
            d="M 20 90 A 80 80 0 0 1 165 42"
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth="16"
            strokeLinecap="round"
          />
        </svg>

        {/* Center Big Value */}
        <div className="absolute bottom-1 text-center">
          <p className="text-[10px] uppercase font-semibold text-zinc-400">Total Integrity</p>
          <p className="text-3xl font-extrabold font-mono text-white tracking-tight">98.6%</p>
        </div>
      </div>

      {/* Sub Metrics Row */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-center">
        <div className="p-1.5 rounded-lg hover:bg-white/[0.02] cursor-pointer" onClick={() => setShowModal(true)}>
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>Critical</span>
          </div>
          <p className="text-sm font-bold font-mono text-white mt-1">2,573</p>
        </div>
        <div className="p-1.5 rounded-lg hover:bg-white/[0.02] cursor-pointer" onClick={() => setShowModal(true)}>
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>Suspicious</span>
          </div>
          <p className="text-sm font-bold font-mono text-white mt-1">2,117</p>
        </div>
        <div className="p-1.5 rounded-lg hover:bg-white/[0.02] cursor-pointer" onClick={() => setShowModal(true)}>
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Stable</span>
          </div>
          <p className="text-sm font-bold font-mono text-white mt-1">3,179</p>
        </div>
      </div>

      {/* Integrity Breakdown Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowModal(false)}
        >
          <div
            className="relative w-full max-w-md p-6 rounded-2xl dash-card border border-white/20 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Network Integrity Breakdown
              </h4>
              <button
                onClick={() => setShowModal(false)}
                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                <div className="flex justify-between font-semibold">
                  <span className="text-emerald-400">Stable Verification Checks</span>
                  <span className="font-mono text-zinc-200">3,179 Jobs (40.4%)</span>
                </div>
                <p className="text-[11px] text-zinc-400">Passed ZK-Proof output verification with zero anomalies.</p>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                <div className="flex justify-between font-semibold">
                  <span className="text-rose-400">Critical Anomaly Flagged</span>
                  <span className="font-mono text-zinc-200">2,573 Jobs (32.7%)</span>
                </div>
                <p className="text-[11px] text-zinc-400">Re-execution consensus initiated due to output hash mismatch.</p>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                <div className="flex justify-between font-semibold">
                  <span className="text-amber-400">Suspicious Timeout Delay</span>
                  <span className="font-mono text-zinc-200">2,117 Jobs (26.9%)</span>
                </div>
                <p className="text-[11px] text-zinc-400">Worker node delayed proof submission beyond 80% timeout threshold.</p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl btn-dash-primary text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
