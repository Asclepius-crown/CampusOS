import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { useFaculty } from "@/faculty/context/faculty-context";
import { authClient } from "@/lib/auth-client";

export default function FacultyDashboardPlaceholderScreen() {
  const insets = useSafeAreaInsets();
  const { facultyName, facultyId } = useFaculty();
  const displayName = facultyName || "Dr. Rajesh Kumar Sinha";
  const department = facultyId?.split("-")[1] || "CSE";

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
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              onPress={() => showComingSoon("Notifications")}
              style={styles.notificationButton}
            >
              <Ionicons name="notifications-outline" size={19} color={colors.ink} />
              <View style={styles.notificationDot} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              onPress={() => void authClient.signOut()}
              style={styles.profileButton}
            >
              <Ionicons name="person-outline" size={18} color={colors.ink} />
            </Pressable>
          </View>
        </View>

        <View style={styles.departmentCard}>
          <View style={styles.departmentText}>
            <Text style={styles.departmentEyebrow}>Department: Engineering College</Text>
            <View style={styles.departmentTitleRow}>
              <Text style={styles.departmentName}>Dept. of {department === "CSE" ? "Computer Science" : department} &amp; Engineering</Text>
              <Ionicons name="chevron-down" size={14} color={colors.onPrimary} />
            </View>
            <Text style={styles.departmentCode}>{department}0010</Text>
          </View>
          <View style={styles.facultyIdBox}>
            <Text style={styles.facultyIdLabel}>GECB · FAC</Text>
            <Text style={styles.facultyIdValue}>{facultyId?.split("-").at(-1) || "042"}</Text>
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

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>
        <View style={styles.actionsGrid}>
          {[
            { title: "Mark\nAttendance", icon: "clipboard-outline" as const, action: "Attendance" },
            { title: "View\nTimetable", icon: "time-outline" as const, action: "Timetable" },
            { title: "Manage\nNotices", icon: "calendar-outline" as const, action: "Notices" },
            { title: "Manage\nSubjects", icon: "layers-outline" as const, action: "Subjects" },
            { title: "Student\nDirectory", icon: "people-outline" as const, action: "Student Directory" },
            { title: "Notices", icon: "megaphone-outline" as const, action: "Faculty Notices" },
          ].map((item) => (
            <Pressable
              key={item.action}
              accessibilityRole="button"
              accessibilityLabel={item.action}
              onPress={() => {
                if (item.action === "Subjects") {
                  router.push("/(faculty)/subjects" as never);
                } else {
                  showComingSoon(item.action);
                }
              }}
              style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}
            >
              <View style={styles.actionIcon}>
                <Ionicons name={item.icon} size={19} color={colors.ink} />
              </View>
              <Text style={styles.actionText}>{item.title}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.scheduleHeader}>
          <View>
            <Text style={styles.sectionTitle}>Today&apos;s Schedule</Text>
            <Text style={styles.scheduleSubtitle}>3 classes scheduled</Text>
          </View>
          <Pressable onPress={() => showComingSoon("Full Schedule")} style={styles.linkButton}>
            <Text style={styles.linkButtonText}>Full Timetable</Text>
          </Pressable>
        </View>

        <View style={styles.scheduleCard}>
          <View style={styles.scheduleCardHeader}>
            <Text style={styles.scheduleCardTitle}>Data Structures &amp; Algorithms</Text>
            <View style={styles.statusBadge}><Text style={styles.statusText}>Attended</Text></View>
          </View>
          <View style={styles.scheduleMeta}>
            <Ionicons name="calendar-outline" size={13} color={colors.inkMuted} />
            <Text style={styles.scheduleMetaText}>Today</Text>
            <Text style={styles.scheduleMetaDot}>·</Text>
            <Text style={styles.scheduleMetaText}>09:00 AM – 10:30 AM</Text>
          </View>
          <View style={styles.scheduleFooter}>
            <Text style={styles.scheduleRoom}>Room A - 302</Text>
            <View style={styles.pendingMark}>
              <Ionicons name="checkmark-circle" size={14} color={colors.success} />
              <Text style={styles.pendingMarkText}>Marked: 58 / 60</Text>
            </View>
          </View>
        </View>

        <View style={styles.subjectTitleRow}>
          <Text style={styles.sectionTitle}>My Subjects</Text>
          <Pressable onPress={() => showComingSoon("Subjects")}><Text style={styles.viewAllText}>View All</Text></Pressable>
        </View>
        <View style={styles.subjectGrid}>
          {[
            ["Operating Systems", "CS401", "Atmark University", "pending"],
            ["Database Management Systems", "CS402", "Room C - 302", "completed"],
          ].map(([title, code, room, status]) => (
            <Pressable
              key={code}
              accessibilityRole="button"
              onPress={() => showComingSoon(title)}
              style={styles.subjectCard}
            >
              <View style={styles.subjectHeader}>
                <Text numberOfLines={2} style={styles.subjectName}>{title}</Text>
                <View style={[styles.subjectStatus, status === "pending" ? styles.pendingStatus : styles.completedStatus]}>
                  <Text style={[styles.subjectStatusText, status === "pending" ? styles.pendingStatusText : styles.completedStatusText]}>
                    {status === "pending" ? "Pending" : "Completed"}
                  </Text>
                </View>
              </View>
              <Text style={styles.subjectCode}>{code} · 3 Credits</Text>
              <View style={styles.subjectMeta}>
                <Ionicons name="location-outline" size={13} color={colors.inkMuted} />
                <Text style={styles.subjectMetaText}>{room}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activities</Text>
        </View>
        <View style={styles.activityList}>
          {[
            ["clipboard-outline", "Attendance Submitted", "Data Structures and Algorithms · 58/60"],
            ["alert-circle-outline", "Upcoming Attendance", "DBMS · Due Today"],
            ["document-text-outline", "Notice Published", "BEU Mid-Semester Exam Schedule Released"],
          ].map(([icon, title, subtitle], index) => (
            <Pressable
              key={title}
              accessibilityRole="button"
              onPress={() => showComingSoon(title)}
              style={[styles.activityRow, index === 2 ? styles.activityRowLast : null]}
            >
              <View style={styles.activityIcon}>
                <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={18} color={colors.ink} />
              </View>
              <View style={styles.activityText}>
                <Text style={styles.activityTitle}>{title}</Text>
                <Text numberOfLines={1} style={styles.activitySubtitle}>{subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.inkMuted} />
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.bottomNav, { bottom: insets.bottom + 8 }]}>
        {[
          ["home", "home", "Home"],
          ["library-outline", "layers-outline", "Subjects"],
          ["clipboard-outline", "clipboard-outline", "Attendance"],
          ["time-outline", "time-outline", "Timetable"],
          ["person-outline", "person-outline", "Profile"],
        ].map(([activeIcon, icon, label], index) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => {
              if (index === 0) return;
              if (label === "Subjects") {
                router.push("/(faculty)/subjects" as never);
              } else if (label === "Timetable") {
                router.push("/(faculty)/timetable" as never);
              } else if (label === "Profile") {
                router.push("/(faculty)/profile" as never);
              } else {
                showComingSoon(label);
              }
            }}
            style={styles.navItem}
          >
            <View style={[styles.navIcon, index === 0 ? styles.navIconActive : null]}>
              <Ionicons
                name={(index === 0 ? activeIcon : icon) as keyof typeof Ionicons.glyphMap}
                size={19}
                color={index === 0 ? colors.ink : colors.inkMuted}
              />
            </View>
            <Text style={[styles.navText, index === 0 ? styles.navTextActive : null]}>{label}</Text>
          </Pressable>
        ))}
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
  headerRow: {
    minHeight: 48,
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
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelPeach,
  },
  identityText: {
    flex: 1,
    marginLeft: 10,
  },
  welcomeLabel: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.inkMuted,
  },
  facultyName: {
    fontFamily: fonts.serif,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
  },
  headerActions: {
    flexDirection: "row",
    gap: 6,
  },
  notificationButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  notificationDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.surface,
    backgroundColor: colors.danger,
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
    marginTop: 12,
    minHeight: 104,
    borderRadius: 16,
    backgroundColor: colors.surfaceMidnight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  departmentText: {
    flex: 1,
  },
  departmentEyebrow: {
    fontSize: 10,
    lineHeight: 14,
    color: "#D6DCF0",
  },
  departmentTitleRow: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  departmentName: {
    maxWidth: 210,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  departmentCode: {
    marginTop: 5,
    fontSize: 11,
    color: "#D6DCF0",
  },
  facultyIdBox: {
    width: 58,
    height: 52,
    marginLeft: 8,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#26334F",
  },
  facultyIdLabel: {
    fontSize: 7,
    lineHeight: 10,
    color: "#D6DCF0",
  },
  facultyIdValue: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
    color: colors.onPrimary,
  },
  sectionHeader: {
    marginTop: 17,
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 19,
    lineHeight: 24,
    color: colors.ink,
  },
  overviewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 8,
    rowGap: 8,
  },
  statCard: {
    position: "relative",
    flexBasis: "48%",
    minHeight: 94,
    borderRadius: 14,
    backgroundColor: colors.surface,
    padding: 12,
  },
  statCardLeft: {},
  statLabel: {
    position: "absolute",
    left: 0,
    top: 4,
    width: 100,
    fontSize: 11,
    lineHeight: 15,
    color: colors.inkMuted,
  },
  statIconBox: {
    position: "absolute",
    right: 0,
    top: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chipFill,
  },
  statValue: {
    position: "absolute",
    left: 12,
    bottom: 12,
    fontFamily: fonts.serif,
    fontSize: 30,
    lineHeight: 34,
    color: colors.ink,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  actionCard: {
    width: "32%",
    height: 88,
    marginBottom: 8,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.75,
  },
  actionIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelPeach,
  },
  actionText: {
    marginTop: 6,
    textAlign: "center",
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  scheduleHeader: {
    marginTop: 12,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  scheduleSubtitle: {
    marginTop: 2,
    fontSize: 11,
    color: colors.inkMuted,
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
    borderRadius: 14,
    backgroundColor: colors.surface,
    padding: 12,
  },
  scheduleCardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  scheduleCardTitle: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
    color: colors.ink,
  },
  statusBadge: {
    borderRadius: 999,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#18794E",
  },
  scheduleMeta: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  scheduleMetaText: {
    marginLeft: 4,
    fontSize: 10,
    color: colors.inkMuted,
  },
  scheduleMetaDot: {
    marginHorizontal: 5,
    color: colors.inkMuted,
  },
  scheduleFooter: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  scheduleRoom: {
    fontSize: 10,
    color: colors.inkMuted,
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
