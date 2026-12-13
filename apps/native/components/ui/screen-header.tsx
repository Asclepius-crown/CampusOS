import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, loadedFonts, radii } from "@/constants/theme";

type ScreenHeaderProps = {
  title: string;
  onBack: () => void;
  backLabel?: string;
  topInset?: number;
  rightElement?: ReactNode;
};

/** Shared top header with a uniform back button, serif title, and optional right action. */
export function ScreenHeader({
  title,
  onBack,
  backLabel = "Go back",
  topInset = 0,
  rightElement,
}: ScreenHeaderProps) {
  return (
    <View style={[styles.container, { paddingTop: topInset + 10 }]}>
      <View style={styles.left}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          hitSlop={8}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
        </Pressable>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      </View>
      {rightElement}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  left: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    fontFamily: loadedFonts.heading,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: colors.ink,
  },
});
