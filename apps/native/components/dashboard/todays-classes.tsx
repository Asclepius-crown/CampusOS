import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { ClassCard } from "@/components/dashboard/class-card";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { colors } from "@/constants/theme";
import type { ClassSession } from "@/data/dashboard-data";
import { getClassStatus } from "@/utils/timetable";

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

  return (
    <View>
      <View className="px-5">
        <SectionHeading
          title="Today's Classes"
          caption={
            error
              ? "Unavailable"
              : isLoading
                ? "Loading"
                : classes.length === 0
                  ? "Free day"
                  : `${classes.length} scheduled`
          }
        />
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
        ) : classes.length === 0 ? (
          <View className="mt-3 items-center rounded-[26px] bg-[#F6F7F9] px-6 py-8">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white">
              <Ionicons name="calendar-clear-outline" size={22} color={colors.muted} />
            </View>
            <Text className="mt-3 text-[15px] font-semibold text-[#171717]">
              No classes scheduled today
            </Text>
            <Text className="mt-1 text-center text-[12px] text-[#858585]">
              Your timetable is clear. Take a break or catch up on work.
            </Text>
          </View>
        ) : (
          classes.map((classItem) => (
            <ClassCard
              key={classItem.id}
              classItem={classItem}
              status={getClassStatus(classItem, now)}
              onSelect={onClassSelect}
            />
          ))
        )}
      </View>
    </View>
  );
}
