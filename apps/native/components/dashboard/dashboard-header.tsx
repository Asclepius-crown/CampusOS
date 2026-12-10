import { Text, View } from "react-native";

import { colors, fonts } from "@/constants/theme";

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
          <View
            className="mb-3 self-start rounded-full px-3 py-1"
            style={{ backgroundColor: colors.labelPeach }}
          >
            <Text
              className="text-[11px] font-semibold uppercase"
              style={{ color: colors.inkMuted, letterSpacing: 0.8 }}
            >
              Hello, {student.firstName}
            </Text>
          </View>
          <Text
            className="text-[32px] font-medium"
            style={{
              fontFamily: fonts.serif,
              lineHeight: 38,
              letterSpacing: -0.8,
              color: colors.ink,
            }}
          >
            You&apos;ve got{" "}
            <Text style={{ color: hasCourses ? colors.ink : colors.inkMuted }}>
              {courseLabel}
            </Text>
          </Text>
        </View>
      </View>
    </View>
  );
}
