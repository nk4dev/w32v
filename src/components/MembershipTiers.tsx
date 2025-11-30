'use client'

import { useState, useEffect } from 'react'
import { useAccount, useSendTransaction, useWaitForTransactionReceipt } from 'wagmi'
import { parseEther, formatEther } from 'viem'

type Tier = {
    id: string
    name: string
    description: string | null
    priceWei: string
    chain: 'ETHEREUM' | 'POLYGON' | 'BTC'
    benefits: string[]
    subscriberCount: number
}

export default function MembershipTiers({ creatorAddress }: { creatorAddress: string }) {
    const { address, isConnected } = useAccount()
    const [tiers, setTiers] = useState<Tier[]>([])
    const [loading, setLoading] = useState(true)
    const [processingId, setProcessingId] = useState<string | null>(null)

    const { sendTransactionAsync } = useSendTransaction()

    useEffect(() => {
        fetchTiers()
    }, [creatorAddress])

    const fetchTiers = async () => {
        try {
            const res = await fetch(`http://localhost:4000/api/membership/tiers/${creatorAddress}`)
            const data = await res.json()
            if (data.tiers) {
                setTiers(data.tiers)
            }
        } catch (error) {
            console.error('Failed to fetch tiers:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleSubscribe = async (tier: Tier) => {
        if (!isConnected || !address) {
            alert('Please connect your wallet first')
            return
        }

        setProcessingId(tier.id)
        try {
            // 1. Send Transaction
            const hash = await sendTransactionAsync({
                to: creatorAddress as `0x${string}`,
                value: BigInt(tier.priceWei),
            })

            console.log('Transaction sent:', hash)

            // 2. Wait for confirmation (Optimistic UI for now, or wait)
            // For better UX, we might want to wait for receipt, but for speed we'll proceed to backend

            // 3. Call Backend
            const res = await fetch(`http://localhost:4000/api/membership/subscribe?address=${address}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tierId: tier.id,
                    txHash: hash,
                    amount: tier.priceWei,
                    durationMonths: 1
                })
            })

            const data = await res.json()
            if (data.success) {
                alert(`Successfully subscribed to ${tier.name}!`)
                fetchTiers() // Refresh to update counts if needed
            } else {
                alert(`Subscription recorded failed: ${data.error}`)
            }

        } catch (error: any) {
            console.error('Subscription failed:', error)
            alert(`Subscription failed: ${error.message}`)
        } finally {
            setProcessingId(null)
        }
    }

    if (loading) return <div className="py-8 text-center text-gray-500">Loading memberships...</div>
    if (tiers.length === 0) return null

    return (
        <div className="mb-12">
            <h2 className="text-2xl font-bold mb-6">Membership Tiers</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {tiers.map((tier) => (
                    <div key={tier.id} className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col shadow-sm hover:shadow-md transition-shadow">
                        <div className="mb-4">
                            <h3 className="text-xl font-bold text-gray-900">{tier.name}</h3>
                            <div className="mt-2 flex items-baseline text-gray-900">
                                <span className="text-3xl font-bold tracking-tight">
                                    {formatEther(BigInt(tier.priceWei))}
                                </span>
                                <span className="ml-1 text-sm font-semibold text-gray-500">ETH/month</span>
                            </div>
                            <p className="mt-4 text-sm text-gray-500">{tier.description}</p>
                        </div>

                        <ul className="mb-6 space-y-4 flex-1">
                            {tier.benefits.map((benefit, index) => (
                                <li key={index} className="flex items-start">
                                    <div className="flex-shrink-0">
                                        <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                    <p className="ml-3 text-sm text-gray-700">{benefit}</p>
                                </li>
                            ))}
                        </ul>

                        <button
                            onClick={() => handleSubscribe(tier)}
                            disabled={!!processingId}
                            className={`w-full rounded-lg px-4 py-2.5 text-center text-sm font-semibold text-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${processingId === tier.id
                                    ? 'bg-blue-400 cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-700'
                                }`}
                        >
                            {processingId === tier.id ? 'Processing...' : 'Join'}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    )
}
