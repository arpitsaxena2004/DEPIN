"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";

declare global {
  interface Window {
    ethereum?: ethers.Eip1193Provider & {
      isMetaMask?: boolean;
      on: (event: string, callback: (...args: any[]) => void) => void;
      removeListener: (event: string, callback: (...args: any[]) => void) => void;
    };
  }
}

interface WalletState {
  address: string | null;
  balance: string;
  chainId: number | null;
  isConnecting: boolean;
}

export default function WalletConnect({
  onProviderChange,
}: {
  onProviderChange?: (
    provider: ethers.Provider | null,
    signer: ethers.Signer | null,
    address: string | null
  ) => void;
}) {
  const [wallet, setWallet] = useState<WalletState>({
    address: null,
    balance: "0",
    chainId: null,
    isConnecting: false,
  });
  const [error, setError] = useState<string | null>(null);

  const NETWORK_NAMES: Record<number, string> = {
    1: "Ethereum",
    31337: "Hardhat",
    80002: "Amoy",
    421614: "Arb Sepolia",
    11155111: "Sepolia",
  };

  const updateWalletInfo = useCallback(
    async (provider: ethers.BrowserProvider) => {
      try {
        const signer = await provider.getSigner();
        const address = await signer.getAddress();
        const balance = await provider.getBalance(address);
        const network = await provider.getNetwork();

        setWallet({
          address,
          balance: ethers.formatEther(balance),
          chainId: Number(network.chainId),
          isConnecting: false,
        });
        setError(null);
        onProviderChange?.(provider, signer, address);
      } catch {
        setError("Failed to get wallet info");
      }
    },
    [onProviderChange]
  );

  const connect = async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      setError("MetaMask not detected.");
      return;
    }

    setWallet((w) => ({ ...w, isConnecting: true }));
    setError(null);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);

      // Auto-switch / add Hardhat Local network (31337)
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0x7a69" }],
        });
      } catch (switchError: any) {
        if (
          switchError?.code === 4902 ||
          switchError?.data?.originalError?.code === 4902 ||
          switchError?.message?.includes("Unrecognized chain ID")
        ) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: "0x7a69",
                chainName: "Hardhat Local",
                nativeCurrency: {
                  name: "Ether",
                  symbol: "ETH",
                  decimals: 18,
                },
                rpcUrls: ["http://127.0.0.1:8545"],
              },
            ],
          });
        }
      }

      // Recreate provider after chain switch so signer is fresh and authorized
      const freshProvider = new ethers.BrowserProvider(window.ethereum);
      await freshProvider.send("eth_requestAccounts", []);
      await updateWalletInfo(freshProvider);
    } catch (err: any) {
      let message = "Connection rejected";
      if (err?.code === -32002 || err?.message?.includes("already pending")) {
        message = "Pending request! Open MetaMask extension to approve.";
      } else if (err instanceof Error) {
        message = err.message;
      }
      setError(message);
      setWallet((w) => ({ ...w, isConnecting: false }));
    }
  };

  const disconnect = useCallback(() => {
    setWallet({
      address: null,
      balance: "0",
      chainId: null,
      isConnecting: false,
    });
    onProviderChange?.(null, null, null);
  }, [onProviderChange]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) return;

    const eth = window.ethereum;

    // Check if wallet is already connected
    const checkConnected = async () => {
      try {
        const provider = new ethers.BrowserProvider(eth);
        const accounts = await provider.send("eth_accounts", []);
        if (accounts && accounts.length > 0) {
          await updateWalletInfo(provider);
        }
      } catch {
        // ignore initial check failure
      }
    };
    checkConnected();

    const handleAccountsChanged = async (accounts: any) => {
      if (!accounts || accounts.length === 0) {
        disconnect();
      } else {
        const provider = new ethers.BrowserProvider(eth);
        await updateWalletInfo(provider);
      }
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    eth.on("accountsChanged", handleAccountsChanged);
    eth.on("chainChanged", handleChainChanged);

    return () => {
      eth.removeListener?.("accountsChanged", handleAccountsChanged);
      eth.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [updateWalletInfo, disconnect]);

  const connectDevWallet = async () => {
    try {
      setWallet((w) => ({ ...w, isConnecting: true }));
      setError(null);
      const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545";
      const jsonProvider = new ethers.JsonRpcProvider(rpcUrl);
      const signer = await jsonProvider.getSigner(0);
      const address = await signer.getAddress();
      const balance = await jsonProvider.getBalance(address);
      const network = await jsonProvider.getNetwork();

      setWallet({
        address,
        balance: ethers.formatEther(balance),
        chainId: Number(network.chainId),
        isConnecting: false,
      });
      // Pass jsonProvider so dashboard sync works with dev wallet
      onProviderChange?.(jsonProvider, signer, address);
    } catch {
      setError("Local node not responding at http://127.0.0.1:8545");
      setWallet((w) => ({ ...w, isConnecting: false }));
    }
  };

  const networkName = wallet.chainId
    ? NETWORK_NAMES[wallet.chainId] || `Chain ${wallet.chainId}`
    : "";

  return (
    <div className="relative">
      {wallet.address ? (
        <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="font-mono font-medium text-white">
              {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
            </span>
          </div>
          <div className="h-3.5 w-[1px] bg-white/10" />
          <span className="font-mono text-zinc-400">
            {parseFloat(wallet.balance).toFixed(3)} ETH
          </span>
          <span className="text-zinc-500 font-medium hidden sm:inline">
            ({networkName})
          </span>
          <button
            onClick={disconnect}
            className="ml-1 px-2.5 py-1 text-[11px] rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            Disconnect
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            onClick={connect}
            disabled={wallet.isConnecting}
            className="btn-dash-primary px-3.5 py-2 text-xs flex items-center gap-2 cursor-pointer"
          >
            {wallet.isConnecting ? (
              <>
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Connecting...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 text-blue-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Connect MetaMask
              </>
            )}
          </button>
          <button
            onClick={connectDevWallet}
            disabled={wallet.isConnecting}
            className="px-3 py-2 text-xs font-medium rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 transition-all cursor-pointer flex items-center gap-1.5"
            title="1-Click Connect to Local Hardhat Node Account (10,000 ETH)"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Dev Wallet (1-Click)
          </button>
        </div>
      )}
      {error && (
        <p className="absolute -bottom-5 right-0 text-[10px] text-rose-400 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
