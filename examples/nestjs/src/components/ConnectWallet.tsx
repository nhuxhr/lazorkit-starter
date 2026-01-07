"use client";

import { useWallet } from "@lazorkit/wallet";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import {
  Check,
  Copy,
  Fingerprint,
  Loader2,
  LogOut,
  RefreshCcw,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useSolanaConnection } from "@/hooks/use-solana";

export function ConnectWallet() {
  const {
    connect,
    disconnect,
    isConnected,
    isConnecting,
    wallet,
    smartWalletPubkey,
  } = useWallet();
  const connection = useSolanaConnection();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchBalance = useCallback(async () => {
    if (!smartWalletPubkey) return;
    setIsRefreshing(true);
    try {
      const bal = await connection.getBalance(smartWalletPubkey);
      setBalance(bal / LAMPORTS_PER_SOL);
    } catch (error) {
      console.error("Failed to fetch balance", error);
    } finally {
      setIsRefreshing(false);
    }
  }, [smartWalletPubkey, connection]);

  const handleConnect = async () => {
    await connect();
    setIsDialogOpen(false);
    toast.success("Wallet Connected", {
      description: "Authenticated via Passkey",
    });
  };

  const handleCopy = () => {
    if (!smartWalletPubkey) {
      toast.error("Wallet not connected");
      return;
    }
    navigator.clipboard.writeText(smartWalletPubkey.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Address Copied");
  };

  const handleDisconnect = async () => {
    await disconnect();
    setIsDetailsOpen(false);
    toast.info("Wallet Disconnected");
  };

  useEffect(() => {
    if (smartWalletPubkey && isDetailsOpen) {
      fetchBalance();
    }
  }, [smartWalletPubkey, isDetailsOpen, fetchBalance]);

  if (isConnected && smartWalletPubkey && wallet) {
    return (
      <>
        <Button
          variant="outline"
          onClick={() => setIsDetailsOpen(true)}
          className="font-mono"
        >
          <div className="h-2 w-2 bg-green-500 mr-2 animate-pulse" />
          {smartWalletPubkey.toString().slice(0, 6)}...
          {smartWalletPubkey.toString().slice(-4)}
        </Button>

        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Wallet Details</DialogTitle>
              <DialogDescription>Managed by Lazorkit Passkey</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="flex flex-col gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                  Status
                </Label>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20"
                  >
                    <div className="h-1.5 w-1.5 bg-green-500 mr-2" />
                    Connected
                  </Badge>
                  <Badge variant="outline">Devnet</Badge>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                  Account Name
                </Label>
                <code className="flex-1 p-2 bg-muted text-sm font-mono break-all select-all">
                  {wallet.accountName}
                </code>
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                  SOL Balance
                </Label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 p-2 bg-muted text-sm font-mono">
                    {balance !== null
                      ? `${balance.toFixed(4)} SOL`
                      : "Loading..."}
                  </code>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={fetchBalance}
                    disabled={isRefreshing}
                  >
                    <RefreshCcw
                      className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                    />
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                  Address
                </Label>
                <div className="flex items-center gap-2 w-full">
                  <code className="flex-1 p-2 bg-muted text-sm font-mono break-all select-all">
                    {smartWalletPubkey.toString()}
                  </code>
                  <Button size="icon" variant="outline" onClick={handleCopy}>
                    {copied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                  Credential ID
                </Label>
                <code className="flex-1 p-2 bg-muted text-sm font-mono break-all select-all">
                  {wallet.credentialId}
                </code>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="destructive"
                onClick={handleDisconnect}
                className="w-full sm:w-auto"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Disconnect
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <Button
        onClick={() => setIsDialogOpen(true)}
        className="font-semibold shadow-lg shadow-primary/20"
      >
        Connect Wallet
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect with Passkey</DialogTitle>
          <DialogDescription>
            Create a new wallet or login to an existing one using your device's
            biometrics.
          </DialogDescription>
        </DialogHeader>

        <Button
          className="w-full h-12 text-lg transition-all"
          onClick={handleConnect}
          disabled={isConnecting}
        >
          {isConnecting ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          ) : (
            <Fingerprint className="mr-2 h-5 w-5" />
          )}
          {isConnecting ? "Verifying..." : "Continue with Passkey"}
        </Button>

        <p className="text-xs text-center text-muted-foreground mt-4">
          Powered by Lazorkit
        </p>
      </DialogContent>
    </Dialog>
  );
}
