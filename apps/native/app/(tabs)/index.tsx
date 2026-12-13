import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo } from "react";
import { Alert, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import type { QuickAccessItem } from "@/components/dashboard/quick-access-card";
import { QuickAccessSection } from "@/components/dashboard/quick-access-section";
import { TodaysClasses } from "@/components/dashboard/todays-classes";
import { colors } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import {
  beuBranches,
  getBeuBranch,
  getBeuSemester,
  resolveBeuCourses,
  resolveStudentAcademics,
  semesterSlugFromNumber,
} from "@/lib/beu-syllabus";
import { normalizeBeuCode, normalizeBeuTitle } from "@/utils/beu-normalize";
import { getInitials, getWeekdayFromDate } from "@/utils/display-helpers";
import { readTimetable } from "@/utils/timetable-storage";
import { trpc } from "@/utils/trpc";

const quickAccessItems: readonly QuickAccessItem[] = [
  {
    id: "syllabus",
    label: "CURRICULUM",
    title: "BEU Syllabus",
    icon: "book-outline",
    color: colors.surfaceMidnight,
    textColor: colors.onPrimary,
    chipColor: "rgba(255, 255, 255, 0.14)",
    route: "/syllabus",
  },
  {
    id: "results",
    label: "ACADEMICS",
    title: "Result",
    icon: "ribbon-outline",
    color: colors.primary,
    route: "/result",
  },
  {
    id: "self-attendance",
    label: "TRACKER",
    title: "Self Attendance",
    icon: "checkmark-circle-outline",
    color: colors.haloViolet,
    route: "/self-attendance",
  },
  {
    id: "pyqs",
    label: "EXAMS",
    title: "Question Papers",
    icon: "document-text-outline",
    color: colors.labelMint,
    textColor: colors.ink,
    chipColor: "rgba(33, 33, 35, 0.08)",
    route: "/previous-year-questions",
  },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { data: session } = authClient.useSession();
  const ownerKey = session?.user?.id;

  const studentAcademics = useMemo(
    () => resolveStudentAcademics(session?.user?.rollNo, session?.user?.branch),
    [session?.user?.rollNo, session?.user?.branch],
  );
  const requestedSemester = studentAcademics.defaultSemester;

  const classroomQuery = useQuery(
    trpc.classroom.list.queryOptions(
      typeof requestedSemester === "number" ? { semester: requestedSemester } : undefined,
    ),
  );
  const timetableQuery = useQuery({
    queryKey: ["timetable", ownerKey ?? "default"],
    queryFn: () => readTimetable(ownerKey),
  });

  const today = getWeekdayFromDate();
  const todaysClasses =
    timetableQuery.data?.filter((classItem) => classItem.weekday === today) ?? [];

  const activeSemester = requestedSemester ?? classroomQuery.data?.activeSemester ?? 7;
  const courseCount = useMemo(() => {
    const branch = getBeuBranch(studentAcademics.branchSlug ?? undefined) ?? beuBranches[0];
    const track = branch?.tracks[0];
    const semester = track ? getBeuSemester(track, semesterSlugFromNumber(activeSemester)) : null;
    const beuCourses = semester ? resolveBeuCourses(semester) : [];
    const customSubjects = (classroomQuery.data?.subjects ?? []).filter(
      (subject) => subject.semester === activeSemester,
    );

    if (customSubjects.length === 0) return beuCourses.length;
    const seenCodes = new Set(customSubjects.map((s) => normalizeBeuCode(s.code)));
    const seenTitles = new Set(customSubjects.map((s) => normalizeBeuTitle(s.name)));
    let total = customSubjects.length;
    for (const entry of beuCourses) {
      const codeKey = normalizeBeuCode(entry.course.code);
      const titleKey = normalizeBeuTitle(entry.course.title);
      if ((codeKey && seenCodes.has(codeKey)) || (titleKey && seenTitles.has(titleKey))) {
        continue;
      }
      total += 1;
    }
    return total;
  }, [activeSemester, classroomQuery.data?.subjects, studentAcademics.branchSlug]);

  const courseSummary =
    classroomQuery.data !== undefined
      ? { status: "success" as const, count: courseCount }
      : classroomQuery.isPending
        ? { status: "loading" as const }
        : { status: "success" as const, count: courseCount };

  const nameParts = (session?.user?.name ?? "").trim().split(/\s+/).filter(Boolean);
  const studentName = nameParts[0] || "Student";
  const studentInitials = getInitials(session?.user?.name, "ST");

  return (
    <View className="flex-1" style={{ backgroundColor: colors.canvas }}>
      <ScrollView
        className="flex-1"
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: Math.max(insets.bottom, 24) + 8,
          paddingHorizontal: Math.max(insets.left, insets.right, 0),
        }}
      >
        <View className="w-full self-center" style={{ maxWidth: 520 }}>
          <DashboardHeader
            student={{ firstName: studentName, initials: studentInitials }}
            courseSummary={courseSummary}
            onOpenProfile={() => router.navigate("/profile")}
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
