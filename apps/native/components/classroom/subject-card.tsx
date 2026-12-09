import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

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
    iconColor: "#5B5CE6",
    iconBg: "#EEF0FF",
  },
  green: {
    label: "AI / ML",
    icon: "brain",
    iconColor: "#18B86A",
    iconBg: "#E7F8EE",
  },
  amber: {
    label: "Network",
    icon: "graph-outline",
    iconColor: "#E88B1D",
    iconBg: "#FFF4E5",
  },
  rose: {
    label: "Code",
    icon: "code-tags",
    iconColor: "#E03E6B",
    iconBg: "#FDEBF0",
  },
};

type Props = {
  subject: ClassroomSubject;
  onPress: (subject: ClassroomSubject) => void;
  onLongPress?: (subject: ClassroomSubject) => void;
};

export function SubjectCard({ subject, onPress, onLongPress }: Props) {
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
          backgroundColor: "#FFFFFF",
          borderRadius: 20,
          borderCurve: "continuous",
          borderWidth: 1,
          borderColor: "#EFEFEF",
          paddingHorizontal: 14,
          paddingVertical: 14,
          boxShadow: "0 2px 10px rgba(23, 23, 23, 0.04)",
        },
        pressed && { transform: [{ scale: 0.99 }], backgroundColor: "#FAFAFA" },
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
            color: "#171717",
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
            color: "#858585",
          }}
        >
          {subject.code}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color="#6B7280" />
    </Pressable>
  );
}
