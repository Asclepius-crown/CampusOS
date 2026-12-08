import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { colors } from "@/constants/theme";

export default function AuthHeader({ title, description, showBack = false, onBack }) {
  return (
    <View style={styles.container}>
      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          onPress={onBack || (() => router.back())}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
        </Pressable>
      ) : (
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Ionicons name="shield-checkmark" size={18} color={colors.white} />
          </View>
          <Text style={styles.brand}>CampusOS</Text>
        </View>
      )}

      <View style={styles.headingBlock}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.soft,
  },
  pressed: {
    opacity: 0.7,
  },
  brandRow: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.green,
  },
  brand: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.ink,
  },
  headingBlock: {
    paddingTop: 34,
  },
  title: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "700",
    letterSpacing: -1,
    color: colors.ink,
  },
  description: {
    marginTop: 8,
    maxWidth: 420,
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
  },
});
