"use client";

import { LazorkitProvider } from "@lazorkit/wallet";
import { CONFIG } from "@/constants";

export default function AppProvider({ children }: React.PropsWithChildren) {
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
