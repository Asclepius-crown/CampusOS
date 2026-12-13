import { Text, View } from "react-native";

import { colors } from "@/constants/theme";

export function ToastBanner({
  message,
  bottomOffset,
}: {
  message: string | null;
  bottomOffset: number;
}) {
  if (!message) return null;

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        alignSelf: "center",
        bottom: bottomOffset,
        backgroundColor: colors.primary,
        borderRadius: 999,
        paddingHorizontal: 16,
        paddingVertical: 10,
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.16)",
      }}
    >
      <Text
        numberOfLines={1}
        style={{
          color: colors.onPrimary,
          fontSize: 12.5,
          fontWeight: "600",
        }}
      >
        {message}
      </Text>
    </View>
  );
}
