import { ScrollView, View } from "react-native";

import { CourseCard } from "@/components/dashboard/course-card";
import { SectionHeading } from "@/components/dashboard/section-heading";
import type { Course } from "@/data/dashboard-data";

type Props = {
  courses: Course[];
  onCourseSelect: (course: Course) => void;
};

export function CourseSection({ courses, onCourseSelect }: Props) {
  return (
    <View>
      <View className="px-5">
        <SectionHeading title="Your Courses" caption={`${courses.length} courses`} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={166}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 2, gap: 12 }}
      >
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} onSelect={onCourseSelect} />
        ))}
      </ScrollView>
    </View>
  );
}
