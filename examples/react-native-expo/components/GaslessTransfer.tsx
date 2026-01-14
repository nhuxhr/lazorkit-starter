import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import {
  PublicKey,
  SystemProgram,
  TransactionInstruction,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { USDC_MINT_DEVNET } from "@/constants";
import { useWallet } from "@lazorkit/wallet-mobile-adapter";
import { useSolanaConnection } from "@/hooks/use-solana";
import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";

type TokenType = "SOL" | "USDC" | "CUSTOM";

export function GaslessTransfer() {
  const connection = useSolanaConnection();
  const { isConnected, smartWalletPubkey, signAndSendTransaction } =
    useWallet();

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
      Alert.alert("Error", "Please connect your wallet");
      return;
    }

    if (!amount || !address) {
      Alert.alert("Error", "Please enter specific amount and address");
      return;
    }

    if (selectedToken === "CUSTOM" && !tokenDetails.isValid) {
      Alert.alert("Error", "Please enter a valid custom token address");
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

      const signature = await signAndSendTransaction(
        {
          instructions,
          transactionOptions: {
            clusterSimulation: "devnet",
          },
        },
        {
          redirectUrl: Linking.createURL(""),
        },
      );

      Alert.alert("Success", `Transfer Successful! Signature: ${signature}`);
      setAmount("");
      fetchAssetBalance(true);
    } catch (error: any) {
      console.error("Failed to transfer", error);
      Alert.alert("Error", `Failed to transfer: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAssetBalance();
  }, [fetchAssetBalance]);

  return (
    <View style={styles.card}>
      <View style={styles.badgeContainer}>
        <View style={styles.badge}>
          <Ionicons
            name="flash"
            size={12}
            color="#fafafa"
            style={{ marginRight: 4 }}
          />
          <Text style={styles.badgeText}>Gasless</Text>
        </View>
      </View>

      <Text style={styles.title}>Pay with Solana</Text>
      <Text style={styles.description}>
        Send payments instantly with zero gas fees.
      </Text>

      <View style={styles.formSpace}>
        {/* Recipient Input */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Recipient Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Solana Address or SNS"
            value={address}
            onChangeText={setAddress}
            placeholderTextColor="#52525b"
          />
        </View>

        {/* Amount & Asset */}
        <View style={styles.inputContainer}>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Amount ({currentTokenSymbol})</Text>
            <View style={styles.rowCenter}>
              <Text style={styles.labelSmall}>Asset: </Text>
              <View style={styles.tokenSelector}>
                {(["SOL", "USDC", "CUSTOM"] as TokenType[]).map((token) => (
                  <TouchableOpacity
                    key={token}
                    style={[
                      styles.tokenTab,
                      selectedToken === token && styles.tokenTabSelected,
                    ]}
                    onPress={() => setSelectedToken(token)}
                  >
                    <Text
                      style={[
                        styles.tokenTabText,
                        selectedToken === token && styles.tokenTabTextSelected,
                      ]}
                    >
                      {token}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.groupedInputContainer}>
            <View style={styles.addonLeft}>
              <Text style={styles.addonText}>$</Text>
            </View>
            <TextInput
              style={styles.groupedInput}
              placeholder="0.00"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              placeholderTextColor="#52525b"
            />
            <View style={styles.addonRight}>
              <Text style={styles.balanceText}>
                {isFetchingBalance
                  ? "..."
                  : assetBalance?.toLocaleString(undefined, {
                      maximumFractionDigits: 4,
                    })}{" "}
                {currentTokenSymbol}
              </Text>
            </View>
          </View>
        </View>

        {/* Custom Token Input */}
        {selectedToken === "CUSTOM" && (
          <View style={styles.inputContainer}>
            <View style={styles.rowBetween}>
              <Text style={styles.label}>Token Address</Text>
              {customTokenAddress ? (
                <Text
                  style={[
                    styles.validationText,
                    tokenDetails.isValid
                      ? styles.textSuccess
                      : styles.textError,
                  ]}
                >
                  {isValidatingToken
                    ? "Validating..."
                    : tokenDetails.isValid
                      ? `${tokenDetails.name} (${tokenDetails.symbol})`
                      : "Invalid Address"}
                </Text>
              ) : null}
            </View>
            <TextInput
              style={[
                styles.input,
                !tokenDetails.isValid && customTokenAddress
                  ? styles.inputError
                  : null,
              ]}
              placeholder="Enter mint address"
              value={customTokenAddress}
              onChangeText={validateTokenAddress}
              placeholderTextColor="#a1a1aa"
              autoCapitalize="none"
            />
          </View>
        )}

        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle" size={20} color="#fafafa" />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Sponsored Transaction</Text>
            <Text style={styles.infoDesc}>
              Network fees are paid by Lazorkit Paymaster.
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.button,
          (!isConnected ||
            isLoading ||
            (selectedToken === "CUSTOM" && !tokenDetails.isValid)) &&
            styles.buttonDisabled,
        ]}
        onPress={handleTransfer}
        disabled={
          !isConnected ||
          isLoading ||
          (selectedToken === "CUSTOM" && !tokenDetails.isValid)
        }
      >
        {isLoading ? (
          <ActivityIndicator color="#09090b" style={{ marginRight: 8 }} />
        ) : (
          <Ionicons
            name="send"
            size={18}
            color="#09090b"
            style={{ marginRight: 8 }}
          />
        )}
        <Text style={styles.buttonText}>
          {isLoading ? "Processing..." : "Pay Now"}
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
  badgeContainer: {
    position: "absolute",
    top: 0,
    right: 0,
    padding: 16,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#18181b",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 0,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#fafafa",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fafafa",
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: "#a1a1aa",
    marginBottom: 24,
  },
  formSpace: {
    gap: 16,
    marginBottom: 24,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#fafafa",
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderColor: "#27272a",
    borderRadius: 0,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#fafafa",
    backgroundColor: "#09090b",
  },
  inputError: {
    borderColor: "#ef4444",
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowCenter: {
    flexDirection: "row",
    alignItems: "center",
  },
  labelSmall: {
    fontSize: 12,
    color: "#a1a1aa",
    marginRight: 4,
  },
  tokenSelector: {
    flexDirection: "row",
    backgroundColor: "#18181b",
    borderRadius: 0,
    padding: 2,
    gap: 2,
  },
  tokenTab: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 0,
  },
  tokenTabSelected: {
    backgroundColor: "#27272a",
  },
  tokenTabText: {
    fontSize: 10,
    fontWeight: "500",
    color: "#a1a1aa",
  },
  tokenTabTextSelected: {
    color: "#fafafa",
  },
  groupedInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#27272a",
    borderRadius: 0,
    height: 40,
  },
  addonLeft: {
    paddingHorizontal: 12,
    borderRightWidth: 1,
    borderRightColor: "#27272a",
    justifyContent: "center",
    height: "100%",
    backgroundColor: "#18181b",
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  addonRight: {
    paddingHorizontal: 12,
    borderLeftWidth: 1,
    borderLeftColor: "#27272a",
    justifyContent: "center",
    height: "100%",
    backgroundColor: "#18181b",
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  addonText: {
    fontSize: 14,
    color: "#a1a1aa",
  },
  balanceText: {
    fontSize: 11,
    fontWeight: "500",
    color: "#a1a1aa",
  },
  groupedInput: {
    flex: 1,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#fafafa",
  },
  validationText: {
    fontSize: 12,
  },
  textSuccess: {
    color: "#22c55e",
  },
  textError: {
    color: "#ef4444",
  },
  infoBanner: {
    flexDirection: "row",
    backgroundColor: "rgba(39, 39, 42, 0.5)",
    padding: 12,
    borderRadius: 0,
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#fafafa",
  },
  infoDesc: {
    fontSize: 12,
    color: "#a1a1aa",
  },
  button: {
    backgroundColor: "#fafafa",
    flexDirection: "row",
    height: 44,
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
    fontSize: 14,
    fontWeight: "500",
  },
});
