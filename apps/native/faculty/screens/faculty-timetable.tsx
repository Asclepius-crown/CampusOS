import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { FacultyNavigationBar } from "@/faculty/components/faculty-navigation-bar";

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
  const [hasUploadedTimetable, setHasUploadedTimetable] = useState(false);

  const uploadTimetable = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "text/csv",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "image/*",
        ],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const file = result.assets[0];
      if ((file.size ?? 0) > 25 * 1024 * 1024) {
        Alert.alert("File too large", "Choose a timetable file that is 25 MB or smaller.");
        return;
      }
      setHasUploadedTimetable(true);
    } catch {
      Alert.alert("Unable to select timetable", "Please try again.");
    }
  };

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
            paddingBottom: hasUploadedTimetable ? insets.bottom + 98 : insets.bottom + 24,
          },
        ]}
      >
        {!hasUploadedTimetable ? (
          <View style={styles.uploadState}>
            <View style={styles.scheduleLabel}>
              <Text style={styles.scheduleLabelText}>SCHEDULE</Text>
            </View>
            <Text style={styles.classesTitle}>Classes</Text>
            <Text style={styles.classesSubtitle}>Your academic class resources</Text>

            <View style={styles.uploadEmptyCard}>
              <View style={styles.uploadEmptyIcon}>
                <Ionicons name="cloud-upload-outline" size={23} color={colors.ink} />
              </View>
              <Text style={styles.uploadEmptyTitle}>No timetable uploaded</Text>
              <Text style={styles.uploadEmptyDescription}>
                Upload your semester timetable to view your classes day by day.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void uploadTimetable()}
                style={({ pressed }) => [
                  styles.uploadTimetableButton,
                  pressed ? styles.pressed : null,
                ]}
              >
                <Ionicons name="cloud-upload-outline" size={15} color={colors.onPrimary} />
                <Text style={styles.uploadTimetableText}>Upload Timetable</Text>
              </Pressable>
            </View>

            <Text style={styles.localNote}>
              Timetable files are selected locally on this device.
            </Text>

            <View
              accessible
              accessibilityLabel="Calendar illustration"
              style={styles.calendarIllustration}
            >
              <View style={styles.calendarSheet}>
                <View style={styles.calendarHeader} />
                <View style={styles.calendarGrid}>
                  {Array.from({ length: 12 }, (_, index) => (
                    <View key={index} style={styles.calendarCell} />
                  ))}
                </View>
                <View style={styles.calendarRingLeft} />
                <View style={styles.calendarRingRight} />
              </View>
              <View style={styles.clockBadge}>
                <Ionicons name="time-outline" size={29} color={colors.primary} />
              </View>
            </View>
          </View>
        ) : (
          <>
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
          </>
        )}
      </ScrollView>

      {hasUploadedTimetable ? <FacultyNavigationBar active="Timetable" /> : null}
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
  uploadState: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  scheduleLabel: {
    alignSelf: "flex-start",
    minHeight: 22,
    borderRadius: 12,
    justifyContent: "center",
    backgroundColor: colors.labelSky,
    paddingHorizontal: 10,
  },
  scheduleLabelText: {
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 0.6,
    color: colors.inkSoft,
  },
  classesTitle: {
    marginTop: 7,
    fontFamily: fonts.serif,
    fontSize: 31,
    lineHeight: 38,
    color: colors.ink,
  },
  classesSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkMuted,
  },
  uploadEmptyCard: {
    minHeight: 220,
    marginTop: 28,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 22,
    boxShadow: "0 3px 8px rgba(0, 0, 0, 0.08)",
  },
  uploadEmptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelPeach,
  },
  uploadEmptyTitle: {
    marginTop: 12,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  uploadEmptyDescription: {
    marginTop: 3,
    textAlign: "center",
    fontSize: 12,
    lineHeight: 17,
    color: colors.inkMuted,
  },
  uploadTimetableButton: {
    minHeight: 40,
    marginTop: 14,
    borderRadius: 22,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 16,
  },
  uploadTimetableText: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  localNote: {
    marginTop: 12,
    paddingHorizontal: 3,
    fontSize: 9,
    lineHeight: 13,
    color: colors.inkMuted,
  },
  calendarIllustration: {
    width: 164,
    height: 148,
    alignSelf: "center",
    marginTop: 32,
  },
  calendarSheet: {
    position: "absolute",
    top: 22,
    left: 0,
    right: 0,
    height: 120,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    overflow: "visible",
  },
  calendarHeader: {
    height: 28,
    borderTopLeftRadius: 19,
    borderTopRightRadius: 19,
    backgroundColor: colors.primary,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 7,
    paddingTop: 10,
    paddingHorizontal: 10,
  },
  calendarCell: {
    width: 23,
    height: 19,
    borderRadius: 6,
    backgroundColor: colors.surfaceMuted,
  },
  calendarRingLeft: {
    position: "absolute",
    left: 22,
    top: -10,
    width: 9,
    height: 28,
    borderRadius: 5,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  calendarRingRight: {
    position: "absolute",
    right: 22,
    top: -10,
    width: 9,
    height: 28,
    borderRadius: 5,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  clockBadge: {
    position: "absolute",
    right: -16,
    bottom: 0,
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 3,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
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
});
