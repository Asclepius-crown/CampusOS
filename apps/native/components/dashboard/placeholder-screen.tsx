import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  children?: ReactNode;
};

export function PlaceholderScreen({ icon, title, description, children }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top + 24 }}>
      <View className="w-full flex-1 self-center px-5" style={{ maxWidth: 480 }}>
        <Text
          className="text-[28px] font-semibold text-[#171717]"
          style={{ letterSpacing: -1 }}
          accessibilityRole="header"
        >
          {title}
        </Text>

        {children}

        <View className="flex-1 items-center justify-center pb-16">
          <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#F6F7F9]">
            <Ionicons name={icon} size={28} color={colors.muted} />
          </View>
          <Text className="mt-4 max-w-[260px] text-center text-[13px] text-[#858585]">
            {description}
          </Text>
        </View>
      </View>
    </View>
  );
}
