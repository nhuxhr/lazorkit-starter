import { CONFIG } from "@/constants";
import { LazorKitProvider } from "@lazorkit/wallet-mobile-adapter";

export default function AppProvider({
  children,
}: {
  children: React.JSX.Element | React.JSX.Element[];
}) {
  return (
    <LazorKitProvider
      rpcUrl={CONFIG.RPC_URL}
      portalUrl={CONFIG.PORTAL_URL}
      configPaymaster={CONFIG.PAYMASTER}
    >
      {children}
    </LazorKitProvider>
  );
}
