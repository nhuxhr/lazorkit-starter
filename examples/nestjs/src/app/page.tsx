"use client";

import { ArrowRightLeft, Wallet } from "lucide-react";
import { ConnectWallet } from "@/components/ConnectWallet";
import { GaslessTransfer } from "@/components/demos/GaslessTransfer";
import { TokenSwap } from "@/components/demos/TokenSwap";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Home() {
  return (
    <div className="min-h-screen w-full flex flex-col font-sans">
      <header className="w-full p-6 flex justify-between items-center border-b">
        <div className="flex items-center gap-2">
          <span className="text-xl tracking-tighter">Lazorkit</span>
          <span className="text-xs text-muted-foreground uppercase tracking-widest border px-1 py-0.5">
            Demo
          </span>
        </div>
        <ConnectWallet />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="max-w-xl w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="text-center space-y-2">
            <h1 className="text-4xl tracking-tight lg:text-5xl">
              Solana x Lazorkit
            </h1>
            <p className="text-muted-foreground text-lg">
              Seamlessly integrated Passkey technology.
            </p>
          </div>

          <Tabs defaultValue="transfer" className="w-full">
            <TabsList className="w-full">
              <TabsTrigger value="transfer">
                <Wallet className="w-4 h-4 mr-2" />
                Transfer
              </TabsTrigger>
              <TabsTrigger value="swap">
                <ArrowRightLeft className="w-4 h-4 mr-2" />
                Swap
              </TabsTrigger>
            </TabsList>

            <div className="relative mt-6">
              <TabsContent
                value="transfer"
                className="m-0 focus-visible:ring-0"
              >
                <GaslessTransfer />
              </TabsContent>
              <TabsContent value="swap" className="m-0 focus-visible:ring-0">
                <TokenSwap />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </main>

      <footer className="p-6 text-center text-sm text-muted-foreground border-t">
        <p className="text-sm text-muted-foreground/60">
          Built with{" "}
          <span className="font-semibold text-foreground/80">Solana</span> •{" "}
          <span className="font-semibold text-foreground/80">Lazorkit</span> •{" "}
          <span className="font-semibold text-foreground/80">Next.js</span> •{" "}
          <span className="font-semibold text-foreground/80">shadcn/ui</span> by{" "}
          <a
            href="https://github.com/nhuxhr"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="font-semibold text-foreground/80">nhuxhr</span>
          </a>
        </p>
      </footer>
    </div>
  );
}
