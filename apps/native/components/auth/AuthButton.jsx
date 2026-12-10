import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radii } from "@/constants/theme";

export default function AuthButton({ title, onPress, loading = false, disabled = false, icon }) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={styles.text}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: radii.xl,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.primary,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.22)",
    boxShadow: "0 2px 6px rgba(0, 0, 0, 0.16)",
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  text: {
    color: colors.onPrimary,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600",
  },
});
