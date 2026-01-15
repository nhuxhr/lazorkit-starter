"use client";

import { useWallet } from "@lazorkit/wallet";
import {
  AddressLookupTableAccount,
  PublicKey,
  TransactionInstruction,
} from "@solana/web3.js";
import { Decimal } from "decimal.js";
import { ArrowDown, Loader2, Settings } from "lucide-react";
import Image from "next/image";
import { useCallback, useState } from "react";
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
import {
  COMPUTE_BUDGET_PROGRAM_ID,
  JUPITER_API_KEY,
  JUPITER_API_URL,
  SOL_MINT,
  USDC_MINT,
} from "@/constants";
import { useSolanaConnection } from "@/hooks/use-solana";

// Helper function defined outside component to avoid dependency issues
const deserializeInstruction = (instruction: any) => {
  return new TransactionInstruction({
    programId: new PublicKey(instruction.programId),
    keys: instruction.accounts.map((key: any) => ({
      pubkey: new PublicKey(key.pubkey),
      isSigner: key.isSigner,
      isWritable: key.isWritable,
    })),
    data: Buffer.from(instruction.data, "base64"),
  });
};

export function TokenSwap() {
  const { isConnected, smartWalletPubkey, signAndSendTransaction } =
    useWallet();
  const connection = useSolanaConnection();

  const [isLoading, setIsLoading] = useState(false);
  const [isQuoting, setIsQuoting] = useState(false);
  const [solAmount, setSolAmount] = useState("");
  const [usdcAmount, setUsdcAmount] = useState("");
  const [isHovered, setIsHovered] = useState(false);
  const [quoteResponse, setQuoteResponse] = useState<any>(null);
  const [exchangeRate, setExchangeRate] = useState<number | null>(null);

  const handleSolChange = useCallback((val: string) => {
    setSolAmount(val);
    setQuoteResponse(null);
    setUsdcAmount("");
    setExchangeRate(null);
  }, []);

  const handleGetQuote = useCallback(async () => {
    if (!solAmount || Number.isNaN(parseFloat(solAmount))) return;

    setIsQuoting(true);
    setQuoteResponse(null);
    try {
      const inputAmount = Math.floor(parseFloat(solAmount) * 10 ** 9); // Lamports
      const response = await fetch(
        `${JUPITER_API_URL}/swap/v1/quote?inputMint=${SOL_MINT.toBase58()}&outputMint=${USDC_MINT.toBase58()}&amount=${inputAmount}&slippageBps=50`,
        {
          headers: {
            "x-api-key": JUPITER_API_KEY,
          },
        },
      );
      const quote = await response.json();

      if (quote.error) {
        throw new Error(quote.error);
      }

      setQuoteResponse(quote);

      // Update Estimated Output
      const outputUi = new Decimal(quote.outAmount).div(new Decimal(10).pow(6));
      setUsdcAmount(outputUi.toFixed(6));

      // Calculate implicit rate
      if (inputAmount > 0) {
        setExchangeRate(
          parseFloat(outputUi.toString()) / parseFloat(solAmount),
        );
      }
    } catch (e: any) {
      console.error("Quote error:", e);
      toast.error("Failed to fetch quote", {
        description: e.message,
      });
    } finally {
      setIsQuoting(false);
    }
  }, [solAmount]);

  const decodeAddressLookupTable = useCallback(
    async (address: string) => {
      // In a real app we might cache this or fetch aggressively
      const accountInfo = await connection.getAccountInfo(
        new PublicKey(address),
      );
      if (!accountInfo) return null;

      return new AddressLookupTableAccount({
        key: new PublicKey(address),
        state: AddressLookupTableAccount.deserialize(accountInfo.data),
      });
    },
    [connection],
  );

  const handleSwap = useCallback(async () => {
    if (!solAmount || !quoteResponse || !smartWalletPubkey) return;
    setIsLoading(true);
    try {
      // Get Swap Instructions
      const instructionsResponse = await fetch(
        `${JUPITER_API_URL}/swap/v1/swap-instructions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": JUPITER_API_KEY,
          },
          body: JSON.stringify({
            quoteResponse,
            userPublicKey: smartWalletPubkey.toBase58(),
            wrapAndUnwrapSol: true,
            asLegacyTransaction: false, // Ensure we get Versioned Transaction instructions if possible, mostly relevant for ALTs
          }),
        },
      );

      const instructionsResult = await instructionsResponse.json();

      if (instructionsResult.error) {
        throw new Error(instructionsResult.error);
      }

      const {
        setupInstructions,
        swapInstruction,
        cleanupInstruction,
        addressLookupTableAddresses,
      } = instructionsResult;

      // Deserialize Instructions
      const instructions: TransactionInstruction[] = [
        ...setupInstructions.map(deserializeInstruction),
        deserializeInstruction(swapInstruction),
        ...(cleanupInstruction
          ? [deserializeInstruction(cleanupInstruction)]
          : []),
      ];

      // Filter Compute Budget Instructions for Kora Compatibility
      const filteredInstructions = instructions.filter(
        (ix: TransactionInstruction) =>
          !ix.programId.equals(new PublicKey(COMPUTE_BUDGET_PROGRAM_ID)),
      );

      // Fetch Address Lookup Tables
      const addressLookupTableAccounts = [];
      for (const address of addressLookupTableAddresses) {
        const alt = await decodeAddressLookupTable(address);
        if (alt) addressLookupTableAccounts.push(alt);
      }

      const signature = await signAndSendTransaction({
        instructions: filteredInstructions,
        transactionOptions: {
          addressLookupTableAccounts: addressLookupTableAccounts,
          clusterSimulation: "devnet",
        },
      });

      toast.success("Swap Executed!", {
        description: (
          <div className="flex flex-col gap-1">
            <span>Swapped {solAmount} SOL for USDC.</span>
            <a
              href={`https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=https%3A%2F%2Fapi.devnet.solana.com`}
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
      setQuoteResponse(null);
    } catch (err: any) {
      console.error("Swap Error:", err);
      toast.error("Swap Failed", {
        description: err.message || "Unknown error",
      });
    } finally {
      setIsLoading(false);
    }
  }, [
    quoteResponse,
    smartWalletPubkey,
    solAmount,
    signAndSendTransaction,
    decodeAddressLookupTable,
  ]);

  const onMainButtonClick = () => {
    if (!quoteResponse) {
      handleGetQuote();
    } else {
      handleSwap();
    }
  };

  return (
    <Card className="w-full border-zinc-200/50 dark:border-zinc-800/50 shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2">
          Swap (Jupiter)
        </CardTitle>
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
          ) : null}
        </div>
      </CardContent>

      <CardFooter>
        <Button
          className="w-full h-12 text-lg font-semibold"
          onClick={onMainButtonClick}
          disabled={!isConnected || isLoading || isQuoting || !solAmount}
        >
          {isLoading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
          {isQuoting && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}

          {isLoading
            ? "Swapping..."
            : isQuoting
              ? "Fetching Quote..."
              : !quoteResponse
                ? "Get Quote"
                : "Swap SOL for USDC"}
        </Button>
      </CardFooter>
    </Card>
  );
}
