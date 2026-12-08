import { Text, View } from "react-native";

type Props = {
  title: string;
  caption?: string;
};

export function SectionHeading({ title, caption }: Props) {
  return (
    <View className="flex-row items-center justify-between">
      <Text
        className="text-[19px] font-semibold text-[#171717]"
        style={{ letterSpacing: -0.4 }}
        accessibilityRole="header"
      >
        {title}
      </Text>
      {caption ? <Text className="text-[12px] font-medium text-[#858585]">{caption}</Text> : null}
    </View>
  );
}
