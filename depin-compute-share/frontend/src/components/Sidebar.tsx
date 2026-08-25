"use client";

import { useState } from "react";

interface SidebarProps {
  activeTab?: string;
  onTabChange?: (id: string) => void;
}

export default function Sidebar({
  activeTab: propActiveTab = "dashboard",
  onTabChange,
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState(propActiveTab);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const navItems = [
    { id: "dashboard", icon: "M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z", label: "Dashboard Overview" },
    { id: "network", icon: "M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9", label: "Compute Network Topology" },
    { id: "escrow", icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z", label: "Escrow Protocol Form" },
    { id: "ipfs", icon: "M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4", label: "IPFS Storage Uploader" },
    { id: "nodes", icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z", label: "Job & Node Analytics" },
  ];

  const handleTabClick = (id: string, label?: string) => {
    setActiveTab(id);
    if (label) {
      setToastMessage(`Navigated to ${label}`);
      setTimeout(() => setToastMessage(null), 2000);
    }
    onTabChange?.(id);
  };

  return (
    <aside className="w-16 sm:w-20 bg-[#0c0c11] border-r border-white/[0.06] min-h-screen flex flex-col items-center py-6 justify-between flex-shrink-0 z-20 relative">
      {/* Brand Icon */}
      <div className="flex flex-col items-center gap-8">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 cursor-pointer">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>

        {/* Navigation Items */}
        <nav className="flex flex-col items-center gap-3">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id, item.label)}
                title={item.label}
                className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-white/[0.08] text-blue-400"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]"
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-500" />
                )}
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={item.icon} />
                </svg>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom User / Settings */}
      <div className="flex flex-col items-center gap-4">
        <button
          onClick={() => handleTabClick("settings", "Settings")}
          title="Settings"
          className="w-11 h-11 rounded-xl flex items-center justify-center text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04] transition-all cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>

        {/* User Profile Avatar */}
        <div
          onClick={() => handleTabClick("profile", "Profile Account")}
          className="relative w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 p-[1.5px] cursor-pointer"
        >
          <div className="w-full h-full rounded-full bg-[#0c0c11] flex items-center justify-center text-xs font-bold text-white">
            DP
          </div>
        </div>
      </div>

      {/* Floating Output Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 left-24 z-50 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium shadow-lg shadow-blue-500/30 border border-blue-400/40 animate-fade-in">
          {toastMessage}
        </div>
      )}
    </aside>
  );
}
