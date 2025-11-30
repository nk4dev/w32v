'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { formatEther, parseEther } from 'viem'
import { useSendTransaction, useWaitForTransactionReceipt } from 'wagmi'

type Chain = 'ETHEREUM' | 'POLYGON' | 'BTC'

interface Tier {
  id: string
  name: string
  description: string | null
  priceWei: string
  chain: Chain
  benefits: string[]
  subscriberCount: number
  isActive: boolean
  creator: {
    address: string
    username: string | null
    avatar: string | null
  }
}

interface SubscribeModalProps {
  tier: Tier | null
  onClose: () => void
  onSuccess: () => void
  userAddress: string
}

function SubscribeModal({ tier, onClose, onSuccess, userAddress }: SubscribeModalProps) {
  const [processing, setProcessing] = useState(false)
  const { sendTransaction, data: hash } = useSendTransaction()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  useEffect(() => {
    if (isSuccess && hash) {
      recordSubscription()
    }
  }, [isSuccess, hash])

  const recordSubscription = async () => {
    if (!tier || !hash) return

    try {
      const res = await fetch(`http://localhost:4000/api/membership/subscribe?address=${userAddress}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId: tier.id,
          txHash: hash,
          amount: tier.priceWei,
          durationMonths: 1,
        })
      })

      const data = await res.json()
      if (data.success) {
        alert('Subscription successful! Your membership is now active.')
        onSuccess()
        onClose()
      } else {
        alert(`Error recording subscription: ${data.error}`)
      }
    } catch (error) {
      console.error('Failed to record subscription:', error)
      alert('Failed to record subscription')
    } finally {
      setProcessing(false)
    }
  }

  const handleSubscribe = async () => {
    if (!tier) return

    setProcessing(true)
    try {
      sendTransaction({
        to: tier.creator.address as `0x${string}`,
        value: BigInt(tier.priceWei),
      })
    } catch (error) {
      console.error('Transaction failed:', error)
      alert('Transaction failed')
      setProcessing(false)
    }
  }

  if (!tier) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-2xl font-bold">Subscribe to {tier.name}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">
            ×
          </button>
        </div>

        {tier.description && (
          <p className="text-gray-600 mb-4">{tier.description}</p>
        )}

        <div className="bg-blue-50 rounded-lg p-4 mb-4">
          <p className="text-sm text-gray-600 mb-1">Monthly Price</p>
          <p className="text-2xl font-bold text-blue-600">
            {formatEther(BigInt(tier.priceWei))} ETH
          </p>
          <p className="text-sm text-gray-600 mt-1">on {tier.chain}</p>
        </div>

        <div className="mb-6">
          <p className="font-medium mb-2">You'll get:</p>
          <ul className="space-y-2">
            {tier.benefits.map((benefit, i) => (
              <li key={i} className="flex items-start text-sm">
                <span className="text-green-500 mr-2">✓</span>
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          onClick={handleSubscribe}
          disabled={processing || isConfirming}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {isConfirming ? 'Confirming...' : processing ? 'Processing...' : 'Subscribe Now'}
        </button>

        {hash && (
          <p className="text-xs text-gray-500 mt-2 text-center break-all">
            Transaction: {hash}
          </p>
        )}
      </div>
    </div>
  )
}

export default function ProfilePage({ params }: { params: { address: string } }) {
  const { address: userAddress } = useAccount()
  const [mounted, setMounted] = useState(false)
  const [tiers, setTiers] = useState<Tier[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTier, setSelectedTier] = useState<Tier | null>(null)
  const [isMember, setIsMember] = useState(false)

  const profileAddress = params.address

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (mounted) {
      fetchTiers()
      if (userAddress) {
        checkMembership()
      }
    }
  }, [mounted, userAddress, profileAddress])

  const fetchTiers = async () => {
    setLoading(true)
    try {
      const res = await fetch(`http://localhost:4000/api/membership/tiers/${profileAddress}`)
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

  const checkMembership = async () => {
    if (!userAddress) return

    try {
      const res = await fetch(`http://localhost:4000/api/membership/check/${userAddress}/${profileAddress}`)
      const data = await res.json()
      setIsMember(data.isActive)
    } catch (error) {
      console.error('Failed to check membership:', error)
    }
  }

  const handleSubscribeSuccess = () => {
    fetchTiers()
    checkMembership()
  }

  if (!mounted) return null

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h1 className="text-3xl font-bold mb-2">Creator Profile</h1>
          <p className="text-gray-600 text-sm break-all">{profileAddress}</p>
          {isMember && (
            <div className="mt-4 inline-block bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-medium">
              ✓ You are a member
            </div>
          )}
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-4">Membership Tiers</h2>
          
          {loading ? (
            <p className="text-gray-500">Loading...</p>
          ) : tiers.length === 0 ? (
            <div className="bg-white rounded-lg shadow p-6 text-center">
              <p className="text-gray-500">This creator hasn't created any membership tiers yet</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {tiers.map((tier) => (
                <div key={tier.id} className="bg-white rounded-lg shadow-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-bold">{tier.name}</h3>
                    <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      {tier.subscriberCount} members
                    </span>
                  </div>

                  {tier.description && (
                    <p className="text-gray-600 text-sm mb-4">{tier.description}</p>
                  )}

                  <div className="mb-4">
                    <p className="text-3xl font-bold text-blue-600">
                      {formatEther(BigInt(tier.priceWei))} ETH
                    </p>
                    <p className="text-sm text-gray-600">per month on {tier.chain}</p>
                  </div>

                  <div className="mb-6">
                    <p className="font-medium mb-2 text-sm">Benefits:</p>
                    <ul className="space-y-2">
                      {tier.benefits.map((benefit, i) => (
                        <li key={i} className="flex items-start text-sm">
                          <span className="text-green-500 mr-2">✓</span>
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => setSelectedTier(tier)}
                    disabled={!userAddress || userAddress === profileAddress}
                    className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {!userAddress ? 'Connect Wallet' : userAddress === profileAddress ? 'Your Tier' : 'Subscribe'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {userAddress && (
        <SubscribeModal
          tier={selectedTier}
          onClose={() => setSelectedTier(null)}
          onSuccess={handleSubscribeSuccess}
          userAddress={userAddress}
        />
      )}
    </div>
  )
}
