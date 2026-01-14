import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack } from "expo-router";
import { ConnectWallet } from "@/components/ConnectWallet";
import { GaslessTransfer } from "@/components/GaslessTransfer";
import { TokenSwap } from "@/components/TokenSwap";
import { Ionicons } from "@expo/vector-icons";

type TabType = "transfer" | "swap";

export default function HomeScreen() {
  const [activeTab, setActiveTab] = useState<TabType>("transfer");

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>Lazorkit</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>DEMO</Text>
          </View>
        </View>
        <ConnectWallet />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero Section */}
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Solana x Lazorkit</Text>
          <Text style={styles.heroSubtitle}>
            Seamlessly integrated Passkey technology.
          </Text>
        </View>

        {/* Tab Switcher */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "transfer" && styles.tabActive]}
            onPress={() => setActiveTab("transfer")}
          >
            <Ionicons
              name="wallet-outline"
              size={16}
              color={activeTab === "transfer" ? "#fafafa" : "#a1a1aa"}
              style={{ marginBottom: 2 }}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "transfer" && styles.tabTextActive,
              ]}
            >
              Transfer
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "swap" && styles.tabActive]}
            onPress={() => setActiveTab("swap")}
          >
            <Ionicons
              name="swap-horizontal"
              size={16}
              color={activeTab === "swap" ? "#fafafa" : "#a1a1aa"}
              style={{ marginBottom: 2 }}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "swap" && styles.tabTextActive,
              ]}
            >
              Swap
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={styles.tabContent}>
          {activeTab === "transfer" ? <GaslessTransfer /> : <TokenSwap />}
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Built with <Text style={styles.footerBold}>Solana</Text> •{" "}
          <Text style={styles.footerBold}>Lazorkit</Text> •{" "}
          <Text style={styles.footerBold}>Expo</Text> by{" "}
          <Text style={styles.footerBold}>nhuxhr</Text>
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#09090b",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#27272a",
  },
  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fafafa",
    letterSpacing: -0.5,
  },
  badge: {
    borderWidth: 1,
    borderColor: "#27272a",
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 0,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#71717a",
  },
  content: {
    flexGrow: 1,
    alignItems: "center",
    padding: 24,
  },
  hero: {
    marginBottom: 32,
    alignItems: "center",
  },
  heroTitle: {
    fontSize: 32, // lg:text-5xl approx
    fontWeight: "bold",
    color: "#fafafa",
    marginBottom: 8,
    textAlign: "center",
    letterSpacing: -1,
  },
  heroSubtitle: {
    fontSize: 18,
    color: "#a1a1aa",
    textAlign: "center",
  },
  tabsContainer: {
    flexDirection: "row",
    backgroundColor: "#18181b",
    borderRadius: 0,
    padding: 4,
    marginBottom: 24,
    width: "100%",
    maxWidth: 576, // max-w-xl approx
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 0,
    gap: 8,
  },
  tabActive: {
    backgroundColor: "#27272a",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#a1a1aa",
  },
  tabTextActive: {
    color: "#fafafa",
  },
  tabContent: {
    width: "100%",
    maxWidth: 576, // max-w-xl
  },
  footer: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: "#27272a",
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: "#71717a",
    textAlign: "center",
  },
  footerBold: {
    fontWeight: "600",
    color: "#fafafa",
  },
});
