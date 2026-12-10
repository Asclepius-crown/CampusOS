import { Ionicons } from "@expo/vector-icons";
import type { Href } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { colors } from "@/constants/theme";

export type QuickAccessItem = {
  id: string;
  label: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  route: Href;
};

type Props = {
  item: QuickAccessItem;
  onSelect: (item: QuickAccessItem) => void;
};

/** Renders a dashboard quick-access shortcut using the same card layout as CourseCard. */
export function QuickAccessCard({ item, onSelect }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.title}`}
      onPress={() => onSelect(item)}
      className="relative h-[172px] w-[150px] justify-between overflow-hidden rounded-[28px] p-4"
      style={({ pressed }) => [
        { backgroundColor: item.color },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}
    >
      <View
        className="absolute h-28 w-28 rounded-full bg-white/10"
        style={{ top: -40, right: -40 }}
      />
      <View
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to top, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.18) 45%, rgba(0, 0, 0, 0.06) 100%)",
        }}
      />

      <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
        <Ionicons name={item.icon} size={22} color={colors.white} />
      </View>

      <View>
        <Text
          className="text-[10px] font-semibold text-white"
          style={{ letterSpacing: 1.2, opacity: 0.8 }}
        >
          {item.label}
        </Text>
        <Text className="mt-1 text-[15px] font-semibold text-white" style={{ lineHeight: 19 }}>
          {item.title}
        </Text>
      </View>
    </Pressable>
  );
}
