import { Inter_400Regular, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { Newsreader_500Medium } from "@expo-google-fonts/newsreader";
import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts as fallbackFonts, radii } from "@/constants/theme";

type Status = "present" | "absent";
type AttendanceRecords = Record<string, Record<string, Status>>;

const subjects = [
  "Compiler Design",
  "Machine Learning",
  "Distributed Systems",
  "Software Engineering",
];

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <View
        style={{
          width: 9,
          height: 9,
          borderRadius: 5,
          backgroundColor: color,
        }}
      />
      <Text style={{ color: colors.inkMuted, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

export default function SelfAttendanceScreen() {
  const insets = useSafeAreaInsets();
  const [designFontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Newsreader_500Medium,
  });
  const typeface = designFontsLoaded
    ? {
        heading: "Newsreader_500Medium",
        body: "Inter_400Regular",
        label: "Inter_600SemiBold",
      }
    : {
        heading: fallbackFonts.serif,
        body: fallbackFonts.sans,
        label: fallbackFonts.sans,
      };
  const [today] = useState(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  });
  const [selectedDate, setSelectedDate] = useState(today);
  const [month, setMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedSubject, setSelectedSubject] = useState(subjects[0]);
  const [records, setRecords] = useState<AttendanceRecords>({});

  const dateKey = formatDate(selectedDate);
  const todayKey = formatDate(today);
  const isFutureDate = dateKey > todayKey;
  const currentStatus = records[selectedSubject]?.[dateKey] ?? null;

  const allStatuses = Object.values(records).flatMap((subjectRecords) =>
    Object.values(subjectRecords),
  );
  const presentCount = allStatuses.filter((status) => status === "present").length;
  const absentCount = allStatuses.filter((status) => status === "absent").length;
  const totalCount = presentCount + absentCount;
  const percentage = totalCount
    ? Math.round((presentCount / totalCount) * 100)
    : 0;

  const calendarDays = useMemo(() => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const firstWeekday = new Date(year, monthIndex, 1).getDay();
    const dayOffset = (firstWeekday + 6) % 7;
    const dayCount = new Date(year, monthIndex + 1, 0).getDate();

    return [
      ...Array<Date | null>(dayOffset).fill(null),
      ...Array.from(
        { length: dayCount },
        (_, index) => new Date(year, monthIndex, index + 1),
      ),
    ];
  }, [month]);

  const markAttendance = (status: Status) => {
    if (isFutureDate) return;

    setRecords((previous) => ({
      ...previous,
      [selectedSubject]: {
        ...previous[selectedSubject],
        [dateKey]: status,
      },
    }));
  };

  const changeMonth = (amount: number) => {
    setMonth(
      new Date(month.getFullYear(), month.getMonth() + amount, 1),
    );
  };

  const getDateStatus = (date: Date) => {
    const key = formatDate(date);
    const statuses = Object.values(records)
      .map((subjectRecords) => subjectRecords[key])
      .filter((status): status is Status => status !== undefined);

    if (statuses.includes("present")) return "present";
    if (statuses.includes("absent")) return "absent";
    return null;
  };

  return (
    <View className="flex-1" style={{ backgroundColor: colors.canvas }}>
      <View
        className="flex-row items-center px-5 pb-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to home"
          onPress={() => router.back()}
          className="h-12 w-12 items-center justify-center"
          style={{ backgroundColor: colors.surface, borderRadius: radii.lg }}
        >
          <Ionicons name="arrow-back" size={23} color={colors.primary} />
        </Pressable>
        <Text
          className="ml-4 text-xl font-semibold"
          style={{ color: colors.ink, fontFamily: typeface.label }}
        >
          Self Attendance
        </Text>
        <View
          className="ml-auto rounded-full px-3 py-2"
          style={{ backgroundColor: colors.labelPeach }}
        >
          <Text
            className="text-xs font-semibold"
            style={{ color: colors.ink, fontFamily: typeface.label }}
          >
            Personal tracker
          </Text>
        </View>
      </View>

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 24) + 12,
        }}
      >
        <View className="mb-6">
          <Text
            style={{
              color: colors.ink,
              fontFamily: typeface.heading,
              fontSize: 44,
              fontWeight: "500",
              lineHeight: 48,
              letterSpacing: -1,
            }}
          >
            Track your{"\n"}attendance
          </Text>
          <Text
            className="mt-2 text-base"
            style={{ color: colors.inkMuted, fontFamily: typeface.body }}
          >
            Keep a personal record of your classes.
          </Text>
        </View>

        <View
          className="flex-row items-center p-5"
          style={{ backgroundColor: colors.surface, borderRadius: radii.xxl }}
        >
          <View
            className="items-center justify-center"
            style={{
              width: 92,
              height: 92,
              borderRadius: 46,
              borderWidth: 8,
              borderColor: colors.haloViolet,
            }}
          >
            <Text
              className="text-2xl font-bold"
              style={{ color: colors.ink, fontFamily: typeface.label }}
            >
              {percentage}%
            </Text>
          </View>
          <View className="ml-4 flex-1">
            <Text
              className="text-sm"
              style={{ color: colors.inkMuted, fontFamily: typeface.body }}
            >
              Personal attendance
            </Text>
            <Text
              className="mt-2 text-sm font-semibold"
              style={{
                color: percentage >= 75 ? colors.success : colors.danger,
                fontFamily: typeface.label,
              }}
            >
              {percentage >= 75 ? "Good standing" : "Attendance low"}
            </Text>
          </View>
          <View
            className="items-center pl-4"
            style={{ borderLeftWidth: 1, borderLeftColor: colors.hairline }}
          >
            <Text
              className="text-2xl font-bold"
              style={{ color: colors.success, fontFamily: typeface.label }}
            >
              {presentCount}
            </Text>
            <Text
              className="text-xs"
              style={{ color: colors.inkMuted, fontFamily: typeface.body }}
            >
              Present
            </Text>
            <Text
              className="mt-2 text-2xl font-bold"
              style={{ color: colors.danger, fontFamily: typeface.label }}
            >
              {absentCount}
            </Text>
            <Text
              className="text-xs"
              style={{ color: colors.inkMuted, fontFamily: typeface.body }}
            >
              Absent
            </Text>
          </View>
        </View>

        <View
          className="mt-6 p-4"
          style={{ backgroundColor: colors.surface, borderRadius: radii.xxl }}
        >
          <View className="mb-5 flex-row items-center justify-between">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              onPress={() => changeMonth(-1)}
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{ backgroundColor: colors.surfaceMuted }}
            >
              <Ionicons name="chevron-back" size={20} color={colors.primary} />
            </Pressable>
            <Text
              className="text-lg font-semibold"
              style={{ color: colors.ink, fontFamily: typeface.label }}
            >
              {month.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              onPress={() => changeMonth(1)}
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{ backgroundColor: colors.surfaceMuted }}
            >
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.primary}
              />
            </Pressable>
          </View>

          <View className="mb-3 flex-row">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <View key={day} className="flex-1 items-center">
                <Text
                  className="text-xs font-semibold"
                  style={{ color: colors.inkMuted, fontFamily: typeface.label }}
                >
                  {day}
                </Text>
              </View>
            ))}
          </View>

          <View className="flex-row flex-wrap">
            {calendarDays.map((date, index) => {
              if (!date) {
                return (
                  <View
                    key={`blank-${index}`}
                    style={{ width: "14.2857%", height: 62 }}
                  />
                );
              }

              const key = formatDate(date);
              const future = key > todayKey;
              const status = getDateStatus(date);
              const selected = key === dateKey;

              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={date.toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                  accessibilityState={{ selected, disabled: future }}
                  disabled={future}
                  onPress={() => setSelectedDate(date)}
                  style={{ width: "14.2857%", height: 62, padding: 3 }}
                >
                  <View
                    className="flex-1 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor:
                        status === "present"
                          ? colors.successSoft
                          : status === "absent"
                            ? colors.dangerSoft
                            : colors.canvas,
                      borderWidth: selected ? 2 : 0,
                      borderColor: colors.haloViolet,
                      opacity: future ? 0.4 : 1,
                    }}
                  >
                    <Text
                      className="text-sm font-semibold"
                      style={{
                        color: colors.ink,
                        fontFamily: typeface.label,
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {date.getDate()}
                    </Text>
                    <View
                      className="mt-1 h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          status === "present"
                            ? colors.success
                            : status === "absent"
                              ? colors.danger
                              : colors.mist,
                      }}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View className="mt-5 flex-row justify-center gap-5">
            <Legend color={colors.success} label="Present" />
            <Legend color={colors.danger} label="Absent" />
            <Legend color={colors.mist} label="Not marked" />
          </View>
        </View>

        <View
          className="mt-5 p-5"
          style={{ backgroundColor: colors.surface, borderRadius: radii.xxl }}
        >
          <View className="flex-row items-center">
            <Ionicons
              name="calendar-outline"
              size={24}
              color={colors.haloViolet}
            />
            <View className="ml-3 flex-1">
              <Text
                className="text-lg font-semibold"
                style={{ color: colors.ink, fontFamily: typeface.label }}
              >
                Mark Personal Attendance
              </Text>
              <Text
                className="text-sm"
                style={{ color: colors.inkMuted, fontFamily: typeface.body }}
              >
                {selectedDate.toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </Text>
            </View>
          </View>

          <Text
            className="mb-2 mt-5 text-sm font-semibold"
            style={{ color: colors.inkMuted, fontFamily: typeface.label }}
          >
            Select subject
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {subjects.map((subject) => {
              const active = selectedSubject === subject;

              return (
                <Pressable
                  key={subject}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedSubject(subject)}
                  className="rounded-full px-4 py-2"
                  style={{
                    backgroundColor: active
                      ? colors.primary
                      : colors.surfaceMuted,
                  }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{
                      color: active ? colors.onPrimary : colors.ink,
                      fontFamily: typeface.label,
                    }}
                  >
                    {subject}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {currentStatus ? (
            <View
              className="mt-4 flex-row items-center rounded-xl p-3"
              style={{ backgroundColor: colors.canvas }}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color={
                  currentStatus === "present" ? colors.success : colors.danger
                }
              />
              <Text
                className="ml-2 text-sm font-semibold"
                style={{ color: colors.ink, fontFamily: typeface.label }}
              >
                Personal record: {currentStatus}
              </Text>
            </View>
          ) : null}

          <View className="mt-5 flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isFutureDate }}
              disabled={isFutureDate}
              onPress={() => markAttendance("present")}
              className="h-14 flex-1 flex-row items-center justify-center rounded-2xl"
              style={{
                backgroundColor: colors.successSoft,
                opacity: isFutureDate ? 0.4 : 1,
              }}
            >
              <Ionicons name="checkmark" size={20} color={colors.success} />
              <Text
                className="ml-2 font-semibold"
                style={{ color: colors.success, fontFamily: typeface.label }}
              >
                Present
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isFutureDate }}
              disabled={isFutureDate}
              onPress={() => markAttendance("absent")}
              className="h-14 flex-1 flex-row items-center justify-center rounded-2xl"
              style={{
                backgroundColor: colors.dangerSoft,
                opacity: isFutureDate ? 0.4 : 1,
              }}
            >
              <Ionicons name="close" size={20} color={colors.danger} />
              <Text
                className="ml-2 font-semibold"
                style={{ color: colors.danger, fontFamily: typeface.label }}
              >
                Absent
              </Text>
            </Pressable>
          </View>
          <Text
            className="mt-3 text-center text-xs"
            style={{ color: colors.inkMuted, fontFamily: typeface.body }}
          >
            Personal tracker only · Not official faculty attendance
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
