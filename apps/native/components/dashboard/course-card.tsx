import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { colors } from "@/constants/theme";
import type { Course } from "@/data/dashboard-data";

const courseIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  "compiler-design": "hardware-chip-outline",
  "machine-learning": "analytics-outline",
  "distributed-systems": "git-network-outline",
  "software-engineering": "grid-outline",
};

type Props = {
  course: Course;
  onSelect: (course: Course) => void;
};

export function CourseCard({ course, onSelect }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${course.name}`}
      onPress={() => onSelect(course)}
      className="relative min-h-[168px] w-[154px] justify-between overflow-hidden rounded-[20px] p-4"
      style={({ pressed }) => [
        { backgroundColor: course.color },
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
        <Ionicons
          name={courseIcons[course.id] ?? "book-outline"}
          size={22}
          color={colors.white}
        />
      </View>

      <View>
        <Text
          className="text-[10px] font-semibold text-white"
          style={{ letterSpacing: 1.2, opacity: 0.8 }}
        >
          {course.code}
        </Text>
        <Text className="mt-1 text-[15px] font-semibold text-white" style={{ lineHeight: 19 }}>
          {course.name}
        </Text>
      </View>
    </Pressable>
  );
}
