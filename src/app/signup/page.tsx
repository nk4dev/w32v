"use client";
import { useEffect, useState } from 'react';
import { Connection, WalletOptions } from '../../components/wallet-options'
import { useConnection } from 'wagmi';

export default function ConnectWallet() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const { isConnected } = useConnection();

  if (!mounted) return <main className="p-6">Loading...</main>

  if (isConnected) return <Connection />
  return <WalletOptions />
}
