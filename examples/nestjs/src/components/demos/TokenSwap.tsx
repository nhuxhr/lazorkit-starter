"use client";

import { AnchorProvider, BN } from "@coral-xyz/anchor";
import { useWallet } from "@lazorkit/wallet";
import { Percentage } from "@orca-so/common-sdk";
import {
  buildWhirlpoolClient,
  IGNORE_CACHE,
  ORCA_WHIRLPOOL_PROGRAM_ID,
  PDAUtil,
  PriceMath,
  type SwapQuote,
  swapQuoteByInputToken,
  type Whirlpool,
  type WhirlpoolAccountFetcherInterface,
  WhirlpoolContext,
} from "@orca-so/whirlpools-sdk";
import { PublicKey } from "@solana/web3.js";
import { Decimal } from "decimal.js";
import { ArrowDown, Loader2, Settings } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useSolanaConnection } from "@/hooks/use-solana";

// Devnet Configuration
// Devnet Program ID is usually standard, but Config varies.
const DEVNET_WHIRLPOOLS_CONFIG = new PublicKey(
  "FcrweFY1G9HJAHG5inkGB6pKg1HZ6x9UC2WioAfWrGkR",
);
const SOL_MINT = new PublicKey("So11111111111111111111111111111111111111112");
const DEV_USDC_MINT = new PublicKey(
  "BRjpCHtyQLNCo8gqRUr8jtdAj5AjPYQaoqbvcZiHok1k",
); // Orca Devnet USDC
const TICK_SPACING = 64; // Standard for stable/blue-chip on Devnet

