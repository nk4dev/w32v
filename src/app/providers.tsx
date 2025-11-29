"use client";

import { WagmiProvider, createConfig, http } from "wagmi";
import { injected } from "wagmi";
import { mainnet, sepolia, polygon, polygonAmoy, localhost, foundry, hardhat } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Basic public transports (no API key). For production, use a provider key.
const config = createConfig({
  chains: [localhost, foundry, hardhat, mainnet, sepolia, polygon, polygonAmoy],
  transports: {
    [localhost.id]: http("http://127.0.0.1:8545"),
    [foundry.id]: http("http://127.0.0.1:8545"),
    [mainnet.id]: http(),
    [sepolia.id]: http(),
    [polygon.id]: http(),
    [polygonAmoy.id]: http(),
  },
  connectors: [injected()],
});

const queryClient = new QueryClient();

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config} reconnectOnMount>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
