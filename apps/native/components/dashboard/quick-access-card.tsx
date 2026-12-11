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
  textColor?: string;
  chipColor?: string;
  route: Href;
};

type Props = {
  item: QuickAccessItem;
  onSelect: (item: QuickAccessItem) => void;
};

/** Renders a dashboard quick-access shortcut in Sketch's 20px bento card style. */
export function QuickAccessCard({ item, onSelect }: Props) {
  const foreground = item.textColor ?? colors.onPrimary;
  const chipBg = item.chipColor ?? "rgba(255, 255, 255, 0.16)";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.title}`}
      onPress={() => onSelect(item)}
      className="relative min-h-[168px] w-[154px] justify-between overflow-hidden rounded-[20px] p-4"
      style={({ pressed }) => [
        { backgroundColor: item.color },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}
    >
      <View
        className="h-10 w-10 items-center justify-center rounded-[12px]"
        style={{ backgroundColor: chipBg }}
      >
        <Ionicons name={item.icon} size={20} color={foreground} />
      </View>

      <View>
        <Text
          className="text-[11px] font-semibold uppercase"
          style={{ letterSpacing: 0.8, color: foreground, opacity: 0.65 }}
        >
          {item.label}
        </Text>
        <Text
          className="mt-1 text-[16px] font-semibold"
          style={{ lineHeight: 20, color: foreground }}
        >
          {item.title}
        </Text>
      </View>
    </Pressable>
  );
}
