"use client";
import { useEffect, useState } from "react";
import { useAccount, useBalance } from "wagmi";
import { formatUnits } from "ethers";

export default function NavWalletInfo() {
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const { address, isConnected, chain } = useAccount();
    const { data: balance } = useBalance({
        address,
        chainId: chain?.id,
        query: { enabled: mounted && !!address },
    });

    // Avoid hydration mismatch: render nothing until mounted.
    if (!mounted || !isConnected || !address || !balance) {
        return null;
    }
    const displayBalance = `${parseFloat(formatUnits(balance.value, balance.decimals)).toFixed(4)} ${balance.symbol}`;

    return (
        <span
            suppressHydrationWarning
            className="text-xs md:text-sm text-gray-200 bg-gray-800 px-2 py-1 rounded"
        >
            {displayBalance}
        </span>
    );
}
