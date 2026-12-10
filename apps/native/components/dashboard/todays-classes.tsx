import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { ClassCard } from "@/components/dashboard/class-card";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { colors } from "@/constants/theme";
import type { ClassSession } from "@/data/dashboard-data";
import { getClassStatus, getCurrentAndNextClasses } from "@/utils/timetable";

type Props = {
  classes: ClassSession[];
  onClassSelect: (classItem: ClassSession) => void;
  isLoading?: boolean;
  error?: string;
};

export function TodaysClasses({ classes, onClassSelect, isLoading, error }: Props) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const visibleClasses = getCurrentAndNextClasses(classes, now);
  const hasCurrent = visibleClasses.some((item) => getClassStatus(item, now) === "ongoing");
  const hasNext = visibleClasses.some((item) => getClassStatus(item, now) === "upcoming");

  const caption = error
    ? "Unavailable"
    : isLoading
      ? "Loading"
      : classes.length === 0
        ? "Free day"
        : visibleClasses.length === 0
          ? "Done for today"
          : hasCurrent && hasNext
            ? "Current & next"
            : hasCurrent
              ? "In progress"
              : "Up next";

  return (
    <View>
      <View className="px-5">
        <SectionHeading title="Today's Classes" caption={caption} />
      </View>

      <View className="mt-2 px-5">
        {error ? (
          <View className="mt-3 rounded-[26px] bg-[#F6F7F9] px-6 py-6">
            <Text className="text-[15px] font-semibold text-[#171717]" selectable>
              Timetable unavailable
            </Text>
            <Text className="mt-1 text-[12px] text-[#858585]" selectable>
              {error}
            </Text>
          </View>
        ) : isLoading ? (
          <Text className="mt-4 text-[13px] text-[#858585]">Loading timetable…</Text>
        ) : visibleClasses.length === 0 ? (
          <View className="mt-3 items-center rounded-[26px] bg-[#F6F7F9] px-6 py-8">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white">
              <Ionicons name="calendar-clear-outline" size={22} color={colors.muted} />
            </View>
            <Text className="mt-3 text-[15px] font-semibold text-[#171717]">
              {classes.length === 0 ? "No classes scheduled today" : "No more classes today"}
            </Text>
            <Text className="mt-1 text-center text-[12px] text-[#858585]">
              {classes.length === 0
                ? "Your timetable is clear. Take a break or catch up on work."
                : "You've finished all scheduled classes for today."}
            </Text>
          </View>
        ) : (
          <View
            className="mt-3"
            style={{
              borderRadius: 20,
              borderCurve: "continuous",
              boxShadow: "0 0 4px rgba(0, 0, 0, 0.02), 0 4px 8px rgba(0, 0, 0, 0.06)",
            }}
          >
            {visibleClasses.map((classItem, index) => (
              <ClassCard
                key={classItem.id}
                classItem={classItem}
                status={getClassStatus(classItem, now)}
                isFirst={index === 0}
                isLast={index === visibleClasses.length - 1}
                onSelect={onClassSelect}
              />
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
