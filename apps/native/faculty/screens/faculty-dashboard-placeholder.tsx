import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { useFaculty } from "@/faculty/context/faculty-context";
import { FacultyNavigationBar } from "@/faculty/components/faculty-navigation-bar";

export default function FacultyDashboardPlaceholderScreen() {
  const insets = useSafeAreaInsets();
  const { facultyName, facultyId } = useFaculty();
  const displayName = facultyName || "Dr. Rajesh Kumar Sinha";
  const facultyIdParts = facultyId?.split("-") ?? [];
  const collegeCode = facultyIdParts[0] || "GECB";
  const department = facultyIdParts[1] || "CSE";
  const facultyNumber = facultyIdParts[2] || "042";

  const showComingSoon = (title: string) => {
    Alert.alert(title, "This faculty feature is being prepared.");
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 10,
            paddingBottom: insets.bottom + 92,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.identityRow}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={20} color={colors.ink} />
            </View>
            <View style={styles.identityText}>
              <Text style={styles.welcomeLabel}>Good Morning, Professor</Text>
              <Text numberOfLines={1} style={styles.facultyName}>{displayName}</Text>
            </View>
          </View>
        </View>

        <View style={styles.departmentCard}>
          <View style={styles.departmentText}>
            <Text style={styles.departmentEyebrow}>Government Engineering College, Buxar</Text>
            <Text style={styles.departmentName}>Associate Professor</Text>
            <Text style={styles.departmentCode}>
              Dept. of {department === "CSE" ? "Computer Science & Engineering" : department}
            </Text>
          </View>
          <View style={styles.facultyIdBox}>
            <Text style={styles.facultyIdValue}>{collegeCode}-FAC-{facultyNumber}</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Academic Overview</Text>
        </View>
        <View style={styles.overviewGrid}>
          <View style={[styles.statCard, styles.statCardLeft]}>
            <View>
              <Text style={styles.statLabel}>Assigned Subjects</Text>
              <View style={styles.statIconBox}><Ionicons name="book-outline" size={18} color={colors.ink} /></View>
            </View>
            <Text style={styles.statValue}>4</Text>
          </View>
          <View style={styles.statCard}>
            <View>
              <Text style={styles.statLabel}>Total Students</Text>
              <View style={styles.statIconBox}><Ionicons name="people-outline" size={18} color={colors.ink} /></View>
            </View>
            <Text style={styles.statValue}>248</Text>
          </View>
          <View style={[styles.statCard, styles.statCardLeft]}>
            <View>
              <Text style={styles.statLabel}>Classes Today</Text>
              <View style={[styles.statIconBox, { backgroundColor: colors.labelPeach }]}>
                <Ionicons name="calendar-outline" size={18} color={colors.ink} />
              </View>
            </View>
            <Text style={styles.statValue}>4</Text>
          </View>
          <View style={styles.statCard}>
            <View>
              <Text style={styles.statLabel}>Pending Attendance</Text>
              <View style={[styles.statIconBox, { backgroundColor: "#FCE5EA" }]}>
                <Ionicons name="checkmark-done-outline" size={18} color={colors.ink} />
              </View>
            </View>
            <Text style={styles.statValue}>1</Text>
          </View>
        </View>

        <View style={styles.quickAccessHeader}>
          <Text style={styles.sectionTitle}>Quick Access</Text>
          <Text style={styles.quickAccessCount}>5 shortcuts</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.actionsGrid}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Student Directory"
            style={({ pressed }) => [
              styles.actionCard,
              styles.studentActionCard,
              pressed && styles.pressed,
            ]}
            onPress={() => showComingSoon("Student Directory")}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="people-outline" size={17} color={colors.ink} />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionText}>STUDENTS</Text>
              <Text style={styles.actionSubtitle}>Directory</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Publish Notice"
            style={({ pressed }) => [
              styles.actionCard,
              styles.publishNoticeActionCard,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push("/(faculty)/publish-notice" as never)}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="megaphone-outline" size={17} color={colors.ink} />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionText}>PUBLISH</Text>
              <Text style={styles.actionSubtitle}>Notice</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Timetable"
            style={({ pressed }) => [
              styles.actionCard,
              styles.timetableActionCard,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push("/(faculty)/timetable" as never)}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="calendar-outline" size={17} color={colors.ink} />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionText}>TIMETABLE</Text>
              <Text style={styles.actionSubtitle}>View Schedule</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notes"
            style={({ pressed }) => [
              styles.actionCard,
              styles.notesActionCard,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push("/(faculty)/notes" as never)}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="document-text-outline" size={17} color={colors.ink} />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionText}>NOTES</Text>
              <Text style={styles.actionSubtitle}>Class Notes</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Assignment"
            style={({ pressed }) => [
              styles.actionCard,
              styles.assignmentActionCard,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push("/(faculty)/assignments" as never)}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="clipboard-outline" size={17} color={colors.ink} />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionText}>ASSIGNMENT</Text>
              <Text style={styles.actionSubtitle}>Manage</Text>
            </View>
          </Pressable>
        </ScrollView>

        <View style={styles.scheduleHeader}>
          <View>
            <Text style={styles.sectionTitle}>Today&apos;s Schedule</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(faculty)/timetable" as never)}
            style={styles.linkButton}
          >
            <Text style={styles.linkButtonText}>Full Timetable</Text>
          </Pressable>
        </View>

        <View style={styles.scheduleList}>
          {[
            { title: "Data Structures & Algorithms", semester: "Sem 3 · Sec A", room: "Room LH-204", time: "09:30 AM – 10:30 AM", status: "Marked", attendance: "58/64 Present" },
            { title: "Operating Systems", semester: "Sem 5 · Sec A", room: "Room LH-301", time: "11:00 AM – 12:00 PM", status: "Pending" },
            { title: "Database Management Systems", semester: "Sem 5 · Sec B", room: "Room LH-302", time: "02:00 PM – 03:00 PM", status: "Upcoming" },
          ].map((item) => (
            <View key={item.title} style={styles.scheduleCard}>
              <View style={styles.scheduleCardHeader}>
                <Text numberOfLines={1} style={styles.scheduleCardTitle}>{item.title}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    item.status === "Pending" ? styles.pendingBadge : null,
                    item.status === "Upcoming" ? styles.upcomingBadge : null,
                  ]}
                >
                  <Text style={[styles.statusText, item.status === "Marked" ? null : styles.neutralStatusText]}>
                    {item.status}
                  </Text>
                </View>
              </View>
              <Text style={styles.scheduleClassMeta}>{item.semester} · {item.room}</Text>
              <View style={styles.scheduleFooter}>
                <View style={styles.scheduleMeta}>
                  <Ionicons name="time-outline" size={13} color={colors.inkMuted} />
                  <Text style={styles.scheduleMetaText}>{item.time}</Text>
                </View>
                {item.status === "Pending" ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => showComingSoon("Mark Attendance")}
                    style={styles.markNowButton}
                  >
                    <Text style={styles.markNowText}>Mark Now</Text>
                  </Pressable>
                ) : item.attendance ? (
                  <Text style={styles.scheduleRoom}>{item.attendance}</Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>

      </ScrollView>

      <FacultyNavigationBar active="Home" />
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
    paddingHorizontal: 12,
  },
  headerRow: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  identityRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelPeach,
  },
  identityText: {
    flex: 1,
    marginLeft: 8,
  },
  welcomeLabel: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  facultyName: {
    fontFamily: fonts.serif,
    fontSize: 13,
    lineHeight: 16,
    color: colors.ink,
  },
  profileButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelPeach,
  },
  departmentCard: {
    marginTop: 10,
    minHeight: 88,
    borderRadius: 15,
    backgroundColor: colors.surfaceMidnight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 11,
  },
  departmentText: {
    flex: 1,
  },
  departmentEyebrow: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: "#D6DCF0",
  },
  departmentTitleRow: {
    marginTop: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  departmentName: {
    maxWidth: 190,
    marginTop: 2,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  departmentCode: {
    marginTop: 3,
    fontSize: 9,
    lineHeight: 12,
    color: "#D6DCF0",
  },
  facultyIdBox: {
    maxWidth: 64,
    minHeight: 36,
    marginLeft: 6,
    borderRadius: 9,
    paddingHorizontal: 6,
    paddingVertical: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  facultyIdLabel: {
    fontSize: 7,
    lineHeight: 10,
    color: "#D6DCF0",
  },
  facultyIdValue: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: colors.ink,
    textAlign: "center",
  },
  sectionHeader: {
    marginTop: 12,
    marginBottom: 6,
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 14,
    lineHeight: 18,
    color: colors.ink,
  },
  overviewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 7,
    rowGap: 7,
  },
  statCard: {
    position: "relative",
    flexBasis: "48%",
    minHeight: 69,
    borderRadius: 13,
    backgroundColor: colors.surface,
    padding: 9,
  },
  statCardLeft: {},
  statCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statLabel: {
    flex: 1,
    maxWidth: 72,
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  statIconBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chipFill,
  },
  statValue: {
    position: "absolute",
    left: 9,
    bottom: 7,
    fontFamily: fonts.serif,
    fontSize: 19,
    lineHeight: 22,
    color: colors.ink,
  },
  actionsGrid: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 8,
    paddingBottom: 2,
  },
  actionCard: {
    width: 96,
    height: 92,
    borderRadius: 14,
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 8,
  },
  pressed: {
    opacity: 0.75,
  },
  actionIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  actionCopy: {
    gap: 2,
  },
  actionText: {
    fontSize: 8,
    lineHeight: 10,
    fontWeight: "700",
    color: colors.ink,
  },
  studentActionCard: {
    backgroundColor: colors.labelSky,
  },
  publishNoticeActionCard: {
    backgroundColor: colors.labelPeach,
  },
  timetableActionCard: {
    backgroundColor: colors.labelMint,
  },
  notesActionCard: {
    backgroundColor: colors.labelSky,
  },
  assignmentActionCard: {
    backgroundColor: colors.haloViolet,
  },
  actionSubtitle: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  quickAccessHeader: {
    marginTop: 13,
    marginBottom: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quickAccessCount: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  scheduleHeader: {
    marginTop: 12,
    marginBottom: 7,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  scheduleSubtitle: {
    marginTop: 2,
    fontSize: 11,
    color: colors.inkMuted,
  },
  scheduleList: {
    gap: 8,
  },
  linkButton: {
    borderRadius: 999,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  linkButtonText: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.ink,
  },
  scheduleCard: {
    borderRadius: 13,
    backgroundColor: colors.surface,
    padding: 10,
  },
  scheduleCardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  scheduleCardTitle: {
    flex: 1,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    color: colors.ink,
  },
  statusBadge: {
    borderRadius: 999,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 8,
    fontWeight: "700",
    color: "#18794E",
  },
  pendingBadge: {
    backgroundColor: "#FCE5EA",
  },
  upcomingBadge: {
    backgroundColor: colors.labelSky,
  },
  neutralStatusText: {
    color: colors.inkSoft,
  },
  scheduleClassMeta: {
    marginTop: 3,
    fontSize: 9,
    lineHeight: 12,
    color: colors.inkMuted,
  },
  scheduleMeta: {
    flexDirection: "row",
    alignItems: "center",
  },
  scheduleMetaText: {
    marginLeft: 4,
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  scheduleMetaDot: {
    marginHorizontal: 5,
    color: colors.inkMuted,
  },
  scheduleFooter: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  scheduleRoom: {
    fontSize: 8,
    color: colors.inkMuted,
  },
  markNowButton: {
    borderRadius: 999,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  markNowText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  pendingMark: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  pendingMarkText: {
    fontSize: 9,
    color: colors.inkMuted,
  },
  subjectTitleRow: {
    marginTop: 15,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  viewAllText: {
    marginTop: 5,
    fontSize: 10,
    fontWeight: "700",
    color: colors.ink,
  },
  subjectGrid: {
    gap: 8,
  },
  subjectCard: {
    minHeight: 82,
    borderRadius: 14,
    backgroundColor: colors.surface,
    padding: 12,
  },
  subjectHeader: {
    flexDirection: "row",
  },
  subjectName: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
    color: colors.ink,
  },
  subjectStatus: {
    marginLeft: 8,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pendingStatus: {
    backgroundColor: "#FCE5EA",
  },
  completedStatus: {
    backgroundColor: colors.successSoft,
  },
  subjectStatusText: {
    fontSize: 9,
    fontWeight: "700",
  },
  pendingStatusText: {
    color: colors.danger,
  },
  completedStatusText: {
    color: "#18794E",
  },
  subjectCode: {
    marginTop: 4,
    fontSize: 10,
    color: colors.inkMuted,
  },
  subjectMeta: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
  },
  subjectMetaText: {
    marginLeft: 4,
    fontSize: 10,
    color: colors.inkMuted,
  },
  activityList: {
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  activityRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  activityRowLast: {
    borderBottomWidth: 0,
  },
  activityIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelSky,
  },
  activityText: {
    flex: 1,
    marginHorizontal: 10,
  },
  activityTitle: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.ink,
  },
  activitySubtitle: {
    marginTop: 2,
    fontSize: 9,
    lineHeight: 13,
    color: colors.inkMuted,
  },
});
