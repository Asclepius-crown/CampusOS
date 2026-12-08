import { router } from "expo-router";
import { Alert, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";

import { CourseSection } from "@/components/dashboard/course-section";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { TodaysClasses } from "@/components/dashboard/todays-classes";
import { courses, todaysClasses } from "@/data/dashboard-data";
import { formatClassTime } from "@/utils/timetable";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  const { data: session, isPending } = authClient.useSession();

  // Extract student name from session, fall back to "Amit" if not logged in
  const studentName = session?.user?.name?.split(" ")[0] || "Amit";
  const studentInitials = session?.user?.name?.split("").slice(0, 2).join("") || "AR";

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
            classCount={todaysClasses.length}
            onOpenProfile={() => router.push("/profile")}
          />

          <View className="mt-8">
            <CourseSection
              courses={courses}
              onCourseSelect={(course) =>
                Alert.alert(course.name, `${course.code} · Course details are coming soon.`)
              }
            />
          </View>

          <View className="mt-8">
            <TodaysClasses
              classes={todaysClasses}
              onClassSelect={(classItem) => {
                const { time, period } = formatClassTime(classItem.start);
                Alert.alert(
                  classItem.name,
                  `${time} ${period} · ${classItem.faculty} · ${classItem.location}`,
                );
              }}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}