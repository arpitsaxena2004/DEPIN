"use client";

import { useState } from "react";

interface NodeDetail {
  id: string;
  count: number;
  type: "active" | "at_risk" | "breached" | "idle" | "new";
  ip: string;
  location: string;
  latency: string;
  tflops: string;
  status: string;
}

export default function PredictiveDeploymentTopology() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedNode, setSelectedNode] = useState<NodeDetail | null>(null);

  const filters = ["All", "At Risk", "Breached", "Idle", "New Detections"];

  const nodes: NodeDetail[] = [
    { id: "#3652", count: 3652, type: "active", ip: "192.168.1.101", location: "US East (N. Virginia)", latency: "12ms", tflops: "42.5 TFLOPS", status: "Primary Master Pool" },
    { id: "#1786", count: 1786, type: "at_risk", ip: "45.248.971.32", location: "EU Central (Frankfurt)", latency: "48ms", tflops: "28.1 TFLOPS", status: "High Memory Load" },
    { id: "#1278", count: 1278, type: "new", ip: "185.123.917.153", location: "AP East (Tokyo)", latency: "24ms", tflops: "36.0 TFLOPS", status: "Newly Registered Node" },
    { id: "#1945", count: 1945, type: "idle", ip: "103.22.191.52", location: "US West (Oregon)", latency: "18ms", tflops: "19.4 TFLOPS", status: "Awaiting Compute Task" },
    { id: "#1289", count: 1289, type: "active", ip: "172.67.142.99", location: "SA East (São Paulo)", latency: "85ms", tflops: "22.8 TFLOPS", status: "Processing OpenCV Job" },
    { id: "#896", count: 896, type: "idle", ip: "198.51.100.44", location: "AP South (Mumbai)", latency: "32ms", tflops: "15.2 TFLOPS", status: "Standby Mode" },
    { id: "#936", count: 936, type: "at_risk", ip: "203.0.113.88", location: "EU West (London)", latency: "62ms", tflops: "18.6 TFLOPS", status: "High Temperature Warning" },
    { id: "#828", count: 828, type: "new", ip: "198.51.100.12", location: "AP Southeast (Singapore)", latency: "29ms", tflops: "24.0 TFLOPS", status: "Verifying Proof" },
  ];

  // Helper to check if node matches active filter
  const isNodeVisible = (nodeType: string) => {
    if (activeFilter === "All") return true;
    if (activeFilter === "At Risk" && nodeType === "at_risk") return true;
    if (activeFilter === "Breached" && nodeType === "breached") return true;
    if (activeFilter === "Idle" && nodeType === "idle") return true;
    if (activeFilter === "New Detections" && nodeType === "new") return true;
    return false;
  };

  return (
    <div className="dash-card p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden min-h-[360px] border border-white/15 bg-gradient-to-br from-white/[0.04] to-transparent shadow-xl h-full">
      {/* Top Header & Filter Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-4 pb-3 border-b border-white/10 z-10">
        <div>
          <h3 className="text-xs uppercase font-bold tracking-wider text-white flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
            Compute Node Network Topology
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
              Interactive
            </span>
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Click any node circle to inspect worker performance & proof logs
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-white/[0.03] p-1 rounded-lg border border-white/[0.06]">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`filter-tab cursor-pointer ${activeFilter === filter ? "active" : ""}`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Orbit Rings & Node Topology Graphic */}
      <div className="relative w-full h-64 flex items-center justify-center my-2">
        {/* Orbital SVG Rings */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 500 240">
          <ellipse cx="250" cy="120" rx="220" ry="100" fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1" strokeDasharray="4 4" />
          <ellipse cx="250" cy="120" rx="160" ry="70" fill="none" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
          <ellipse cx="250" cy="120" rx="100" ry="45" fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1" strokeDasharray="4 4" />
        </svg>

        {/* Central Node #3652 */}
        <div
          onClick={() => setSelectedNode(nodes[0])}
          className={`absolute w-28 h-28 rounded-full bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-500 border-4 border-blue-400/40 shadow-[0_0_40px_rgba(59,130,246,0.5)] flex items-center justify-center text-white font-mono font-bold text-lg cursor-pointer hover:scale-110 transition-all z-10 ${
            isNodeVisible(nodes[0].type) ? "opacity-100 scale-100" : "opacity-25 scale-90"
          }`}
        >
          {nodes[0].count}
        </div>

        {/* Orbit Node #1786 (At Risk) */}
        <div
          onClick={() => setSelectedNode(nodes[1])}
          className={`absolute top-4 right-16 w-16 h-16 rounded-full bg-gradient-to-tr from-purple-800 to-pink-600 border-2 border-pink-400/40 shadow-[0_0_20px_rgba(236,72,153,0.4)] flex items-center justify-center text-white font-mono text-xs font-bold cursor-pointer hover:scale-110 transition-all ${
            isNodeVisible(nodes[1].type) ? "opacity-100" : "opacity-25"
          }`}
        >
          {nodes[1].count}
        </div>

        {/* Orbit Node #1278 (New Detections) */}
        <div
          onClick={() => setSelectedNode(nodes[2])}
          className={`absolute top-16 left-12 w-20 h-20 rounded-full bg-gradient-to-tr from-cyan-800 to-teal-500 border-2 border-cyan-300/40 shadow-[0_0_25px_rgba(6,182,212,0.4)] flex items-center justify-center text-white font-mono text-sm font-bold cursor-pointer hover:scale-110 transition-all ${
            isNodeVisible(nodes[2].type) ? "opacity-100" : "opacity-25"
          }`}
        >
          {nodes[2].count}
        </div>

        {/* Orbit Node #1945 (Idle) */}
        <div
          onClick={() => setSelectedNode(nodes[3])}
          className={`absolute bottom-4 left-24 w-16 h-16 rounded-full bg-gradient-to-tr from-purple-900 to-violet-600 border-2 border-violet-400/40 shadow-[0_0_20px_rgba(139,92,246,0.4)] flex items-center justify-center text-white font-mono text-xs font-bold cursor-pointer hover:scale-110 transition-all ${
            isNodeVisible(nodes[3].type) ? "opacity-100" : "opacity-25"
          }`}
        >
          {nodes[3].count}
        </div>

        {/* Orbit Node #1289 (Active) */}
        <div
          onClick={() => setSelectedNode(nodes[4])}
          className={`absolute bottom-2 right-36 w-14 h-14 rounded-full bg-gradient-to-tr from-blue-900 to-indigo-600 border-2 border-blue-400/40 shadow-[0_0_20px_rgba(59,130,246,0.3)] flex items-center justify-center text-white font-mono text-xs font-bold cursor-pointer hover:scale-110 transition-all ${
            isNodeVisible(nodes[4].type) ? "opacity-100" : "opacity-25"
          }`}
        >
          {nodes[4].count}
        </div>

        {/* Orbit Node #896 (Idle) */}
        <div
          onClick={() => setSelectedNode(nodes[5])}
          className={`absolute bottom-12 right-6 w-16 h-16 rounded-full bg-gradient-to-tr from-indigo-900 to-purple-800 border-2 border-purple-400/30 shadow-[0_0_15px_rgba(168,85,247,0.3)] flex items-center justify-center text-white font-mono text-xs font-bold cursor-pointer hover:scale-110 transition-all ${
            isNodeVisible(nodes[5].type) ? "opacity-100" : "opacity-25"
          }`}
        >
          {nodes[5].count}
        </div>

        {/* Node #936 */}
        <div
          onClick={() => setSelectedNode(nodes[6])}
          className={`absolute top-6 left-32 w-10 h-10 rounded-full bg-blue-900/80 border border-blue-400/40 text-[10px] font-mono text-blue-200 font-bold flex items-center justify-center cursor-pointer hover:scale-110 transition-all ${
            isNodeVisible(nodes[6].type) ? "opacity-100" : "opacity-25"
          }`}
        >
          {nodes[6].count}
        </div>

        {/* Node #828 */}
        <div
          onClick={() => setSelectedNode(nodes[7])}
          className={`absolute top-20 right-32 w-10 h-10 rounded-full bg-cyan-900/80 border border-cyan-400/40 text-[10px] font-mono text-cyan-200 font-bold flex items-center justify-center cursor-pointer hover:scale-110 transition-all ${
            isNodeVisible(nodes[7].type) ? "opacity-100" : "opacity-25"
          }`}
        >
          {nodes[7].count}
        </div>
      </div>

      {/* Legend Footer */}
      <div className="flex items-center justify-center gap-6 text-[11px] text-zinc-400 pt-3 border-t border-white/[0.06] z-10">
        <div className="flex items-center gap-1.5 cursor-pointer" onClick={() => setActiveFilter("At Risk")}>
          <span className="w-2 h-2 rounded-full bg-pink-500" />
          <span>At Risk</span>
        </div>
        <div className="flex items-center gap-1.5 cursor-pointer" onClick={() => setActiveFilter("All")}>
          <span className="w-2 h-2 rounded-full bg-blue-500" />
          <span>Active Nodes</span>
        </div>
        <div className="flex items-center gap-1.5 cursor-pointer" onClick={() => setActiveFilter("Idle")}>
          <span className="w-2 h-2 rounded-full bg-purple-500" />
          <span>Dormant</span>
        </div>
        <div className="flex items-center gap-1.5 cursor-pointer" onClick={() => setActiveFilter("New Detections")}>
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          <span>New Workers</span>
        </div>
      </div>

      {/* Node Detail Modal / Output Popup */}
      {selectedNode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setSelectedNode(null)}
        >
          <div
            className="relative w-full max-w-md p-6 rounded-2xl dash-card border border-blue-500/30 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 font-mono font-bold">
                  {selectedNode.id}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Worker Node Details</h4>
                  <p className="text-xs text-zinc-400 font-mono">{selectedNode.ip}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors text-xs"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <p className="text-zinc-500 text-[10px] uppercase font-semibold">Location</p>
                <p className="font-semibold text-zinc-200 mt-0.5">{selectedNode.location}</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <p className="text-zinc-500 text-[10px] uppercase font-semibold">Latency</p>
                <p className="font-mono font-bold text-emerald-400 mt-0.5">{selectedNode.latency}</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <p className="text-zinc-500 text-[10px] uppercase font-semibold">Compute Power</p>
                <p className="font-mono font-bold text-blue-400 mt-0.5">{selectedNode.tflops}</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <p className="text-zinc-500 text-[10px] uppercase font-semibold">Node Status</p>
                <p className="font-semibold text-purple-300 mt-0.5">{selectedNode.status}</p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedNode(null)}
                className="px-4 py-2 rounded-xl btn-dash-primary text-xs font-semibold"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
