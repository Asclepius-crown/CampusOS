import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { FacultyNavigationBar } from "@/faculty/components/faculty-navigation-bar";

const classes = [
  {
    name: "Data Structures & Algorithms",
    section: "Sem 3 · Sec A",
    room: "Room LH-204",
    time: "09:30 AM – 10:30 AM",
    status: "Marked",
    detail: "58 / 64 students present",
  },
  {
    name: "Operating Systems",
    section: "Sem 5 · Sec A",
    room: "Room LH-301",
    time: "11:00 AM – 12:00 PM",
    status: "Pending",
    detail: "Attendance not recorded",
  },
  {
    name: "Database Management Systems",
    section: "Sem 5 · Sec B",
    room: "Room LH-302",
    time: "02:00 PM – 03:00 PM",
    status: "Upcoming",
    detail: "Class starts at 02:00 PM",
  },
] as const;

export default function FacultyAttendanceScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 10,
            paddingBottom: insets.bottom + 82,
          },
        ]}
      >
        <View style={styles.backRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go to home"
            onPress={() => router.replace("/(faculty)/dashboard" as never)}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={18} color={colors.ink} />
          </Pressable>
        </View>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Attendance</Text>
            <Text style={styles.subtitle}>Today&apos;s attendance overview</Text>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <Ionicons name="checkmark-done-outline" size={16} color={colors.ink} />
            </View>
            <Text style={styles.summaryLabel}>Marked</Text>
            <Text style={styles.summaryValue}>1</Text>
          </View>
          <View style={styles.summaryCard}>
            <View style={[styles.summaryIcon, styles.pendingIcon]}>
              <Ionicons name="time-outline" size={16} color={colors.ink} />
            </View>
            <Text style={styles.summaryLabel}>Pending</Text>
            <Text style={styles.summaryValue}>1</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today&apos;s Classes</Text>
          <Text style={styles.classCount}>3 classes</Text>
        </View>

        <View style={styles.classList}>
          {classes.map((item) => (
            <View key={item.name} style={styles.classCard}>
              <View style={styles.classHeader}>
                <Text numberOfLines={2} style={styles.className}>{item.name}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    item.status === "Marked" ? styles.markedBadge : null,
                    item.status === "Pending" ? styles.pendingBadge : null,
                    item.status === "Upcoming" ? styles.upcomingBadge : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      item.status === "Upcoming" ? styles.upcomingText : null,
                    ]}
                  >
                    {item.status}
                  </Text>
                </View>
              </View>
              <Text style={styles.classDetails}>{item.section} · {item.room}</Text>
              <View style={styles.classFooter}>
                <View style={styles.timeRow}>
                  <Ionicons name="time-outline" size={13} color={colors.inkMuted} />
                  <Text style={styles.timeText}>{item.time}</Text>
                </View>
                <Text style={styles.attendanceDetail}>{item.detail}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={16} color={colors.inkMuted} />
          <Text style={styles.noteText}>
            Attendance records are sample data until the faculty attendance service is connected.
          </Text>
        </View>
      </ScrollView>
      <FacultyNavigationBar active="Attendance" />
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
    paddingHorizontal: 14,
    gap: 12,
  },
  backRow: {
    height: 40,
    justifyContent: "center",
  },
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  headerCopy: {
    flex: 1,
  },
  header: {
    minHeight: 42,
    justifyContent: "center",
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 19,
    lineHeight: 23,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 9,
    lineHeight: 12,
    color: colors.inkMuted,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 9,
  },
  summaryCard: {
    flex: 1,
    minHeight: 78,
    borderRadius: 14,
    backgroundColor: colors.surface,
    padding: 10,
  },
  summaryIcon: {
    width: 25,
    height: 25,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelMint,
  },
  pendingIcon: {
    backgroundColor: colors.labelPeach,
  },
  summaryLabel: {
    position: "absolute",
    top: 12,
    left: 43,
    fontSize: 9,
    lineHeight: 12,
    color: colors.inkMuted,
  },
  summaryValue: {
    marginTop: 7,
    fontFamily: fonts.serif,
    fontSize: 19,
    lineHeight: 22,
    color: colors.ink,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 15,
    lineHeight: 19,
    color: colors.ink,
  },
  classCount: {
    fontSize: 9,
    lineHeight: 12,
    color: colors.inkMuted,
  },
  classList: {
    gap: 8,
  },
  classCard: {
    borderRadius: 14,
    backgroundColor: colors.surface,
    padding: 11,
  },
  classHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  className: {
    flex: 1,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    color: colors.ink,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  markedBadge: {
    backgroundColor: colors.labelMint,
  },
  pendingBadge: {
    backgroundColor: colors.labelPeach,
  },
  upcomingBadge: {
    backgroundColor: colors.labelSky,
  },
  statusText: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.ink,
    fontWeight: "600",
  },
  upcomingText: {
    color: colors.inkSoft,
  },
  classDetails: {
    marginTop: 4,
    fontSize: 9,
    lineHeight: 12,
    color: colors.inkMuted,
  },
  classFooter: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timeText: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  attendanceDetail: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkSoft,
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    paddingHorizontal: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 9,
    lineHeight: 13,
    color: colors.inkMuted,
  },
  pressed: {
    opacity: 0.75,
  },
});
