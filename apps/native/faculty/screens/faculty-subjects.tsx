import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { FacultyNavigationBar } from "@/faculty/components/faculty-navigation-bar";
import { useFaculty } from "@/faculty/context/faculty-context";

type Subject = {
  code: string;
  name: string;
  semester: number;
  section: string;
  students: number;
  attendance: number;
};

const subjects: readonly Subject[] = [
  { code: "CS 302", name: "Data Structures & Algorithms", semester: 3, section: "A", students: 58, attendance: 88.1 },
  { code: "CS 302", name: "Operating Systems", semester: 5, section: "A", students: 62, attendance: 92.5 },
  { code: "CS 305", name: "Database Management Systems", semester: 5, section: "B", students: 63, attendance: 79.5 },
  { code: "CS 402", name: "Software Engineering", semester: 6, section: "A", students: 52, attendance: 88.2 },
];

export default function FacultySubjectsScreen() {
  const insets = useSafeAreaInsets();
  const { facultyId } = useFaculty();

  const openAction = (title: string, subject: string) => {
    Alert.alert(title, `${subject} is ready for the next faculty module.`);
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 92,
          },
        ]}
      >
        <View style={styles.backRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={19} color={colors.ink} />
          </Pressable>
        </View>
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>My Subjects</Text>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.summaryHeading}>
              <Text style={styles.summaryTitle}>My Subjects</Text>
              <Text style={styles.summaryMeta}>Autonomous College · Odd Semester 2026</Text>
            </View>
            <View style={styles.assignedBadge}>
              <Text style={styles.assignedBadgeText}>4 Assigned</Text>
            </View>
          </View>

          <View style={styles.assignedRow}>
            <View style={styles.assignedIcon}>
              <Ionicons name="lock-closed-outline" size={14} color={colors.ink} />
            </View>
            <View style={styles.assignedText}>
              <Text style={styles.assignedLabel}>Showing only subjects assigned to</Text>
              <Text style={styles.assignedName}>
                Dr. Rajesh Kumar Sinha ({facultyId || "GECB-CSE-042"})
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.subjectList}>
          {subjects.map((subject) => (
            <View key={`${subject.code}-${subject.name}`} style={styles.subjectCard}>
              <View style={styles.subjectTopRow}>
                <View style={styles.subjectCodeBox}>
                  <Text style={styles.subjectCodeText}>{subject.code}</Text>
                </View>
                <View
                  style={[
                    styles.attendanceBadge,
                    subject.attendance < 80 ? styles.lowAttendanceBadge : null,
                  ]}
                >
                  <Text style={styles.attendanceText}>{subject.attendance.toFixed(1)}%</Text>
                </View>
              </View>

              <View style={styles.subjectHeader}>
                <Text numberOfLines={2} style={styles.subjectName}>{subject.name}</Text>
              </View>

              <View style={styles.subjectMetaRow}>
                {["CSE", `Semester ${subject.semester}`, `Section ${subject.section}`].map(
                  (label) => (
                    <View key={label} style={styles.metaChip}>
                      <Text style={styles.metaText}>{label}</Text>
                    </View>
                  ),
                )}
              </View>

              <View style={styles.subjectFooter}>
                <View style={styles.enrolledRow}>
                  <Ionicons name="people-outline" size={13} color={colors.inkMuted} />
                  <Text style={styles.metaText}>{subject.students} Enrolled</Text>
                </View>
                <View style={styles.subjectActions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => openAction("Subject Details", subject.name)}
                    style={styles.detailsButton}
                  >
                    <Text style={styles.detailsButtonText}>Details</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => openAction("Attendance", subject.name)}
                    style={styles.attendanceButton}
                  >
                    <Text style={styles.attendanceButtonText}>Attendance</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <FacultyNavigationBar active="Subjects" />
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
  pageHeader: {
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
  pageTitle: {
    fontFamily: fonts.serif,
    fontSize: 20,
    lineHeight: 24,
    color: colors.ink,
  },
  summaryCard: {
    marginTop: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    padding: 11,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  summaryHeading: {
    flex: 1,
  },
  summaryTitle: {
    fontFamily: fonts.serif,
    fontSize: 15,
    lineHeight: 19,
    color: colors.ink,
  },
  summaryMeta: {
    marginTop: 2,
    fontSize: 9,
    lineHeight: 12,
    color: colors.inkMuted,
  },
  assignedBadge: {
    borderRadius: 999,
    backgroundColor: colors.labelSky,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  assignedBadgeText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: colors.ink,
  },
  assignedRow: {
    marginTop: 9,
    minHeight: 42,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  assignedIcon: {
    width: 20,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  assignedText: {
    flex: 1,
    marginLeft: 5,
  },
  assignedLabel: {
    fontSize: 9,
    lineHeight: 12,
    color: colors.ink,
  },
  assignedName: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "500",
    color: colors.inkMuted,
  },
  subjectList: {
    marginTop: 8,
    gap: 8,
  },
  subjectCard: {
    minHeight: 128,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    paddingHorizontal: 11,
    paddingTop: 9,
    paddingBottom: 8,
  },
  subjectTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  subjectCodeBox: {
    minHeight: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  subjectCodeText: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "500",
    color: colors.ink,
  },
  attendanceBadge: {
    minHeight: 19,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelMint,
    paddingHorizontal: 8,
  },
  lowAttendanceBadge: {
    backgroundColor: colors.labelPeach,
  },
  attendanceText: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  subjectHeader: {
    marginTop: 3,
    flexDirection: "row",
    alignItems: "center",
  },
  subjectName: {
    flex: 1,
    fontFamily: fonts.serif,
    fontSize: 15,
    lineHeight: 19,
    color: colors.ink,
  },
  subjectMetaRow: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 5,
  },
  metaChip: {
    minHeight: 19,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.field,
    paddingHorizontal: 7,
  },
  metaText: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.inkSoft,
  },
  subjectFooter: {
    marginTop: 8,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  enrolledRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  subjectActions: {
    flexDirection: "row",
    gap: 6,
  },
  detailsButton: {
    height: 28,
    minWidth: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
  },
  detailsButtonText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: colors.ink,
  },
  attendanceButton: {
    height: 28,
    minWidth: 74,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    paddingHorizontal: 9,
  },
  attendanceButtonText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "800",
    color: colors.onPrimary,
  },
});
