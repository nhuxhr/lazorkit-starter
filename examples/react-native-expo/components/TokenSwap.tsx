import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { AnchorProvider, BN } from "@coral-xyz/anchor";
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
import { Decimal } from "decimal.js";
import {
  DEVNET_WHIRLPOOLS_CONFIG,
  SOL_MINT,
  DEV_USDC_MINT,
  TICK_SPACING,
} from "@/constants";
import { useWallet } from "@lazorkit/wallet-mobile-adapter";
import { useSolanaConnection } from "@/hooks/use-solana";
import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";

export function TokenSwap() {
  const connection = useSolanaConnection();
  const { isConnected, smartWalletPubkey, signAndSendTransaction } =
    useWallet();

  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const initializationRef = useRef<string>("");

  const [solAmount, setSolAmount] = useState("");
  const [usdcAmount, setUsdcAmount] = useState("");

  const [whirlpool, setWhirlpool] = useState<Whirlpool | null>(null);
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [exchangeRate, setExchangeRate] = useState<number | null>(null);
  const [fetcher, setFetcher] =
    useState<WhirlpoolAccountFetcherInterface | null>(null);

  const handleSolChange = useCallback(
    async (val: string) => {
      // setSolAmount(val);
      // setQuote(null);
      //
      // if (!val || Number.isNaN(parseFloat(val)) || !fetcher || !whirlpool) {
      //     setUsdcAmount("");
      //     return;
      // }
      //
      // try {
      //     const inputAmount = new Decimal(val).mul(new Decimal(10).pow(9)); // Lamports
      //
      //     const quote = await swapQuoteByInputToken(
      //         whirlpool,
      //         SOL_MINT,
      //         new BN(inputAmount.toString()),
      //         Percentage.fromFraction(1, 100),
      //         ORCA_WHIRLPOOL_PROGRAM_ID,
      //         fetcher,
      //     );
      //     setQuote(quote);
      //
      //     const outputUi = new Decimal(quote.estimatedAmountOut.toString()).div(
      //         new Decimal(10).pow(6),
      //     );
      //     setUsdcAmount(outputUi.toFixed(6));
      // } catch (e) {
      //     console.error("Quote error:", e);
      //     if (exchangeRate) {
      //         setUsdcAmount((parseFloat(val) * exchangeRate).toFixed(6));
      //     }
      // }
    },
    [
      // fetcher,
      // whirlpool,
      // exchangeRate
    ],
  );

  const handleSwap = useCallback(
    async () => {
      // if (
      //     !solAmount ||
      //     !quote ||
      //     !whirlpool ||
      //     !isConnected ||
      //     !smartWalletPubkey
      // )
      //     return;
      // setIsLoading(true);
      // try {
      //     const tx = await whirlpool.swap(quote);
      //     const compressIx = tx.compressIx(false);
      //     const instructions = compressIx.instructions;
      //
      //     const signature = await signAndSendTransaction({
      //         instructions,
      //         transactionOptions: {
      //             clusterSimulation: "devnet",
      //         },
      //     }, {
      //         redirectUrl: Linking.createURL(""),
      //     });
      //
      //     Alert.alert("Success", `Swap Executed! Signature: ${signature}`);
      //
      //     setSolAmount("");
      //     setUsdcAmount("");
      //     setQuote(null);
      // } catch (err: any) {
      //     console.error("Swap Error:", err);
      //     Alert.alert("Error", `Swap Failed: ${err.message || "Unknown error"}`);
      // } finally {
      //     setIsLoading(false);
      // }
    },
    [
      // whirlpool,
      // quote,
      // isConnected,
      // smartWalletPubkey,
      // solAmount,
      // signAndSendTransaction,
    ],
  );

  useEffect(() => {
    async function init() {
      if (!smartWalletPubkey) return;

      const currentKey = smartWalletPubkey.toBase58();
      if (initializationRef.current === currentKey) return;
      initializationRef.current = currentKey;

      setIsInitializing(true);
      try {
        const providerWallet = {
          publicKey: smartWalletPubkey,
          signTransaction: async (tx: any) => tx,
          signAllTransactions: async (txs: any[]) => txs,
        } as const;

        const provider = new AnchorProvider(connection, providerWallet, {});
        // const ctx = WhirlpoolContext.withProvider(
        //     provider,
        //     undefined,
        //     undefined,
        //     {
        //         accountResolverOptions: {
        //             allowPDAOwnerAddress: true,
        //             createWrappedSolAccountMethod: "keypair",
        //         },
        //     },
        // );
        // const client = buildWhirlpoolClient(ctx);
        // setFetcher(ctx.fetcher);
        //
        // const pda = PDAUtil.getWhirlpool(
        //     ORCA_WHIRLPOOL_PROGRAM_ID,
        //     DEVNET_WHIRLPOOLS_CONFIG,
        //     SOL_MINT,
        //     DEV_USDC_MINT,
        //     TICK_SPACING,
        // );
        //
        // const pool = await client.getPool(pda.publicKey, IGNORE_CACHE);
        // setWhirlpool(pool);
        //
        // const price = PriceMath.sqrtPriceX64ToPrice(
        //     pool.getData().sqrtPrice,
        //     9,
        //     6,
        // );
        // setExchangeRate(price.toNumber());
      } catch (e) {
        console.error("Failed to init Whirlpool:", e);
      } finally {
        setIsInitializing(false);
      }
    }

    init();
  }, [connection, smartWalletPubkey]);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Swap (Orca Whirlpools)</Text>
        <TouchableOpacity style={styles.iconButton}>
          <Ionicons name="settings-outline" size={16} color="#a1a1aa" />
        </TouchableOpacity>
      </View>

      <View style={styles.space}>
        {/* From Section */}
        <View style={styles.inputSection}>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>From</Text>
            <Text style={styles.label}>Balance: -- SOL</Text>
          </View>
          <View style={styles.rowInput}>
            <TextInput
              style={styles.largeInput}
              placeholder="0.0"
              keyboardType="numeric"
              value={solAmount}
              onChangeText={handleSolChange}
              placeholderTextColor="#52525b"
            />
            <View style={styles.tokenBadge}>
              <Image
                source={{
                  uri: "https://cryptologos.cc/logos/solana-sol-logo.png",
                }}
                style={styles.tokenIcon}
              />
              <Text style={styles.tokenText}>SOL</Text>
            </View>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.dividerContainer}>
          <View style={styles.dividerIcon}>
            <Ionicons name="arrow-down" size={16} color="#fafafa" />
          </View>
        </View>

        {/* To Section */}
        <View style={styles.inputSection}>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>To (Estimated)</Text>
            <Text style={styles.label}>Balance: -- USDC</Text>
          </View>
          <View style={styles.rowInput}>
            <TextInput
              style={[styles.largeInput, { color: "#a1a1aa" }]}
              placeholder="0.0"
              value={usdcAmount}
              editable={false}
              placeholderTextColor="#52525b"
            />
            <View style={styles.tokenBadge}>
              <Image
                source={{
                  uri: "https://cryptologos.cc/logos/usd-coin-usdc-logo.png",
                }}
                style={styles.tokenIcon}
              />
              <Text style={styles.tokenText}>USDC</Text>
            </View>
          </View>
        </View>

        {/* Price Info */}
        <View style={styles.rowBetween}>
          {exchangeRate ? (
            <>
              <Text style={styles.label}>Price</Text>
              <Text style={styles.label}>
                1 SOL ≈ {exchangeRate.toFixed(2)} USDC
              </Text>
            </>
          ) : isInitializing ? (
            <Text style={styles.label}>Loading...</Text>
          ) : null}
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.button,
          (!isConnected ||
            !smartWalletPubkey ||
            isLoading ||
            isInitializing ||
            !quote) &&
            styles.buttonDisabled,
        ]}
        onPress={handleSwap}
        disabled={
          !isConnected ||
          !smartWalletPubkey ||
          isLoading ||
          isInitializing ||
          !quote
        }
      >
        {isLoading ? (
          <ActivityIndicator color="#09090b" style={{ marginRight: 8 }} />
        ) : null}
        <Text style={styles.buttonText}>
          {isInitializing
            ? "Loading Pool..."
            : isLoading
              ? "Swapping..."
              : !quote && solAmount
                ? "Fetching Quote..."
                : solAmount
                  ? "Swap SOL for USDC"
                  : "Enter Amount"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#09090b",
    borderRadius: 0,
    borderWidth: 1,
    borderColor: "#27272a",
    padding: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fafafa",
  },
  iconButton: {
    padding: 4,
  },
  space: {
    gap: 16,
    marginBottom: 24,
  },
  inputSection: {
    backgroundColor: "#09090b",
    borderWidth: 1,
    borderColor: "#27272a",
    borderRadius: 0,
    padding: 12,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    color: "#a1a1aa",
  },
  rowInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  largeInput: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fafafa",
    flex: 1,
    padding: 0,
  },
  tokenBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#18181b",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 0,
    gap: 4,
  },
  tokenIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  tokenText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fafafa",
  },
  dividerContainer: {
    alignItems: "center",
    marginTop: -24,
    marginBottom: -8,
    zIndex: 10,
  },
  dividerIcon: {
    backgroundColor: "#09090b",
    padding: 6,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  button: {
    backgroundColor: "#fafafa",
    flexDirection: "row",
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 0,
  },
  buttonDisabled: {
    backgroundColor: "#52525b",
    opacity: 0.5,
  },
  buttonText: {
    color: "#09090b",
    fontSize: 16,
    fontWeight: "600",
  },
});
