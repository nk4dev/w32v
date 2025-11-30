'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { parseEther, formatEther } from 'viem'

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
}

export default function CreatorMembershipPage() {
  const { address, isConnected } = useAccount()
  const [mounted, setMounted] = useState(false)
  const [tiers, setTiers] = useState<Tier[]>([])
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  
  // Form state
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [priceEth, setPriceEth] = useState('')
  const [chain, setChain] = useState<Chain>('ETHEREUM')
  const [benefits, setBenefits] = useState<string[]>([''])

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (address && mounted) {
      fetchTiers()
    }
  }, [address, mounted])

  const fetchTiers = async () => {
    if (!address) return
    
    setLoading(true)
    try {
      const res = await fetch(`http://localhost:4000/api/membership/tiers/${address}`)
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

  const handleAddBenefit = () => {
    setBenefits([...benefits, ''])
  }

  const handleRemoveBenefit = (index: number) => {
    setBenefits(benefits.filter((_, i) => i !== index))
  }

  const handleBenefitChange = (index: number, value: string) => {
    const newBenefits = [...benefits]
    newBenefits[index] = value
    setBenefits(newBenefits)
  }

  const handleCreateTier = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!address || !name || !priceEth) {
      alert('Please fill in all required fields')
      return
    }

    const validBenefits = benefits.filter(b => b.trim())
    if (validBenefits.length === 0) {
      alert('Please add at least one benefit')
      return
    }

    setCreating(true)
    try {
      const priceWei = parseEther(priceEth).toString()
      
      const res = await fetch(`http://localhost:4000/api/membership/tier?address=${address}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          priceWei,
          chain,
          benefits: validBenefits,
        })
      })

      const data = await res.json()
      
      if (data.success) {
        alert('Membership tier created successfully!')
        setName('')
        setDescription('')
        setPriceEth('')
        setBenefits([''])
        fetchTiers()
      } else {
        alert(`Error: ${data.error}`)
      }
    } catch (error) {
      console.error('Failed to create tier:', error)
      alert('Failed to create tier')
    } finally {
      setCreating(false)
    }
  }

  if (!mounted) return null

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold mb-4">Connect Your Wallet</h1>
          <p className="text-gray-600">Please connect your wallet to manage membership tiers</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Membership Tier Management</h1>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Create Tier Form */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-6">Create New Tier</h2>
            
            <form onSubmit={handleCreateTier} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Tier Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Gold Membership"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="Describe what members get..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Monthly Price (ETH) *</label>
                <input
                  type="number"
                  step="0.001"
                  value={priceEth}
                  onChange={(e) => setPriceEth(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  placeholder="0.01"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Payment Chain *</label>
                <select
                  value={chain}
                  onChange={(e) => setChain(e.target.value as Chain)}
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ETHEREUM">Ethereum</option>
                  <option value="POLYGON">Polygon</option>
                  <option value="BTC">Bitcoin</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Benefits *</label>
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={benefit}
                      onChange={(e) => handleBenefitChange(index, e.target.value)}
                      className="flex-1 border rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Exclusive content access"
                    />
                    {benefits.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveBenefit(index)}
                        className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleAddBenefit}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  + Add Benefit
                </button>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Create Tier'}
              </button>
            </form>
          </div>

          {/* Existing Tiers List */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-6">Your Membership Tiers</h2>
            
            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : tiers.length === 0 ? (
              <p className="text-gray-500">No tiers created yet</p>
            ) : (
              <div className="space-y-4">
                {tiers.map((tier) => (
                  <div key={tier.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-lg">{tier.name}</h3>
                      <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {tier.subscriberCount} members
                      </span>
                    </div>
                    
                    {tier.description && (
                      <p className="text-gray-600 text-sm mb-3">{tier.description}</p>
                    )}
                    
                    <div className="flex items-center gap-4 mb-3">
                      <span className="font-bold text-blue-600">
                        {formatEther(BigInt(tier.priceWei))} ETH/month
                      </span>
                      <span className="text-sm bg-gray-100 px-2 py-1 rounded">
                        {tier.chain}
                      </span>
                    </div>
                    
                    <div className="space-y-1">
                      <p className="text-sm font-medium">Benefits:</p>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {tier.benefits.map((benefit, i) => (
                          <li key={i} className="flex items-start">
                            <span className="mr-2">✓</span>
                            <span>{benefit}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
