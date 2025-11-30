import { Connector, useConnect, useConnectors, useConnection, useDisconnect, useEnsAvatar, useEnsName } from 'wagmi'
import { useEffect, useState } from 'react'

export function WalletOptions() {
    const [mounted, setMounted] = useState(false)
    useEffect(() => setMounted(true), [])
    const { connect } = useConnect()
    const connectors = useConnectors()

    if (!mounted) return <div>Loading...</div>

    return (
        <div className='flex flex-col w-60 gap-3'>
            Connect with ...
            {connectors.map((connector: Connector) => (
                <button 
                className='bg-white border-black border-2 rounded'
                key={connector.id} 
                onClick={() => connect({ connector })}>
                    {connector.name}
                </button>
            ))}
        </div>
    )
}
export function Connection() {
    const { address } = useConnection()
    const { disconnect } = useDisconnect()
    const { data: ensName } = useEnsName({ address })
    const { data: ensAvatar } = useEnsAvatar({ name: ensName! })

    return (
        <div>
            {ensAvatar && <img alt="ENS Avatar" src={ensAvatar} />}
            {address && <div>{ensName ? `${ensName} (${address})` : address}</div>}
            <button onClick={() => disconnect()}>Disconnect</button>
        </div>
    )
}