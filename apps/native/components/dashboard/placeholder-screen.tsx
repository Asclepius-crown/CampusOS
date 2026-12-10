import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  children?: ReactNode;
};

export function PlaceholderScreen({ icon, title, description, children }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: colors.canvas,
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16),
      }}
    >
      <View className="w-full flex-1 self-center px-5" style={{ maxWidth: 520 }}>
        <Text
          className="text-[30px] font-medium"
          style={{ fontFamily: fonts.serif, letterSpacing: -0.8, color: colors.ink }}
          accessibilityRole="header"
        >
          {title}
        </Text>

        {children}

        <View className="flex-1 items-center justify-center pb-16">
          <View
            className="h-16 w-16 items-center justify-center rounded-[20px]"
            style={{ backgroundColor: colors.surface }}
          >
            <Ionicons name={icon} size={28} color={colors.inkMuted} />
          </View>
          <Text
            className="mt-4 max-w-[260px] text-center text-[13px]"
            style={{ color: colors.inkMuted }}
          >
            {description}
          </Text>
        </View>
      </View>
    </View>
  );
}
