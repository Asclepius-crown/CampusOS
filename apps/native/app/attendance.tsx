import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { Newsreader_500Medium } from "@expo-google-fonts/newsreader";
import { useFonts } from "expo-font";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { colors, fonts as fallbackFonts, radii } from "@/constants/theme";

type AttendanceStatus = "present" | "absent";
type AttendanceRecords = Record<string, Record<string, AttendanceStatus>>;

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

function getDayStatus(
  date: Date,
  attendance: AttendanceRecords,
): AttendanceStatus | null {
  const key = formatDate(date);
  const statuses = Object.values(attendance)
    .map((subjectRecords) => subjectRecords[key])
    .filter((status): status is AttendanceStatus => status !== undefined);

  if (statuses.includes("present")) return "present";
  if (statuses.includes("absent")) return "absent";

  return null;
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

export default function AttendanceScreen() {
  const insets = useSafeAreaInsets();
  const [designFontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Newsreader_500Medium,
  });
  const fonts = designFontsLoaded
    ? {
        serif: "Newsreader_500Medium",
        sans: "Inter_400Regular",
        medium: "Inter_500Medium",
        semibold: "Inter_600SemiBold",
        bold: "Inter_700Bold",
      }
    : {
        ...fallbackFonts,
        medium: fallbackFonts.sans,
        semibold: fallbackFonts.sans,
        bold: fallbackFonts.sans,
      };
  const [today] = useState(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  });
  const [selectedDate, setSelectedDate] = useState(today);
  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedSubject, setSelectedSubject] = useState(subjects[0]);
  const [attendance, setAttendance] = useState<AttendanceRecords>({});

  const selectedKey = formatDate(selectedDate);
  const currentStatus = attendance[selectedSubject]?.[selectedKey] ?? null;
  const todayKey = formatDate(today);
  const isFutureDate = selectedKey > todayKey;

  const records = Object.values(attendance).flatMap((subjectRecords) =>
    Object.values(subjectRecords),
  );
  const presentCount = records.filter((status) => status === "present").length;
  const absentCount = records.filter((status) => status === "absent").length;
  const totalCount = presentCount + absentCount;
  const percentage = totalCount
    ? Math.round((presentCount / totalCount) * 100)
    : 0;

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const dayOffset = (firstWeekday + 6) % 7;
    const dayCount = new Date(year, month + 1, 0).getDate();

    return [
      ...Array<Date | null>(dayOffset).fill(null),
      ...Array.from(
        { length: dayCount },
        (_, index) => new Date(year, month, index + 1),
      ),
    ];
  }, [currentMonth]);

  const monthLabel = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const markAttendance = (status: AttendanceStatus) => {
    if (isFutureDate) return;

    setAttendance((previous) => ({
      ...previous,
      [selectedSubject]: {
        ...previous[selectedSubject],
        [selectedKey]: status,
      },
    }));
  };

  const changeMonth = (amount: number) => {
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + amount,
        1,
      ),
    );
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
          style={{
            backgroundColor: colors.surface,
            borderRadius: radii.lg,
          }}
        >
          <Ionicons name="arrow-back" size={23} color={colors.primary} />
        </Pressable>
        <Text
          className="ml-4 text-xl font-semibold"
          style={{ color: colors.ink, fontFamily: fonts.semibold }}
        >
          Attendance
        </Text>
        <View
          className="ml-auto rounded-full px-3 py-2"
          style={{ backgroundColor: colors.successSoft }}
        >
          <Text
            className="text-xs font-semibold"
            style={{ color: colors.success, fontFamily: fonts.semibold }}
          >
            Self Attendance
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
              fontFamily: fonts.serif,
              fontSize: 44,
              fontWeight: "500",
              lineHeight: 48,
              letterSpacing: -1,
            }}
          >
            Mark your{"\n"}attendance
          </Text>
          <Text
            className="mt-2 text-base"
            style={{ color: colors.inkMuted, fontFamily: fonts.sans }}
          >
            Track and manage your class attendance.
          </Text>
        </View>

        <View
          className="flex-row items-center p-5"
          style={{
            backgroundColor: colors.surface,
            borderRadius: radii.xxl,
          }}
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
              style={{ color: colors.ink, fontFamily: fonts.bold }}
            >
              {percentage}%
            </Text>
          </View>
          <View className="ml-4 flex-1">
            <Text
              className="text-sm"
              style={{ color: colors.inkMuted, fontFamily: fonts.sans }}
            >
              Overall Attendance
            </Text>
            <View
              className="mt-2 self-start rounded-full px-3 py-2"
              style={{
                backgroundColor:
                  percentage >= 75 ? colors.successSoft : colors.dangerSoft,
              }}
            >
              <Text
                className="text-xs font-semibold"
                style={{
                  color: percentage >= 75 ? colors.success : colors.danger,
                  fontFamily: fonts.semibold,
                }}
              >
                {percentage >= 75 ? "Good standing" : "Attendance low"}
              </Text>
            </View>
          </View>
          <View
            className="items-center pl-4"
            style={{ borderLeftWidth: 1, borderLeftColor: colors.hairline }}
          >
            <Text
              className="text-2xl font-bold"
              style={{ color: colors.success, fontFamily: fonts.bold }}
            >
              {presentCount}
            </Text>
            <Text
              className="text-xs"
              style={{ color: colors.inkMuted, fontFamily: fonts.sans }}
            >
              Present
            </Text>
            <Text
              className="mt-3 text-2xl font-bold"
              style={{ color: colors.danger, fontFamily: fonts.bold }}
            >
              {absentCount}
            </Text>
            <Text
              className="text-xs"
              style={{ color: colors.inkMuted, fontFamily: fonts.sans }}
            >
              Absent
            </Text>
          </View>
        </View>

        <View
          className="mt-7 p-4"
          style={{
            backgroundColor: colors.surface,
            borderRadius: radii.xxl,
          }}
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
              style={{ color: colors.ink, fontFamily: fonts.semibold }}
            >
              {monthLabel}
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
                  style={{ color: colors.inkMuted, fontFamily: fonts.semibold }}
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

              const dateKey = formatDate(date);
              const future = dateKey > todayKey;
              const status = getDayStatus(date, attendance);
              const selected = dateKey === selectedKey;

              return (
                <Pressable
                  key={dateKey}
                  accessibilityRole="button"
                  accessibilityLabel={`${date.toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}${status ? `, ${status}` : ""}`}
                  accessibilityState={{ selected, disabled: future }}
                  disabled={future}
                  onPress={() => setSelectedDate(date)}
                  style={{
                    width: "14.2857%",
                    height: 62,
                    padding: 3,
                  }}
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
                        fontFamily: fonts.semibold,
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
          style={{
            backgroundColor: colors.surface,
            borderRadius: radii.xxl,
          }}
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
                style={{ color: colors.ink, fontFamily: fonts.semibold }}
              >
                Mark Attendance
              </Text>
              <Text
                className="text-sm"
                style={{ color: colors.inkMuted, fontFamily: fonts.sans }}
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
            style={{ color: colors.inkMuted, fontFamily: fonts.semibold }}
          >
            Select Subject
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
                      fontFamily: fonts.semibold,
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
                name="shield-checkmark-outline"
                size={20}
                color={
                  currentStatus === "present" ? colors.success : colors.danger
                }
              />
              <Text
                className="ml-2 text-sm font-semibold"
                style={{ color: colors.ink, fontFamily: fonts.semibold }}
              >
                Marked as {currentStatus}
              </Text>
            </View>
          ) : null}

          <View className="mt-5 flex-row gap-3">
            {(
              [
                ["present", "Present", "checkmark", colors.successSoft, colors.success],
                ["absent", "Absent", "close", colors.dangerSoft, colors.danger],
              ] as const
            ).map(([status, label, icon, backgroundColor, tintColor]) => (
              <Pressable
                key={status}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: isFutureDate,
                  selected: currentStatus === status,
                }}
                disabled={isFutureDate}
                onPress={() => markAttendance(status)}
                className="h-14 flex-1 flex-row items-center justify-center rounded-2xl"
                style={{
                  backgroundColor,
                  opacity: isFutureDate ? 0.4 : 1,
                }}
              >
                <Ionicons name={icon} size={20} color={tintColor} />
                <Text
                  className="ml-2 font-semibold"
                  style={{ color: tintColor, fontFamily: fonts.semibold }}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text
            className="mt-3 text-center text-xs"
            style={{ color: colors.inkMuted, fontFamily: fonts.sans }}
          >
            Attendance is for your personal tracking only.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
