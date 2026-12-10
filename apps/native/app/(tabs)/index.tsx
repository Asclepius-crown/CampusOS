import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Alert, ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";

import { CourseSection } from "@/components/dashboard/course-section";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { colors } from "@/constants/theme";
import type { Course } from "@/data/dashboard-data";
import { trpc } from "@/utils/trpc";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  const { data: session } = authClient.useSession();
  const classroomQuery = useQuery(trpc.classroom.list.queryOptions());
  const courses: Course[] = (classroomQuery.data?.subjects ?? []).map((subject, index) => ({
    id: subject.id,
    code: subject.code,
    name: subject.name,
    color: [colors.pink, colors.orange, colors.purple, colors.cyan][index % 4]!,
  }));
  const courseSummary =
    classroomQuery.data !== undefined
      ? { status: "success" as const, count: courses.length }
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
            {classroomQuery.isPending ? (
              <View className="px-5">
                <SectionHeading title="Your Courses" caption="Loading" />
                <View
                  accessibilityLabel="Loading your courses"
                  className="mt-4 items-center rounded-[26px] bg-[#F6F7F9] px-6 py-8"
                >
                  <ActivityIndicator color={colors.muted} />
                  <Text className="mt-3 text-[13px] text-[#858585]">Loading your courses…</Text>
                </View>
              </View>
            ) : classroomQuery.isError && classroomQuery.data === undefined ? (
              <View className="px-5">
                <SectionHeading title="Your Courses" caption="Unavailable" />
                <View className="mt-4 items-center rounded-[26px] bg-[#F6F7F9] px-6 py-8">
                  <Ionicons name="cloud-offline-outline" size={24} color={colors.muted} />
                  <Text className="mt-3 text-center text-[15px] font-semibold text-[#171717]">
                    Your courses couldn’t be loaded
                  </Text>
                  <Text className="mt-1 text-center text-[12px] text-[#858585]">
                    Check your connection and try again.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Retry loading your courses"
                    onPress={() => void classroomQuery.refetch()}
                    className="mt-4 rounded-full bg-white px-5 py-3"
                  >
                    <Text className="text-[13px] font-semibold text-[#171717]">Try again</Text>
                  </Pressable>
                </View>
              </View>
            ) : courses.length === 0 ? (
              <View className="px-5">
                <SectionHeading title="Your Courses" caption="0 courses" />
                <View className="mt-4 items-center rounded-[26px] bg-[#F6F7F9] px-6 py-8">
                  <Ionicons name="book-outline" size={24} color={colors.muted} />
                  <Text className="mt-3 text-center text-[15px] font-semibold text-[#171717]">
                    No courses added yet
                  </Text>
                  <Text className="mt-1 text-center text-[12px] text-[#858585]">
                    Add your subjects in Classroom to see them here.
                  </Text>
                </View>
              </View>
            ) : (
              <CourseSection
                courses={courses}
                onCourseSelect={(course) => Alert.alert(course.name, course.code)}
              />
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
