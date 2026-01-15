# Features Overview

## 1. Gasless Transactions (Paymasters)

Lazorkit allows developers to sponsor gas fees for their users, creating a seamless "Web2-like" experience where users don't need SOL to transact.

### How it works

1. **Instruction Creation**: Create standard Solana instructions (e.g., `SystemProgram.transfer`, `createTransferCheckedInstruction`).
2. **Sign & Send**: Pass instructions to `signAndSendTransaction`.
3. **Paymaster Interception**: The Lazorkit SDK sends the transaction to a Relayer/Paymaster which signs the transaction as the fee payer and submits it to the network.

### Code Example (See `examples/nestjs/src/components/demos/GaslessTransfer.tsx`)

```typescript
const signature = await signAndSendTransaction({
  instructions,
  transactionOptions: {
    clusterSimulation: "devnet",
    // feeToken: USDC_MINT_DEVNET // Optional: Pay fee in SPL token
  },
});
```

## 2. Token Swap (Jupiter Integration)

The starter kit integrates Jupiter Aggregator for best-price swaps.

### Implementation Details

- **API Version**: Uses Jupiter v1 API (`/swap/v1/quote`, `/swap/v1/swap-instructions`).
- **Flow**:
  1. **Quote**: Fetch a quote for the desired pair and amount.
  2. **Instructions**: Fetch raw instructions from Jupiter.
  3. **Deserialization**: Convert raw wire-format instructions into `TransactionInstruction` objects.
  4. **Filtering**: Remove `ComputeBudget` instructions (handled by Lazorkit Paymaster) to avoid conflicts.
  5. **Execution**: Sign and send via `useWallet`.

### Key Considerations

- **Devnet**: Jupiter APIs are primarily Mainnet. For Devnet, specific mock or limited pools might be used, or the API might behave differently. The starter kit example handles instruction deserialization robustly.

## 3. Passkey Authentication

Eliminates seed phrases. Users sign in using:

- **FaceID / TouchID** (Mobile)
- **Windows Hello / TouchID** (Desktop)

This relies on the Turnkey infrastructure utilized by Lazorkit under the hood.
