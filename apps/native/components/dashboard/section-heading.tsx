import { Text, View } from "react-native";

import { colors, fonts } from "@/constants/theme";

type Props = {
  title: string;
  caption?: string;
};

export function SectionHeading({ title, caption }: Props) {
  return (
    <View className="flex-row items-baseline justify-between">
      <Text
        className="text-[22px] font-medium"
        style={{
          fontFamily: fonts.serif,
          letterSpacing: -0.5,
          color: colors.ink,
        }}
        accessibilityRole="header"
      >
        {title}
      </Text>
      {caption ? (
        <Text className="text-[12px] font-medium" style={{ color: colors.inkMuted }}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}
