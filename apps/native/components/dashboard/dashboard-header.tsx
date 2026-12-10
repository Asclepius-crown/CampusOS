import { Text, View } from "react-native";

import { colors } from "@/constants/theme";

type Student = {
  firstName: string;
  initials: string;
};

type CourseSummary =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success"; count: number };

type Props = {
  student: Student;
  courseSummary: CourseSummary;
  onOpenProfile: () => void;
};

export function DashboardHeader({ student, courseSummary }: Props) {
  const courseLabel =
    courseSummary.status === "loading"
      ? "loading courses…"
      : courseSummary.status === "error"
        ? "courses unavailable"
        : courseSummary.count === 0
          ? "no courses yet"
          : `${courseSummary.count} ${courseSummary.count === 1 ? "course" : "courses"}`;
  const hasCourses = courseSummary.status === "success" && courseSummary.count > 0;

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
              color: hasCourses ? colors.green : colors.muted,
            }}
          >
            {courseLabel}
          </Text>
        </View>
      </View>
    </View>
  );
}
