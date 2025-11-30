'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { formatEther } from 'viem'
import Link from 'next/link'

type Chain = 'ETHEREUM' | 'POLYGON' | 'BTC'
type MembershipStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED'

interface Subscription {
  id: string
  status: MembershipStatus
  startDate: string
  expiryDate: string
  lastPaymentDate: string
  autoRenew: boolean
  nftMinted: boolean
  nftTokenId: string | null
  nftTxHash: string | null
  tier: {
    id: string
    name: string
    description: string | null
    priceWei: string
    chain: Chain
    benefits: string[]
    nftContract: string | null
    creator: {
      address: string
      username: string | null
      avatar: string | null
    }
  }
}

export default function MyMembershipsPage() {
  const { address, isConnected } = useAccount()
  const [mounted, setMounted] = useState(false)
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (address && mounted) {
      fetchSubscriptions()
    }
  }, [address, mounted])

  const fetchSubscriptions = async () => {
    if (!address) return

    setLoading(true)
    try {
      const res = await fetch(`http://localhost:4000/api/membership/subscriptions/${address}`)
      const data = await res.json()
      if (data.subscriptions) {
        setSubscriptions(data.subscriptions)
      }
    } catch (error) {
      console.error('Failed to fetch subscriptions:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: MembershipStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800'
      case 'EXPIRED':
        return 'bg-red-100 text-red-800'
      case 'CANCELLED':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const isExpiringSoon = (expiryDate: string) => {
    const expiry = new Date(expiryDate)
    const now = new Date()
    const daysUntilExpiry = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return daysUntilExpiry <= 7 && daysUntilExpiry > 0
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getDaysRemaining = (expiryDate: string) => {
    const expiry = new Date(expiryDate)
    const now = new Date()
    const days = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return days
  }

  if (!mounted) return null

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold mb-4">Connect Your Wallet</h1>
          <p className="text-gray-600">Please connect your wallet to view your memberships</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">My Memberships</h1>
          <p className="text-gray-600">Manage your active subscriptions and membership NFTs</p>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">Loading...</p>
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 mb-4">You don't have any memberships yet</p>
            <Link
              href="/"
              className="inline-block bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              Discover Creators
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {subscriptions.map((sub) => {
              const daysRemaining = getDaysRemaining(sub.expiryDate)
              const isActive = sub.status === 'ACTIVE' && daysRemaining > 0

              return (
                <div key={sub.id} className="bg-white rounded-lg shadow-lg p-6">
                  <div className="flex flex-col md:flex-row justify-between gap-4 mb-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3 mb-2">
                        <h2 className="text-xl font-bold">{sub.tier.name}</h2>
                        <span className={`text-xs px-2 py-1 rounded ${getStatusColor(sub.status)}`}>
                          {sub.status}
                        </span>
                        {isExpiringSoon(sub.expiryDate) && (
                          <span className="text-xs px-2 py-1 rounded bg-yellow-100 text-yellow-800">
                            Expiring Soon
                          </span>
                        )}
                      </div>

                      <Link
                        href={`/profile/${sub.tier.creator.address}`}
                        className="text-blue-600 hover:underline text-sm"
                      >
                        by {sub.tier.creator.username || sub.tier.creator.address.slice(0, 8)}
                      </Link>

                      {sub.tier.description && (
                        <p className="text-gray-600 text-sm mt-2">{sub.tier.description}</p>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-600">
                        {formatEther(BigInt(sub.tier.priceWei))} ETH
                      </p>
                      <p className="text-sm text-gray-600">per month</p>
                      <p className="text-xs text-gray-500 mt-1">{sub.tier.chain}</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 mb-4">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600 mb-1">Start Date</p>
                      <p className="font-medium">{formatDate(sub.startDate)}</p>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600 mb-1">Expiry Date</p>
                      <p className="font-medium">{formatDate(sub.expiryDate)}</p>
                      {isActive && (
                        <p className="text-xs text-gray-500 mt-1">
                          {daysRemaining} day{daysRemaining !== 1 ? 's' : ''} remaining
                        </p>
                      )}
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600 mb-1">Last Payment</p>
                      <p className="font-medium">{formatDate(sub.lastPaymentDate)}</p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-sm font-medium mb-2">Benefits:</p>
                    <ul className="grid md:grid-cols-2 gap-2">
                      {sub.tier.benefits.map((benefit, i) => (
                        <li key={i} className="flex items-start text-sm text-gray-600">
                          <span className="text-green-500 mr-2">✓</span>
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {sub.nftMinted && sub.nftTokenId && (
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-purple-600 font-bold">🎫 NFT Membership Badge</span>
                      </div>
                      <p className="text-sm text-gray-600">Token ID: #{sub.nftTokenId}</p>
                      {sub.nftTxHash && (
                        <p className="text-xs text-gray-500 break-all mt-1">
                          Mint Tx: {sub.nftTxHash}
                        </p>
                      )}
                      {sub.tier.nftContract && (
                        <p className="text-xs text-gray-500 break-all mt-1">
                          Contract: {sub.tier.nftContract}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex gap-3">
                    {isActive && (
                      <>
                        <button
                          className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium"
                          onClick={() => alert('Renew functionality coming soon')}
                        >
                          Renew Membership
                        </button>
                        <button
                          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                          onClick={() => alert('Auto-renewal settings coming soon')}
                        >
                          {sub.autoRenew ? '⚡ Auto-Renew ON' : 'Auto-Renew OFF'}
                        </button>
                      </>
                    )}
                    {sub.status === 'EXPIRED' && (
                      <button
                        className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-medium"
                        onClick={() => alert('Reactivate functionality coming soon')}
                      >
                        Reactivate Membership
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
