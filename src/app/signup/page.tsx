"use client";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { useState, useEffect } from "react";

export default function Page() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const [mounted, setMounted] = useState(false);

  const metamask = connectors.find((c) => c.id === "injected");

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <main className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">Wallet Connection</h1>
        <p>Sign up with your wallet</p>
        <div className="text-sm text-gray-400">Loading...</div>
      </main>
    );
  }

  return (
    <main className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Wallet Connection</h1>
      <p>Sign up with your wallet</p>

      {!isConnected ? (
        <button
          className="px-4 py-2 bg-blue-600 text-white rounded"
          onClick={() => metamask && connect({ connector: metamask })}
          disabled={isPending || !metamask}
        >
          {isPending ? "Connecting..." : "Connect MetaMask"}
        </button>
      ) : (
        <div className="space-y-2">
          <div className="text-sm">Connected: {address}</div>
          <button
            className="px-4 py-2 bg-gray-800 text-white rounded"
            onClick={() => disconnect()}
          >
            Disconnect
          </button>
        </div>
      )}

      {!metamask && (
        <p className="text-sm text-red-600">MetaMask not detected. Please install the extension.</p>
      )}
    </main>
  );
}