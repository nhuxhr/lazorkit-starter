# Lazorkit Passkey Integration

This repository demonstrates how to integrate **Lazorkit Passkey Technology** into your Solana applications to dramatically improve UX ("10x Solana UX").

The integration allows for:

- **Passkey Authentication**: Secure, non-custodial login using FaceID/TouchID.
- **Gasless Transactions**: Sponsored transactions via Paymaster.
- **Embedded Wallets**: Seamless wallet experience hidden behind simple UI.

## Documentation Structure

- **[Web Integration (Next.js)](./web-integration.md)**: Guide for integrating Lazorkit into Next.js applications.
- **[Mobile Integration (React Native)](./mobile-integration.md)**: Guide for integrating Lazorkit into React Native (Expo) applications.
- **[Features Overview](./features.md)**: Detailed explanation of implemented features like Gasless Transfer and Token Swap.

## Examples

This repository contains fully working examples in the `examples/` directory:

- `examples/nestjs`: A Next.js web application demonstrating the integration.
- `examples/react-native-expo`: A React Native Expo mobile application demonstrating the integration.

## Prerequisites

- Node.js > 18
- NPM / Yarn / Bun
- Solana Devnet (for testing)

## Getting Started

Clone the repository and explore the examples.

```sh
git clone https://github.com/nhuxhr/lazorkit-starter.git
cd lazorkit-starter
```
