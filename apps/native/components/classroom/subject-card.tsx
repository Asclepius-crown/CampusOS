import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { colors } from "@/constants/theme";
import { getStackedCardStyle } from "@/utils/stacked-card";

export type SubjectTheme = "indigo" | "green" | "amber" | "rose";

export type ClassroomSubject = {
  id: string;
  semester: number;
  code: string;
  name: string;
  faculty: string;
  credits: number;
  schedule: string;
  room: string;
  theme: SubjectTheme;
};

export const SUBJECT_THEME_STYLES: Record<
  SubjectTheme,
  {
    label: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    iconColor: string;
    iconBg: string;
  }
> = {
  indigo: {
    label: "Systems",
    icon: "console",
    iconColor: "#212123",
    iconBg: "#DCEEFE",
  },
  green: {
    label: "AI / ML",
    icon: "brain",
    iconColor: "#212123",
    iconBg: "#B9E8DE",
  },
  amber: {
    label: "Network",
    icon: "graph-outline",
    iconColor: "#212123",
    iconBg: "#F7E5C6",
  },
  rose: {
    label: "Code",
    icon: "code-tags",
    iconColor: "#212123",
    iconBg: "#FDEBF0",
  },
};

type Props = {
  subject: ClassroomSubject;
  isFirst?: boolean;
  isLast?: boolean;
  onPress: (subject: ClassroomSubject) => void;
  onLongPress?: (subject: ClassroomSubject) => void;
};

export function SubjectCard({
  subject,
  isFirst = true,
  isLast = true,
  onPress,
  onLongPress,
}: Props) {
  const themeStyle = SUBJECT_THEME_STYLES[subject.theme] ?? SUBJECT_THEME_STYLES.indigo;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${subject.name}, ${subject.code}`}
      accessibilityHint={onLongPress ? "Long press for subject actions" : undefined}
      onPress={() => onPress(subject)}
      onLongPress={onLongPress ? () => onLongPress(subject) : undefined}
      style={({ pressed }) => [
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          backgroundColor: colors.surface,
          paddingHorizontal: 14,
          paddingVertical: 14,
          ...getStackedCardStyle(isFirst, isLast),
        },
        pressed && { backgroundColor: colors.canvasSoft },
      ]}
    >
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: 14,
          borderCurve: "continuous",
          backgroundColor: themeStyle.iconBg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <MaterialCommunityIcons name={themeStyle.icon} size={25} color={themeStyle.iconColor} />
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 16,
            fontWeight: "600",
            color: "#212123",
            letterSpacing: -0.2,
          }}
        >
          {subject.name}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            marginTop: 2,
            fontSize: 13,
            fontWeight: "400",
            color: "#5C5C5C",
          }}
        >
          {subject.code}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color="#6B7280" />
    </Pressable>
  );
}
