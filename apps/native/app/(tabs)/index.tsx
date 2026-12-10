import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Alert, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import type { QuickAccessItem } from "@/components/dashboard/quick-access-card";
import { QuickAccessSection } from "@/components/dashboard/quick-access-section";
import { TodaysClasses } from "@/components/dashboard/todays-classes";
import { colors } from "@/constants/theme";
import { readTimetable } from "@/utils/timetable-storage";
import { trpc } from "@/utils/trpc";

const quickAccessItems: readonly QuickAccessItem[] = [
  {
    id: "subjects",
    label: "SUBJECTS",
    title: "My Subjects",
    icon: "school-outline",
    color: colors.pink,
    route: "/classroom",
  },
  {
    id: "syllabus",
    label: "CURRICULUM",
    title: "BEU Syllabus",
    icon: "book-outline",
    color: colors.orange,
    route: "/syllabus",
  },
  {
    id: "timetable",
    label: "TIMETABLE",
    title: "Class Schedule",
    icon: "calendar-outline",
    color: colors.purple,
    route: "/class",
  },
  {
    id: "pyqs",
    label: "EXAMS",
    title: "Question Papers",
    icon: "document-text-outline",
    color: colors.cyan,
    route: "/previous-year-questions",
  },
  {
    id: "results",
    label: "ACADEMICS",
    title: "Result",
    icon: "ribbon-outline",
    color: colors.green,
    route: "/result",
  },
  {
    id: "attendance",
    label: "ACADEMICS",
    title: "Attendance",
    icon: "checkmark-done-outline",
    color: colors.purple,
    route: "/attendance",
  },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  const { data: session } = authClient.useSession();
  const classroomQuery = useQuery(trpc.classroom.list.queryOptions());
  const timetableQuery = useQuery({
    queryKey: ["timetable"],
    queryFn: readTimetable,
  });
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
  const todaysClasses =
    timetableQuery.data?.filter((classItem) => classItem.weekday === today) ?? [];
  const courseCount = classroomQuery.data?.subjects.length ?? 0;
  const courseSummary =
    classroomQuery.data !== undefined
      ? { status: "success" as const, count: courseCount }
      : classroomQuery.isPending
        ? { status: "loading" as const }
        : { status: "error" as const };

  const nameParts = (session?.user?.name ?? "").trim().split(/\s+/).filter(Boolean);
  const studentName = nameParts[0] || "Student";
  const studentInitials =
    nameParts.length > 0
      ? nameParts
          .map((part) => part[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      : "ST";

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: 28 }}
      >
        <View className="w-full self-center" style={{ maxWidth: 480 }}>
          <DashboardHeader
            student={{ firstName: studentName, initials: studentInitials }}
            courseSummary={courseSummary}
            onOpenProfile={() => router.push("/profile")}
          />

          <View className="mt-8">
            <QuickAccessSection
              items={quickAccessItems}
              onSelect={(item) => router.push(item.route)}
            />
          </View>

          <View className="mt-8">
            <TodaysClasses
              classes={todaysClasses}
              isLoading={timetableQuery.isPending}
              error={timetableQuery.isError ? "Re-upload your timetable from Class." : undefined}
              onClassSelect={(classItem) =>
                Alert.alert(
                  classItem.name,
                  `${classItem.start}–${classItem.end} · ${classItem.location}`,
                )
              }
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
