import { Text, View } from "react-native";

import { colors } from "@/constants/theme";

type Student = {
  firstName: string;
  initials: string;
};

type Props = {
  student: Student;
  courseCount: number;
  onOpenProfile: () => void;
};

export function DashboardHeader({ student, courseCount }: Props) {
  const courseLabel =
    courseCount === 0
      ? "no courses yet"
      : `${courseCount} ${courseCount === 1 ? "course" : "courses"}`;

  return (
    <View className="p-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <Text className="text-sm text-[#858585]">Hello, {student.firstName}</Text>
          <Text
            className="mt-1 text-[28px] font-semibold text-[#171717]"
            style={{ lineHeight: 32, letterSpacing: -1 }}
          >
            You've got
          </Text>
          <Text
            className="text-[28px] font-semibold"
            style={{
              lineHeight: 32,
              letterSpacing: -1,
              color: courseCount > 0 ? colors.green : colors.muted,
            }}
          >
            {courseLabel}
          </Text>
        </View>
      </View>
    </View>
  );
}
