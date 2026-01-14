import { PublicKey } from "@solana/web3.js";

// LazorKit Configuration
export const CONFIG = {
  RPC_URL: "https://api.devnet.solana.com",
  PORTAL_URL: "https://portal.lazor.sh",
  PAYMASTER: {
    paymasterUrl: "https://kora.devnet.lazorkit.com",
  },
} as const;

// Devnet Configuration
export const DEVNET_WHIRLPOOLS_CONFIG = new PublicKey(
  "FcrweFY1G9HJAHG5inkGB6pKg1HZ6x9UC2WioAfWrGkR",
);
export const SOL_MINT = new PublicKey(
  "So11111111111111111111111111111111111111112",
);
export const DEV_USDC_MINT = new PublicKey(
  "BRjpCHtyQLNCo8gqRUr8jtdAj5AjPYQaoqbvcZiHok1k",
); // Orca Devnet USDC
export const TICK_SPACING = 64; // Standard for stable/blue-chip on Devnet

export const USDC_MINT_DEVNET = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
