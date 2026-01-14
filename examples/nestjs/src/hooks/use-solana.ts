import { Connection } from "@solana/web3.js";
import { useMemo } from "react";

// Default to devnet for this demo
const DEFAULT_ENDPOINT = "https://api.devnet.solana.com";

export function useSolanaConnection(endpoint: string = DEFAULT_ENDPOINT) {
  const connection = useMemo(
    () => new Connection(endpoint, "confirmed"),
    [endpoint],
  );
  return connection;
}


