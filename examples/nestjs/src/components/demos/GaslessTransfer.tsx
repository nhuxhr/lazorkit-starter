"use client";

import { useWallet } from "@lazorkit/wallet";
import {
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  type TransactionInstruction,
} from "@solana/web3.js";
import { Info, Loader2, Send, Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { USDC_MINT_DEVNET } from "@/constants";
import { useSolanaConnection } from "@/hooks/use-solana";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

type TokenType = "SOL" | "USDC" | "CUSTOM";

export function GaslessTransfer() {
  const { isConnected, smartWalletPubkey, signAndSendTransaction } =
    useWallet();
  const connection = useSolanaConnection();
  const [isLoading, setIsLoading] = useState(false);
  const [amount, setAmount] = useState("");
  const [address, setAddress] = useState("");
  const [selectedToken, setSelectedToken] = useState<TokenType>("USDC");
  const [customTokenAddress, setCustomTokenAddress] = useState("");
  const [isValidatingToken, setIsValidatingToken] = useState(false);
  const [tokenDetails, setTokenDetails] = useState<{
    isValid: boolean;
    name: string;
    symbol: string;
    decimals: number;
  }>({ isValid: false, name: "Unknown", symbol: "UNKNOWN", decimals: 9 });
  const [assetBalance, setAssetBalance] = useState<number | null>(null);
  const [isFetchingBalance, setIsFetchingBalance] = useState(false);

  // Use refs to track inflight requests and prevent double fetching
  const balanceFetchRef = useRef<string>("");
  const tokenValidationRef = useRef<string>("");
  const lastFetchedBalanceKey = useRef<string>("");

  const fetchAssetBalance = useCallback(
    async (force = false) => {
      if (!smartWalletPubkey) {
        setAssetBalance(null);
        return;
      }

      const currentKey = `${smartWalletPubkey.toBase58()}-${selectedToken}-${selectedToken === "CUSTOM" ? customTokenAddress : ""}-${selectedToken === "CUSTOM" ? tokenDetails.isValid : ""}`;

      // Prevent duplicate fetching unless forced
      if (!force && lastFetchedBalanceKey.current === currentKey) {
        return;
      }

      lastFetchedBalanceKey.current = currentKey;

      const fetchId = `${currentKey}-${Date.now()}`;
      balanceFetchRef.current = fetchId;
      setIsFetchingBalance(true);

      try {
        if (selectedToken === "SOL") {
          const bal = await connection.getBalance(smartWalletPubkey);
          if (balanceFetchRef.current === fetchId) {
            setAssetBalance(bal / LAMPORTS_PER_SOL);
          }
        } else {
          let mintStr = "";
          if (selectedToken === "USDC") {
            mintStr = USDC_MINT_DEVNET;
          } else if (selectedToken === "CUSTOM") {
            // If custom token is invalid, we don't fetch
            if (!tokenDetails.isValid || !customTokenAddress) {
              setAssetBalance(null);
              if (balanceFetchRef.current === fetchId) {
                setIsFetchingBalance(false);
              }
              return;
            }
            mintStr = customTokenAddress;
          }

          if (mintStr) {
            const accounts = await connection.getParsedTokenAccountsByOwner(
              smartWalletPubkey,
              { mint: new PublicKey(mintStr) },
            );

            if (balanceFetchRef.current === fetchId) {
              if (accounts.value.length > 0) {
                setAssetBalance(
                  accounts.value[0].account.data.parsed.info.tokenAmount
                    .uiAmount,
                );
              } else {
                setAssetBalance(0);
              }
            }
          }
        }
      } catch (e) {
        console.error("Failed to fetch balance", e);
        if (balanceFetchRef.current === fetchId) {
          setAssetBalance(null);
        }
      } finally {
        if (balanceFetchRef.current === fetchId) {
          setIsFetchingBalance(false);
        }
      }
    },
    [
      smartWalletPubkey,
      connection,
      selectedToken,
      customTokenAddress,
      tokenDetails.isValid,
    ],
  );

  const validateTokenAddress = async (addr: string) => {
    setCustomTokenAddress(addr);
    const fetchId = addr;
    tokenValidationRef.current = fetchId;

    if (!addr) {
      setTokenDetails({
        isValid: false,
        name: "Unknown",
        symbol: "UNKNOWN",
        decimals: 9,
      });
      return;
    }

    setIsValidatingToken(true);
    try {
      const mintPubkey = new PublicKey(addr);
      const mintInfo = await connection.getParsedAccountInfo(mintPubkey);

      if (
        !mintInfo.value ||
        (mintInfo.value.data as any).parsed?.type !== "mint"
      ) {
        throw new Error("Invalid mint account");
      }

      const decimals = (mintInfo.value.data as any).parsed.info.decimals;

      // 2. Fetch Metadata
      const METADATA_PROGRAM_ID = new PublicKey(
        "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s",
      );
      const [metadataPDA] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("metadata"),
          METADATA_PROGRAM_ID.toBuffer(),
          mintPubkey.toBuffer(),
        ],
        METADATA_PROGRAM_ID,
      );

      const accountInfo = await connection.getAccountInfo(metadataPDA);
      let name = "Unknown";
      let symbol = "UNKNOWN";

      if (accountInfo) {
        // Simple manual decoding of Metaplex Metadata
        // Layout:
        // key: 1 byte
        // update_authority: 32 bytes
        // mint: 32 bytes
        // data:
        //   name: 4 bytes (len) + string
        //   symbol: 4 bytes (len) + string
        // ...

        let offset = 1 + 32 + 32;
        const nameLen = accountInfo.data.readUInt32LE(offset);
        offset += 4;
        name = accountInfo.data
          .subarray(offset, offset + nameLen)
          .toString("utf-8")
          .replace(/\0/g, "");
        offset += nameLen;

        const symbolLen = accountInfo.data.readUInt32LE(offset);
        offset += 4;
        symbol = accountInfo.data
          .subarray(offset, offset + symbolLen)
          .toString("utf-8")
          .replace(/\0/g, "");
      }

      if (tokenValidationRef.current === fetchId) {
        setTokenDetails({ isValid: true, name, symbol, decimals });
      }
    } catch (_e) {
      if (tokenValidationRef.current === fetchId) {
        setTokenDetails({
          isValid: false,
          name: "Unknown",
          symbol: "INVALID",
          decimals: 9,
        });
      }
    } finally {
      if (tokenValidationRef.current === fetchId) {
        setIsValidatingToken(false);
      }
    }
  };

  const currentTokenSymbol = useMemo(() => {
    if (selectedToken === "CUSTOM") {
      return isValidatingToken ? "..." : tokenDetails.symbol;
    }
    return selectedToken;
  }, [selectedToken, tokenDetails, isValidatingToken]);

  const handleTransfer = async () => {
    if (!smartWalletPubkey) {
      toast.error("Please connect your wallet");
      return;
    }

    if (!amount || !address) {
      toast.error("Please enter specific amount and address");
      return;
    }

    if (selectedToken === "CUSTOM" && !tokenDetails.isValid) {
      toast.error("Please enter a valid custom token address");
      return;
    }

    setIsLoading(true);
    try {
      const instructions: TransactionInstruction[] = [];

      if (selectedToken === "SOL") {
        instructions.push(
          SystemProgram.transfer({
            fromPubkey: smartWalletPubkey,
            toPubkey: new PublicKey(address),
            lamports: Math.floor(Number(amount) * LAMPORTS_PER_SOL),
          }),
        );
      } else if (selectedToken === "USDC") {
        instructions.push(
          createTransferCheckedInstruction(
            getAssociatedTokenAddressSync(
              new PublicKey(USDC_MINT_DEVNET),
              smartWalletPubkey,
              true,
            ),
            new PublicKey(USDC_MINT_DEVNET),
            getAssociatedTokenAddressSync(
              new PublicKey(USDC_MINT_DEVNET),
              new PublicKey(address),
              true,
            ),
            smartWalletPubkey,
            Math.floor(Number(amount) * 10 ** 6),
            6,
          ),
        );
      } else if (selectedToken === "CUSTOM") {
        instructions.push(
          createTransferCheckedInstruction(
            getAssociatedTokenAddressSync(
              new PublicKey(customTokenAddress),
              smartWalletPubkey,
              true,
            ),
            new PublicKey(customTokenAddress),
            getAssociatedTokenAddressSync(
              new PublicKey(customTokenAddress),
              new PublicKey(address),
              true,
            ),
            smartWalletPubkey,
            Math.floor(Number(amount) * 10 ** tokenDetails.decimals),
            tokenDetails.decimals,
          ),
        );
      }

      const signature = await signAndSendTransaction({
        instructions,
        transactionOptions: {
          clusterSimulation: "devnet",
          // feeToken: USDC_MINT_DEVNET, // Kora is fully gasless at the time of writing // TODO: impl feeToken when Kora supports it
        },
      });

      toast.success("Transfer Successful!", {
        description: (
          <>
            Sent {amount} {currentTokenSymbol} to {address.slice(0, 4)}...
            {address.slice(-4)}
            <Button
              className="block h-fit p-0"
              variant="link"
              onClick={() => {
                window.open(
                  `https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=https%3A%2F%2Fapi.devnet.solana.com`,
                  "_blank",
                );
              }}
            >
              View on Explorer
            </Button>
          </>
        ),
      });
      setAmount("");
      fetchAssetBalance(true);
    } catch (error) {
      console.error("Failed to transfer", error);
      toast.error("Failed to transfer");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAssetBalance();
  }, [fetchAssetBalance]);

  return (
    <Card className="w-full border-zinc-200/50 dark:border-zinc-800/50 shadow-xl overflow-hidden relative">
      <div className="absolute top-0 right-0 p-4">
        <Badge variant="secondary">
          <Zap className="h-3 w-3 mr-1 fill-current" />
          Gasless
        </Badge>
      </div>

      <CardHeader>
        <CardTitle>Pay with Solana</CardTitle>
        <CardDescription>
          Send payments instantly with zero gas fees.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="recipient">Recipient Address</Label>
          <Input
            id="recipient"
            placeholder="Solana Address or SNS"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="amount">Amount ({currentTokenSymbol})</Label>
            <div className="flex items-center gap-2">
              <Label
                htmlFor="token-select"
                className="text-xs text-muted-foreground flex items-center gap-2"
              >
                Asset:
              </Label>
              <Select
                value={selectedToken}
                onValueChange={(value) => setSelectedToken(value as TokenType)}
              >
                <SelectTrigger className="md:w-45">
                  <SelectValue placeholder="Select asset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Asset</SelectLabel>
                    <SelectItem value="SOL">SOL</SelectItem>
                    <SelectItem value="USDC">USDC</SelectItem>
                    <SelectItem value="CUSTOM">CUSTOM</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <InputGroup>
            <InputGroupAddon>
              <span className="text-muted-foreground">$</span>
            </InputGroupAddon>
            <InputGroupInput
              id="amount"
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <InputGroupAddon align="inline-end">
              <span className="text-xs font-medium text-muted-foreground">
                {isFetchingBalance
                  ? "..."
                  : assetBalance?.toLocaleString(undefined, {
                      maximumFractionDigits: 4,
                    })}{" "}
                {currentTokenSymbol}
              </span>
            </InputGroupAddon>
          </InputGroup>
        </div>

        {selectedToken === "CUSTOM" && (
          <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="flex justify-between">
              <Label htmlFor="custom-token">Token Address</Label>
              {customTokenAddress && (
                <span
                  className={`text-xs ${tokenDetails.isValid ? "text-green-500" : "text-red-500"}`}
                >
                  {isValidatingToken
                    ? "Validating..."
                    : tokenDetails.isValid
                      ? `${tokenDetails.name} (${tokenDetails.symbol})`
                      : "Invalid Address"}
                </span>
              )}
            </div>
            <Input
              id="custom-token"
              placeholder="Enter token mint address"
              value={customTokenAddress}
              onChange={(e) => {
                validateTokenAddress(e.target.value);
              }}
              className={
                !tokenDetails.isValid && customTokenAddress
                  ? "border-red-500 focus-visible:ring-red-500"
                  : ""
              }
            />
          </div>
        )}

        <div className="bg-secondary/50 p-3 flex items-start gap-3">
          <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-sm font-medium">Sponsored Transaction</p>
            <p className="text-xs text-muted-foreground">
              Network fees are paid by Lazorkit Paymaster. You save ~0.000005
              SOL.
            </p>
          </div>
        </div>
      </CardContent>

      <CardFooter>
        <Button
          className="w-full h-11 text-base shadow-lg shadow-primary/20"
          onClick={handleTransfer}
          disabled={
            !isConnected ||
            isLoading ||
            (selectedToken === "CUSTOM" && !tokenDetails.isValid)
          }
        >
          {isLoading ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          ) : (
            <Send className="mr-2 h-5 w-5" />
          )}
          {isLoading ? "Processing..." : "Pay Now"}
        </Button>
      </CardFooter>
    </Card>
  );
}
