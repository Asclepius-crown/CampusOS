import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/constants/theme";

type AuthHeaderProps = {
  title: string;
  description: string;
  showBack?: boolean;
  onBack?: () => void;
};

export function AuthHeader({ title, description, showBack = false, onBack }: AuthHeaderProps) {
  return (
    <View style={styles.container}>
      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          onPress={onBack ?? (() => router.back())}
          style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
        </Pressable>
      ) : (
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Ionicons name="diamond-outline" size={17} color={colors.onPrimary} />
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  pressed: {
    opacity: 0.7,
  },
  brandRow: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  brand: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.ink,
  },
  headingBlock: {
    paddingTop: 34,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "500",
    letterSpacing: -0.8,
    color: colors.ink,
  },
  description: {
    marginTop: 10,
    maxWidth: 420,
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkMuted,
  },
});
