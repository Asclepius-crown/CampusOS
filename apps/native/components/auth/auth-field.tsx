import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";

type AuthFieldProps = {
  label?: string;
  error?: string;
  children: ReactNode;
};

export const authFieldColors = {
  placeholder: "#A4A7AE",
  errorIcon: "#D92D20",
} as const;

export function AuthField({ label, error, children }: AuthFieldProps) {
  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.field, error ? styles.fieldError : null]}>{children}</View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export const authFieldStyles = StyleSheet.create({
  input: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontSize: 16,
    color: colors.ink,
  },
});

const styles = StyleSheet.create({
  container: {
    gap: 7,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.ink,
  },
  field: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
  },
  fieldError: {
    borderColor: "#FCA5A5",
  },
  error: {
    fontSize: 12,
    lineHeight: 16,
    color: authFieldColors.errorIcon,
  },
});
