import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
type Day = (typeof days)[number];

type TimetableItem = {
  time: string;
  subject: string;
  details: string;
  room: string;
  state: "Completed" | "Ongoing" | "Upcoming";
};

const mondaySchedule: readonly TimetableItem[] = [
  {
    time: "09:30 AM – 10:30 AM",
    subject: "Data Structures & Algorithms",
    details: "CSE · Sem 3 · Sec A",
    room: "Room LH-204",
    state: "Completed",
  },
  {
    time: "11:00 AM – 12:00 PM",
    subject: "Operating Systems",
    details: "CSE · Sem 5 · Sec A",
    room: "Room LH-301",
    state: "Ongoing",
  },
  {
    time: "02:00 PM – 03:00 PM",
    subject: "Database Management Systems",
    details: "CSE · Sem 5 · Sec B",
    room: "Room LH-302",
    state: "Upcoming",
  },
  {
    time: "03:15 PM – 04:15 PM",
    subject: "Software Engineering",
    details: "CSE · Sem 7 · Sec A",
    room: "Seminar Hall 1",
    state: "Upcoming",
  },
];

function TimetableCard({
  item,
  onMarkAttendance,
}: {
  item: TimetableItem;
  onMarkAttendance: (subject: string) => void;
}) {
  const isOngoing = item.state === "Ongoing";

  return (
    <View style={[styles.classCard, isOngoing ? styles.ongoingCard : null]}>
      <View style={styles.classTopRow}>
        <Text style={styles.timeText}>{item.time}</Text>
        <View
          style={[
            styles.statusBadge,
            item.state === "Completed"
              ? styles.completedBadge
              : item.state === "Ongoing"
                ? styles.ongoingBadge
                : styles.upcomingBadge,
          ]}
        >
          <Text style={styles.statusText}>{item.state}</Text>
        </View>
      </View>

      <Text style={styles.subjectName}>{item.subject}</Text>
      <Text style={styles.classDetails}>
        {item.details} · {item.room}
      </Text>

      {isOngoing ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onMarkAttendance(item.subject)}
          style={({ pressed }) => [
            styles.markAttendanceButton,
            pressed ? styles.pressed : null,
          ]}
        >
          <Ionicons name="clipboard-outline" size={15} color={colors.onPrimary} />
          <Text style={styles.markAttendanceText}>Mark Attendance</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function FacultyTimetableScreen() {
  const insets = useSafeAreaInsets();
  const [selectedDay, setSelectedDay] = useState<Day>("Mon");

  const onMarkAttendance = (subject: string) => {
    Alert.alert(
      "Attendance",
      `Attendance for ${subject} will be available when the attendance module is ready.`,
    );
  };

  const schedule = selectedDay === "Mon" ? mondaySchedule : [];

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 98,
          },
        ]}
      >
        <View style={styles.backRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/(faculty)/dashboard" as never);
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={19} color={colors.ink} />
          </Pressable>
        </View>

        <View style={styles.header}>
          <View>
            <Text style={styles.pageTitle}>Faculty Timetable</Text>
            <Text style={styles.pageSubtitle}>Weekly Schedule · Mon – Sat</Text>
          </View>
          <View style={styles.todayBadge}>
            <Text style={styles.todayText}>Today: Mon</Text>
          </View>
        </View>

        <View style={styles.daySelector}>
          {days.map((day) => {
            const active = day === selectedDay;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedDay(day)}
                style={[styles.dayButton, active ? styles.dayButtonActive : null]}
              >
                <Text style={[styles.dayText, active ? styles.dayTextActive : null]}>
                  {day}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.scheduleList}>
          {schedule.length > 0 ? (
            schedule.map((item) => (
              <TimetableCard
                key={`${item.time}-${item.subject}`}
                item={item}
                onMarkAttendance={onMarkAttendance}
              />
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="calendar-outline" size={23} color={colors.inkMuted} />
              </View>
              <Text style={styles.emptyTitle}>No classes scheduled</Text>
              <Text style={styles.emptyDescription}>
                There are no classes listed for {selectedDay}.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[styles.bottomNav, { bottom: insets.bottom + 8 }]}>
        {[
          { label: "Home", icon: "home-outline", route: "/(faculty)/dashboard" },
          { label: "Subjects", icon: "book-outline", route: "/(faculty)/subjects" },
          { label: "Attendance", icon: "clipboard-outline", route: null },
          { label: "Timetable", icon: "calendar-outline", route: "/(faculty)/timetable" },
          { label: "Profile", icon: "person-outline", route: "/(faculty)/profile" },
        ].map((item) => {
          const active = item.label === "Timetable";
          return (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={() => {
                if (item.route) router.replace(item.route as never);
                else {
                  Alert.alert(item.label, "This faculty feature is being prepared.");
                }
              }}
              style={styles.navItem}
            >
              <View style={[styles.navIcon, active ? styles.navIconActive : null]}>
                <Ionicons
                  name={item.icon as keyof typeof Ionicons.glyphMap}
                  size={19}
                  color={active ? colors.ink : colors.inkMuted}
                />
              </View>
              <Text style={[styles.navText, active ? styles.navTextActive : null]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 16,
  },
  backRow: {
    height: 44,
    justifyContent: "center",
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  header: {
    marginTop: 10,
    minHeight: 76,
    borderRadius: 16,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  pageTitle: {
    fontFamily: fonts.serif,
    fontSize: 21,
    lineHeight: 26,
    color: colors.ink,
  },
  pageSubtitle: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  todayBadge: {
    borderRadius: 999,
    backgroundColor: colors.labelSky,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  todayText: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.ink,
  },
  daySelector: {
    marginTop: 10,
    minHeight: 42,
    borderRadius: 14,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
  },
  dayButton: {
    flex: 1,
    height: 28,
    marginHorizontal: 2,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dayButtonActive: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.inkMuted,
  },
  dayTextActive: {
    fontWeight: "700",
    color: colors.onPrimary,
  },
  scheduleList: {
    marginTop: 12,
    gap: 10,
  },
  classCard: {
    minHeight: 108,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: 18,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.06)",
  },
  ongoingCard: {
    minHeight: 134,
    borderWidth: 1.5,
    borderColor: colors.primary,
    boxShadow: "0 2px 5px rgba(0, 0, 0, 0.12)",
  },
  classTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timeText: {
    fontFamily: fonts.sans,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.8,
    color: colors.ink,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  completedBadge: {
    backgroundColor: colors.labelMint,
  },
  ongoingBadge: {
    backgroundColor: colors.labelSky,
  },
  upcomingBadge: {
    backgroundColor: colors.labelSky,
  },
  statusText: {
    fontSize: 10,
    lineHeight: 13,
    color: colors.ink,
  },
  subjectName: {
    maxWidth: "90%",
    marginTop: 2,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.ink,
  },
  classDetails: {
    marginTop: 3,
    fontSize: 11,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  markAttendanceButton: {
    minHeight: 36,
    alignSelf: "flex-end",
    marginTop: 9,
    borderRadius: 18,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 13,
  },
  markAttendanceText: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.78,
  },
  emptyState: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: colors.surface,
    padding: 20,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chipFill,
  },
  emptyTitle: {
    marginTop: 12,
    fontFamily: fonts.serif,
    fontSize: 17,
    lineHeight: 22,
    color: colors.ink,
  },
  emptyDescription: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
    color: colors.inkMuted,
  },
  bottomNav: {
    position: "absolute",
    left: 12,
    right: 12,
    height: 72,
    borderRadius: 22,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    boxShadow: "0 8px 20px rgba(0, 0, 0, 0.18)",
  },
  navItem: {
    minWidth: 58,
    alignItems: "center",
  },
  navIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  navIconActive: {
    backgroundColor: colors.surface,
  },
  navText: {
    marginTop: 2,
    fontSize: 9,
    lineHeight: 12,
    color: "rgba(255,255,255,0.72)",
  },
  navTextActive: {
    color: colors.onPrimary,
    fontWeight: "700",
  },
});
