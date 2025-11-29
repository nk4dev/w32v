"use client";
import { useAccount, useBalance, useReadContract } from "wagmi";
import { useEffect, useState } from "react";

// Minimal ERC-20 ABI (balanceOf, decimals, symbol)
const erc20Abi = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "uint256" }]
  },
  {
    name: "decimals",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }]
  },
  {
    name: "symbol",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }]
  }
] as const;

export default function BalancePage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { address, chain, isConnected } = useAccount();
  const { data: balance, refetch, isLoading } = useBalance({
    address,
    chainId: chain?.id,
    query: { enabled: mounted && !!address },
  });

  const [apiData, setApiData] = useState<null | { balanceWei: string; balanceEth: string }>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiLoading, setApiLoading] = useState(false);

  async function fetchServerBalance() {
    if (!address) return;
    setApiLoading(true);
    setApiError(null);
    try {
      const res = await fetch(`http://localhost:4000/api/wallet/${address}/balance`);
      const data = await res.json();
      if (res.ok) {
        setApiData({ balanceWei: data.balanceWei, balanceEth: data.balanceEth });
      } else {
        setApiError(data.error || "Failed");
      }
    } catch (e: any) {
      setApiError(e.message);
    } finally {
      setApiLoading(false);
    }
  }

  // ERC20 token balance state
  const [tokenAddress, setTokenAddress] = useState("");
  const [polling, setPolling] = useState(false);
  const [tokenBalance, setTokenBalance] = useState<string | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const tokenReadEnabled = mounted && !!address && /^0x[a-fA-F0-9]{40}$/.test(tokenAddress);
  const { data: rawTokenBalance, refetch: refetchToken, isLoading: tokenLoading } = useReadContract({
    abi: erc20Abi,
    address: tokenAddress as `0x${string}`,
    functionName: "balanceOf",
    args: [address!],
    query: { enabled: tokenReadEnabled },
  });
  const { data: tokenDecimals } = useReadContract({
    abi: erc20Abi,
    address: tokenAddress as `0x${string}`,
    functionName: "decimals",
    query: { enabled: tokenReadEnabled },
  });
  const { data: tokenSymbol } = useReadContract({
    abi: erc20Abi,
    address: tokenAddress as `0x${string}`,
    functionName: "symbol",
    query: { enabled: tokenReadEnabled },
  });

  useEffect(() => {
    if (rawTokenBalance && typeof rawTokenBalance === "bigint" && typeof tokenDecimals === "number") {
      const divisor = 10 ** tokenDecimals;
      const formatted = Number(rawTokenBalance) / divisor;
      setTokenBalance(formatted.toFixed(4));
      setTokenError(null);
    }
  }, [rawTokenBalance, tokenDecimals]);

  useEffect(() => {
    if (!polling) return;
    const id = setInterval(() => {
      refetch();
      if (tokenReadEnabled) refetchToken();
    }, 10000);
    return () => clearInterval(id);
  }, [polling, refetch, refetchToken, tokenReadEnabled]);

  const formattedEth = balance ? (Number(balance.value) / Math.pow(10, balance.decimals)).toFixed(4) : undefined;
  
  if (!mounted) return <main className="p-6">Loading...</main>;

  return (
    <main className="max-w-xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold">Wallet Balance Debug</h1>
      {!isConnected || !address ? (
        <p className="text-sm text-gray-600">Connect your wallet first.</p>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded border bg-gray-50 space-y-2">
            <div className="text-xs text-gray-500">Address</div>
            <div className="font-mono break-all text-sm">{address}</div>
            <div className="text-xs text-gray-500">Chain</div>
            <div className="text-sm">{chain?.name || "Unknown"} (id {chain?.id})</div>
          </div>

          <div className="p-4 rounded border bg-white space-y-3">
            <h2 className="font-semibold">Server (Elysia / viem)</h2>
            {apiLoading ? (
              <div className="text-sm">Loading...</div>
            ) : apiError ? (
              <div className="text-sm text-red-600">{apiError}</div>
            ) : apiData ? (
              <div className="text-sm">
                {apiData.balanceEth} ETH
                <div className="text-xs text-gray-500">Wei: {apiData.balanceWei}</div>
              </div>
            ) : (
              <div className="text-sm text-gray-500">No data yet</div>
            )}
            <button
              onClick={fetchServerBalance}
              className="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700"
              disabled={!address || apiLoading}
            >
              Fetch Server Balance
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