export function TokenSwap() {
  const { isConnected, smartWalletPubkey, signAndSendTransaction } =
    useWallet();
  const connection = useSolanaConnection();

  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const initializationRef = useRef<string>("");

  const [solAmount, setSolAmount] = useState("");
  const [usdcAmount, setUsdcAmount] = useState("");
  const [isHovered, setIsHovered] = useState(false);

  const [whirlpool, setWhirlpool] = useState<Whirlpool | null>(null);
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [exchangeRate, setExchangeRate] = useState<number | null>(null);
  const [fetcher, setFetcher] =
    useState<WhirlpoolAccountFetcherInterface | null>(null);

  const handleSolChange = useCallback(
    async (val: string) => {
      setSolAmount(val);
      setQuote(null);

      if (!val || Number.isNaN(parseFloat(val)) || !fetcher || !whirlpool) {
        setUsdcAmount("");
        return;
      }

      try {
        const inputAmount = new Decimal(val).mul(new Decimal(10).pow(9)); // Lamports

        // Fetch Quote
        const quote = await swapQuoteByInputToken(
          whirlpool,
          SOL_MINT, // Input Token Mint
          new BN(inputAmount.toString()),
          Percentage.fromFraction(1, 100), // 1% Slippage
          ORCA_WHIRLPOOL_PROGRAM_ID,
          fetcher,
        );
        setQuote(quote);

        // Update Estimated Output
        const outputUi = new Decimal(quote.estimatedAmountOut.toString()).div(
          new Decimal(10).pow(6),
        );
        setUsdcAmount(outputUi.toFixed(6));
      } catch (e) {
        console.error("Quote error:", e);
        // Fallback calculation using price if quote failed
        if (exchangeRate) {
          setUsdcAmount((parseFloat(val) * exchangeRate).toFixed(6));
        }
      }
    },
    [fetcher, whirlpool, exchangeRate],
  );

  const handleSwap = useCallback(async () => {
    if (!solAmount || !quote || !whirlpool || !smartWalletPubkey) return;
    setIsLoading(true);
    try {
      // Construct Transaction using Quote
      const tx = await whirlpool.swap(quote);
      const compressIx = tx.compressIx(false);
      const instructions = compressIx.instructions;
      // const signers = compressIx.signers;

      const signature = await signAndSendTransaction({
        instructions,
        transactionOptions: {
          clusterSimulation: "devnet",
        },
      }); // TODO: partial signers support

      toast.success("Swap Executed!", {
        description: (
          <div className="flex flex-col gap-1">
            <span>Swapped {solAmount} SOL for USDC.</span>
            <a
              href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-blue-500 underline"
            >
              View on Explorer
            </a>
          </div>
        ),
      });

      setSolAmount("");
      setUsdcAmount("");
      setQuote(null);
    } catch (err: any) {
      console.error("Swap Error:", err);
      toast.error("Swap Failed", {
        description: err.message || "Unknown error",
      });
    } finally {
      setIsLoading(false);
    }
  }, [whirlpool, quote, smartWalletPubkey, solAmount, signAndSendTransaction]);

  // Initialize Whirlpool Client and Load Pool
  useEffect(() => {
    async function init() {
      if (!smartWalletPubkey) return;

      const currentKey = smartWalletPubkey.toBase58();
      if (initializationRef.current === currentKey) return;
      initializationRef.current = currentKey;

      setIsInitializing(true);
      try {
        // 1. Setup Context & Client
        const providerWallet = {
          publicKey: smartWalletPubkey,
          signTransaction: async (tx: any) => tx,
          signAllTransactions: async (txs: any[]) => txs,
        } as const;

        const provider = new AnchorProvider(connection, providerWallet, {});
        const ctx = WhirlpoolContext.withProvider(
          provider,
          undefined,
          undefined,
          {
            accountResolverOptions: {
              allowPDAOwnerAddress: true,
              createWrappedSolAccountMethod: "keypair",
            },
          },
        );
        const client = buildWhirlpoolClient(ctx);
        setFetcher(ctx.fetcher);

        // 2. Derive Pool Address
        const pda = PDAUtil.getWhirlpool(
          ORCA_WHIRLPOOL_PROGRAM_ID,
          DEVNET_WHIRLPOOLS_CONFIG,
          SOL_MINT,
          DEV_USDC_MINT,
          TICK_SPACING,
        );
        console.log("Pool Address:", pda.publicKey.toBase58());

        // 3. Fetch Pool
        const pool = await client.getPool(pda.publicKey, IGNORE_CACHE);
        setWhirlpool(pool);

        // 4. Calculate Initial Price
        const price = PriceMath.sqrtPriceX64ToPrice(
          pool.getData().sqrtPrice,
          9, // SOL decimals
          6, // USDC decimals
        );
        setExchangeRate(price.toNumber());
      } catch (e) {
        console.error("Failed to init Whirlpool:", e);
        // Fallback or silent error - relying on UI empty states
      } finally {
        setIsInitializing(false);
      }
    }

    init();
  }, [connection, smartWalletPubkey]);

  return (
    <Card className="w-full border-zinc-200/50 dark:border-zinc-800/50 shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>Swap (Orca Whirlpools)</CardTitle>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-2">
        <div className="border bg-card p-3 space-y-2 hover:border-primary/50 transition-colors">
          <div className="flex justify-between text-xs text-muted-foreground">
            <Label>From</Label>
            <span>Balance: -- SOL</span>
          </div>
          <div className="flex items-center gap-2">
            <Input
              className="border-none shadow-none text-2xl font-bold p-0 h-auto focus-visible:ring-0 placeholder:text-muted-foreground/50"
              placeholder="0.0"
              type="number"
              value={solAmount}
              onChange={(e) => handleSolChange(e.target.value)}
            />
            <div className="flex items-center gap-1.5 px-2 py-1 shrink-0">
              <div className="relative h-5 w-5">
                <Image
                  src="https://cryptologos.cc/logos/solana-sol-logo.png"
                  alt="SOL"
                  fill
                  loader={({ src }) => src}
                />
              </div>
              <span className="font-semibold text-sm">SOL</span>
            </div>
          </div>
        </div>

        <div className="relative h-4 flex items-center justify-center -my-2 z-10">
          <button
            type="button"
            className="bg-background p-1.5 border shadow-sm cursor-pointer hover:scale-110 transition-transform"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <ArrowDown
              className={`h-4 w-4 text-primary transition-transform duration-300 ${isHovered ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        <div className="border bg-card p-3 space-y-2 hover:border-primary/50 transition-colors">
          <div className="flex justify-between text-xs text-muted-foreground">
            <Label>To (Estimated)</Label>
            <span>Balance: -- USDC</span>
          </div>
          <div className="flex items-center gap-2">
            <Input
              className="border-none shadow-none text-2xl font-bold p-0 h-auto focus-visible:ring-0 placeholder:text-muted-foreground/50"
              placeholder="0.0"
              readOnly
              value={usdcAmount}
            />
            <div className="flex items-center gap-1.5 px-2 py-1 shrink-0">
              <div className="relative h-5 w-5">
                <Image
                  src="https://cryptologos.cc/logos/usd-coin-usdc-logo.png"
                  alt="SOL"
                  fill
                  loader={({ src }) => src}
                />
              </div>
              <span className="font-semibold text-sm">USDC</span>
            </div>
          </div>
        </div>

        <div className="flex justify-between text-xs text-muted-foreground px-1 h-4">
          {exchangeRate ? (
            <>
              <span>Price</span>
              <span>1 SOL ≈ {exchangeRate.toFixed(2)} USDC</span>
            </>
          ) : (
            isInitializing && <Skeleton className="h-3 w-32 ml-auto" />
          )}
        </div>
      </CardContent>

      <CardFooter>
        <Button
          className="w-full h-12 text-lg font-semibold"
          onClick={handleSwap}
          disabled={!isConnected || isLoading || isInitializing || !quote}
        >
          {isLoading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
          {isInitializing
            ? "Loading Pool..."
            : isLoading
              ? "Swapping..."
              : !quote && solAmount
                ? "Fetching Quote..."
                : solAmount
                  ? `Swap SOL for USDC`
                  : "Enter Amount"}
        </Button>
      </CardFooter>
    </Card>
  );
}
