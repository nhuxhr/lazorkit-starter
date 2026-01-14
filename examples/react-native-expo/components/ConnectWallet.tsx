import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { useWallet } from "@lazorkit/wallet-mobile-adapter";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { useSolanaConnection } from "@/hooks/use-solana";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";

export function ConnectWallet() {
  const { connect, disconnect, isConnected, isConnecting, smartWalletPubkey } =
    useWallet();
  const connection = useSolanaConnection();

  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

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

  useEffect(() => {
    if (smartWalletPubkey && isDetailsOpen) {
      fetchBalance();
    }
  }, [smartWalletPubkey, isDetailsOpen, fetchBalance]);

  const handleConnect = async () => {
    try {
      const redirectUrl = Linking.createURL("");
      await connect({
        redirectUrl,
        onSuccess(wallet) {
          console.log("Wallet connected", wallet);
        },
        onFail(error) {
          console.log("Wallet connection failed", error);
        },
      });
      // Toast/Alert handled by adapter or generic UI usually, but we can add one here if needed
    } catch (e: any) {
      Alert.alert("Connection Failed", e.message);
    }
  };

  const handleDisconnect = async () => {
    await disconnect();
    setIsDetailsOpen(false);
  };

  const handleCopy = async () => {
    if (smartWalletPubkey) {
      await Clipboard.setStringAsync(smartWalletPubkey.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isConnected && smartWalletPubkey) {
    return (
      <>
        <TouchableOpacity
          style={styles.connectedButton}
          onPress={() => setIsDetailsOpen(true)}
        >
          <View style={styles.indicator} />
          <Text style={styles.connectedText}>
            {smartWalletPubkey.toString().slice(0, 6)}...
            {smartWalletPubkey.toString().slice(-4)}
          </Text>
        </TouchableOpacity>

        <Modal
          animationType="slide"
          transparent={true}
          visible={isDetailsOpen}
          onRequestClose={() => setIsDetailsOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Wallet Details</Text>
                <Text style={styles.modalSubtitle}>
                  Managed by Lazorkit Passkey
                </Text>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setIsDetailsOpen(false)}
                >
                  <Ionicons name="close" size={24} color="#a1a1aa" />
                </TouchableOpacity>
              </View>

              <View style={styles.detailsContainer}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>STATUS</Text>
                  <View style={styles.statusBadge}>
                    <View style={styles.indicator} />
                    <Text style={styles.statusText}>Connected</Text>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>SOL BALANCE</Text>
                  <View style={styles.balanceContainer}>
                    <View style={[styles.codeBlock, { flex: 1 }]}>
                      <Text style={styles.codeText}>
                        {balance !== null
                          ? `${balance.toFixed(4)} SOL`
                          : "Loading..."}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={fetchBalance}
                      disabled={isRefreshing}
                    >
                      <Ionicons
                        name="refresh"
                        size={16}
                        color="#fafafa"
                        style={isRefreshing ? { opacity: 0.5 } : {}}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>ADDRESS</Text>
                  <View style={styles.balanceContainer}>
                    <View style={[styles.codeBlock, { flex: 1 }]}>
                      <Text style={styles.codeText} numberOfLines={1}>
                        {smartWalletPubkey.toString()}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={handleCopy}
                    >
                      <Ionicons
                        name={copied ? "checkmark" : "copy-outline"}
                        size={16}
                        color="#fafafa"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.disconnectButton}
                onPress={handleDisconnect}
              >
                <Ionicons
                  name="log-out-outline"
                  size={18}
                  color="#fff"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.disconnectText}>Disconnect</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </>
    );
  }

  return (
    <TouchableOpacity
      style={styles.connectButton}
      onPress={handleConnect}
      disabled={isConnecting}
    >
      {isConnecting ? (
        <ActivityIndicator
          color="#fafafa"
          size="small"
          style={{ marginRight: 8 }}
        />
      ) : null}
      <Text style={styles.connectButtonText}>
        {isConnecting ? "Verifying..." : "Connect Wallet"}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  connectButton: {
    backgroundColor: "#09090b",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: "#27272a",
    flexDirection: "row",
    alignItems: "center",
  },
  connectButtonText: {
    color: "#fafafa",
    fontWeight: "600",
    fontSize: 14,
  },
  connectedButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#09090b",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22c55e",
    marginRight: 8,
  },
  connectedText: {
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 14,
    color: "#fafafa",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#09090b",
    borderRadius: 0,
    padding: 24,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  modalHeader: {
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fafafa",
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#a1a1aa",
    marginTop: 4,
  },
  closeButton: {
    position: "absolute",
    right: -8,
    top: -8,
    padding: 8,
  },
  detailsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  detailRow: {
    gap: 8,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: "#a1a1aa",
    letterSpacing: 0.5,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(34, 197, 94, 0.1)",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.2)",
  },
  statusText: {
    color: "#16a34a",
    fontSize: 12,
    fontWeight: "500",
  },
  codeBlock: {
    backgroundColor: "#18181b",
    padding: 8,
    borderRadius: 0,
  },
  codeText: {
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 13,
    color: "#fafafa",
  },
  balanceContainer: {
    flexDirection: "row",
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: "#27272a",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#18181b",
  },
  disconnectButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ef4444",
    padding: 12,
    borderRadius: 0,
  },
  disconnectText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },
});
