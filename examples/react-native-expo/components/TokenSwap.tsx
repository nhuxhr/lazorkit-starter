import React, { useState, useCallback } from "react";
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
import {
  PublicKey,
  TransactionInstruction,
  AddressLookupTableAccount,
} from "@solana/web3.js";
import { Decimal } from "decimal.js";
import {
  SOL_MINT,
  USDC_MINT,
  JUPITER_API_URL,
  COMPUTE_BUDGET_PROGRAM_ID,
  JUPITER_API_KEY,
} from "@/constants";
import { useWallet } from "@lazorkit/wallet-mobile-adapter";
import { useSolanaConnection } from "@/hooks/use-solana";
import { Ionicons } from "@expo/vector-icons";
import { Buffer } from "buffer";
import * as Linking from "expo-linking";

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

      if (inputAmount > 0) {
        setExchangeRate(
          parseFloat(outputUi.toString()) / parseFloat(solAmount),
        );
      }
    } catch (e: any) {
      console.error("Quote error:", e);
      Alert.alert("Error", `Failed to fetch quote: ${e.message}`);
    } finally {
      setIsQuoting(false);
    }
  }, [solAmount]);

  const decodeAddressLookupTable = useCallback(
    async (address: string) => {
      try {
        const accountInfo = await connection.getAccountInfo(
          new PublicKey(address),
        );
        if (!accountInfo) return null;

        return new AddressLookupTableAccount({
          key: new PublicKey(address),
          state: AddressLookupTableAccount.deserialize(
            new Uint8Array(accountInfo.data),
          ),
        });
      } catch (e) {
        console.error("Failed to decode ALT:", e);
        return null;
      }
    },
    [connection],
  );

  const handleSwap = useCallback(async () => {
    if (!solAmount || !quoteResponse || !isConnected || !smartWalletPubkey)
      return;

    setIsLoading(true);
    try {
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
            asLegacyTransaction: false,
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

      // Filter Compute Budget Instructions
      const filteredInstructions = instructions.filter(
        (ix) => !ix.programId.equals(new PublicKey(COMPUTE_BUDGET_PROGRAM_ID)),
      );

      // Fetch Address Lookup Tables
      const addressLookupTableAccounts = [];
      for (const address of addressLookupTableAddresses) {
        const alt = await decodeAddressLookupTable(address);
        if (alt) addressLookupTableAccounts.push(alt);
      }

      const signature = await signAndSendTransaction(
        {
          instructions: filteredInstructions,
          transactionOptions: {
            addressLookupTableAccounts: addressLookupTableAccounts,
            clusterSimulation: "devnet",
          },
        },
        {
          redirectUrl: Linking.createURL(""),
        },
      );

      Alert.alert("Success", `Swap Executed! Signature: ${signature}`);

      setSolAmount("");
      setUsdcAmount("");
      setQuoteResponse(null);
    } catch (err: any) {
      console.error("Swap Error:", err);
      Alert.alert("Error", `Swap Failed: ${err.message || "Unknown error"}`);
    } finally {
      setIsLoading(false);
    }
  }, [
    quoteResponse,
    isConnected,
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
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={styles.title}>Swap (Jupiter)</Text>
        </View>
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
          ) : null}
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.button,
          (!isConnected ||
            !smartWalletPubkey ||
            isLoading ||
            isQuoting ||
            !solAmount) &&
            styles.buttonDisabled,
        ]}
        onPress={onMainButtonClick}
        disabled={
          !isConnected ||
          !smartWalletPubkey ||
          isLoading ||
          isQuoting ||
          !solAmount
        }
      >
        {isLoading || isQuoting ? (
          <ActivityIndicator color="#09090b" style={{ marginRight: 8 }} />
        ) : null}
        <Text style={styles.buttonText}>
          {isLoading
            ? "Swapping..."
            : isQuoting
              ? "Fetching Quote..."
              : !quoteResponse
                ? "Get Quote"
                : "Swap SOL for USDC"}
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
