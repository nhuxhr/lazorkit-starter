# Mobile Integration (React Native / Expo)

This guide explains how to integrate Lazorkit Passkeys into a React Native Expo application.

## 1. Installation

Install the mobile adapter and necessary polyfills:

```sh
bun add @lazorkit/wallet-mobile-adapter
bun add react-native-get-random-values react-native-url-polyfill buffer decimal.js
```

## 2. Polyfills Configuration

Solana web3.js requires certain Node.js globals to be polyfilled in React Native. Add this to the **very top** of your entry file (e.g., `app/_layout.tsx` or `index.js`):

```tsx
import "react-native-get-random-values";
import "react-native-url-polyfill/auto";
import { Buffer } from "buffer";

global.Buffer = global.Buffer || Buffer;
```

_Note: If you run into issues with random values in Expo, ensure `expo-crypto` is installed._

## 3. Provider Setup

Wrap your application with the `LazorKitProvider`. Ensure you have `expo-web-browser` installed as it is required for the authentication flow.

```tsx
// app/_layout.tsx or App.tsx
import { LazorKitProvider } from "@lazorkit/wallet-mobile-adapter";
// import { Slot } from 'expo-router'; // or your existing navigation

const CONFIG = {
  RPC_URL: "https://api.devnet.solana.com",
  PORTAL_URL: "https://portal.lazor.sh",
  PAYMASTER: {
    paymasterUrl: "https://kora.devnet.lazorkit.com",
    // apiKey: 'YOUR_API_KEY' // Optional
  },
};

export default function RootLayout() {
  return (
    <LazorKitProvider
      rpcUrl={CONFIG.RPC_URL}
      portalUrl={CONFIG.PORTAL_URL}
      configPaymaster={CONFIG.PAYMASTER}
    >
      <Slot /> {/* or <AppContent /> */}
    </LazorKitProvider>
  );
}
```

## 4. Usage & Authentication

The `useWallet` hook provides connection and transaction capabilities.

![Connect Wallet](../assets/images/screenshots/mobile/connect-modal.jpg)

### Connecting

**Important:** You must provide a `redirectUrl` when connecting. This URL must match your Custom URL Scheme defined in `app.json` (Expo) or `Info.plist`.

```tsx
import { useWallet } from "@lazorkit/wallet-mobile-adapter";
import { Button, Text } from "react-native";
import * as Linking from "expo-linking";

// ... inside component
const { isConnected, connect, smartWalletPubkey } = useWallet();
const redirectUrl = Linking.createURL("home"); // or your specific scheme e.g., 'myapp://home'

if (isConnected && smartWalletPubkey) {
  return <Text>Connected: {smartWalletPubkey.toString()}</Text>;
}

return (
  <Button
    title="Connect with Passkey"
    onPress={() => connect({ redirectUrl })}
  />
);
```

## 5. Passkey Configuration for Expo

Ensure your `app.json` is configured effectively for deep linking.

```json
{
  "expo": {
    "scheme": "your-app-scheme"
    // ...
  }
}
```

## 6. Testing

- **"Buffer is not defined"**: Ensure you imported the polyfills at the very top of your entry file.
- **Crypto errors**: Ensure `react-native-get-random-values` and `expo-crypto` are installed.

## 7. Example Screenshots

|                               Gasless Transfer                                |                         Token Swap                          |
| :---------------------------------------------------------------------------: | :---------------------------------------------------------: |
| ![Gasless Transfer](../assets/images/screenshots/mobile/gasless-transfer.jpg) | ![Token Swap](../assets/images/screenshots/mobile/swap.jpg) |
