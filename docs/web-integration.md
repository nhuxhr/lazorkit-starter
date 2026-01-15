# Web Integration (Next.js)

This guide explains how to integrate Lazorkit Passkeys into a Next.js application.

## 1. Installation

Install the required dependencies:

```sh
bun add @lazorkit/wallet @coral-xyz/anchor @solana/web3.js
```

## 2. Polyfills & Configuration

### Next.js

Next.js handles most module resolution, but you may need to polyfill `Buffer` if you encounter errors. Ensure wallet logic runs on the client (`"use client"`).

In your `layout.tsx` or a dedicated provider file:

```tsx
"use client";

if (typeof window !== "undefined") {
  window.Buffer = window.Buffer || require("buffer").Buffer;
}
```

### Vite

If using Vite, use `vite-plugin-node-polyfills`:

```typescript
// vite.config.ts
import { nodePolyfills } from "vite-plugin-node-polyfills";

export default defineConfig({
  plugins: [
    nodePolyfills(),
    // ...
  ],
});
```

## 3. Setup Provider

Wrap your application in the `LazorkitProvider`.

```tsx
import { LazorkitProvider } from "@lazorkit/wallet";

const CONFIG = {
  RPC_URL: "https://api.devnet.solana.com",
  PORTAL_URL: "https://portal.lazor.sh",
  PAYMASTER: {
    paymasterUrl: "https://kora.devnet.lazorkit.com",
  },
};

export default function App({ children }) {
  return (
    <LazorkitProvider
      rpcUrl={CONFIG.RPC_URL}
      portalUrl={CONFIG.PORTAL_URL}
      paymasterConfig={CONFIG.PAYMASTER}
    >
      {children}
    </LazorkitProvider>
  );
}
```

## 4. Connecting Wallet

![Connect Wallet](../assets/images/screenshots/web/connect-modal.png)

Use the `useWallet` hook to manage authentication.

```tsx
import { useWallet } from "@lazorkit/wallet";
import { Button } from "@/components/ui/button";

export function ConnectButton() {
  const { isConnected, connect, disconnect, smartWalletPubkey } = useWallet();

  if (isConnected && smartWalletPubkey) {
    return (
      <Button onClick={disconnect}>
        {smartWalletPubkey.toBase58().slice(0, 4)}...
        {smartWalletPubkey.toBase58().slice(-4)}
      </Button>
    );
  }

  return <Button onClick={connect}>Connect Wallet</Button>;
}
```

## 5. Sending Transactions (Gasless)

![Gasless Transfer](../assets/images/screenshots/web/gasless-transfer.png)

Lazorkit supports Paymasters for gasless transactions.

```tsx
import { useWallet } from "@lazorkit/wallet";
import { SystemProgram, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";

// ... inside component
const { signAndSendTransaction, smartWalletPubkey } = useWallet();

const handleTransfer = async () => {
  const instructions = [
    SystemProgram.transfer({
      fromPubkey: smartWalletPubkey,
      toPubkey: new PublicKey("RECIPIENT_ADDRESS"),
      lamports: 0.1 * LAMPORTS_PER_SOL,
    }),
  ];

  const signature = await signAndSendTransaction({
    instructions,
    transactionOptions: {
      clusterSimulation: "devnet",
      // feeToken: "USDC_MINT" // Optional: Pay gas in tokens if supported
    },
  });

  console.log("Transaction ID:", signature);
};
```

## 6. Components

The `examples/nestjs` directory includes pre-built components for:

- **ConnectWallet**: Handles login/logout and UI state.
- **GaslessTransfer**: Demonstrates SOL/SPL transfers with paymaster support.
- **TokenSwap**: Demonstrates swapping tokens using Jupiter API.

![Token Swap](../assets/images/screenshots/web/swap.png)
