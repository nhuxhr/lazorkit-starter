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

// Wrapped SOL (Mainnet & Devnet are same)
export const SOL_MINT = new PublicKey(
  "So11111111111111111111111111111111111111112",
);

// Orca Devnet USDC (Legacy)
export const DEV_USDC_MINT = new PublicKey(
  "BRjpCHtyQLNCo8gqRUr8jtdAj5AjPYQaoqbvcZiHok1k",
);
export const TICK_SPACING = 64;

export const USDC_MINT_DEVNET = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";

// Mainnet Mints (For Jupiter)
export const USDC_MINT = new PublicKey(
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
);

// Jupiter Constants
export const JUPITER_API_URL = "https://api.jup.ag";
export const JUPITER_API_KEY = "31dbdf7a-ae6a-4c30-838b-ebe135efea80";
export const COMPUTE_BUDGET_PROGRAM_ID =
  "ComputeBudget111111111111111111111111111111";
