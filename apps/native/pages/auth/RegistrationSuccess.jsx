import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import AuthLayout from "@/components/auth/AuthLayout";
import AuthButton from "@/components/auth/AuthButton";
import { colors } from "@/constants/theme";

export default function RegistrationSuccess() {
  return (
    <AuthLayout>
      <View style={styles.success}>
        <View style={styles.iconWrap}>
          <Ionicons name="checkmark-circle-outline" size={72} color={colors.green} />
        </View>
        <Text style={styles.title}>Account Created Successfully</Text>
        <Text style={styles.description}>Welcome to CampusOS</Text>
        <View style={styles.pending}>
          <Text style={styles.pendingText}>Institutional verification pending</Text>
        </View>
        <AuthButton title="Continue to CampusOS" onPress={() => router.replace("/(tabs)")} />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  success: {
    minHeight: 620,
    justifyContent: "center",
    alignItems: "center",
  },
  iconWrap: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    textAlign: "center",
    color: colors.ink,
  },
  description: {
    marginTop: 6,
    fontSize: 14,
    color: colors.muted,
  },
  pending: {
    marginTop: 22,
    marginBottom: 18,
    borderRadius: 999,
    backgroundColor: "rgba(32, 200, 120, 0.10)",
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pendingText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#168B56",
  },
});