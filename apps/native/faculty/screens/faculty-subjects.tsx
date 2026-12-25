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
          <View>
            <Text style={styles.summaryTitle}>My Subjects</Text>
            <Text style={styles.summaryMeta}>Autonomous College · Odd Semester 2026</Text>
          </View>

          <View style={styles.assignedRow}>
            <View style={styles.assignedIcon}>
              <Ionicons name="business-outline" size={15} color={colors.ink} />
            </View>
            <View style={styles.assignedText}>
              <Text style={styles.assignedLabel}>Following only subjects assigned to</Text>
              <Text numberOfLines={1} style={styles.assignedName}>
                Dr. Rajesh Kumar Sinha ({facultyId || "GECB-CSE-042"})
              </Text>
            </View>
          </View>

          <View style={styles.summaryCountRow}>
            <View style={styles.countIcon}>
              <Ionicons name="library-outline" size={16} color={colors.inkMuted} />
            </View>
            <View>
              <Text style={styles.countLabel}>Assigned Subjects</Text>
              <Text style={styles.countValue}>4 Assigned</Text>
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
                <View style={styles.attendanceBadge}>
                  <Text style={styles.attendanceText}>{subject.attendance.toFixed(1)}%</Text>
                </View>
              </View>

              <View style={styles.subjectHeader}>
                <Text numberOfLines={2} style={styles.subjectName}>{subject.name}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.inkMuted} />
              </View>

              <View style={styles.subjectMetaRow}>
                <View style={styles.metaItem}>
                  <Ionicons name="business-outline" size={12} color={colors.inkMuted} />
                  <Text style={styles.metaText}>{subject.students} Enrolled</Text>
                </View>
                <Text style={styles.metaDot}>·</Text>
                <Text style={styles.metaText}>Semester {subject.semester}</Text>
                <Text style={styles.metaDot}>·</Text>
                <Text style={styles.metaText}>Section {subject.section}</Text>
              </View>

              <View style={styles.subjectActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openAction("Subject Details", subject.name)}
                  style={styles.detailsButton}
                >
                  <Ionicons name="reader-outline" size={12} color={colors.ink} />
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
    marginTop: 8,
    borderRadius: 14,
    backgroundColor: colors.surface,
    padding: 12,
  },
  summaryTitle: {
    fontFamily: fonts.serif,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
  },
  summaryMeta: {
    marginTop: 3,
    fontSize: 9,
    lineHeight: 13,
    color: colors.inkMuted,
  },
  assignedRow: {
    marginTop: 10,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: "#EAF5FF",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
  },
  assignedIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DCEEFE",
  },
  assignedText: {
    flex: 1,
    marginLeft: 8,
  },
  assignedLabel: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  assignedName: {
    marginTop: 1,
    fontSize: 9,
    lineHeight: 13,
    fontWeight: "700",
    color: colors.ink,
  },
  summaryCountRow: {
    marginTop: 8,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: "#F8F5ED",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
  },
  countIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  countLabel: {
    marginLeft: 8,
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  countValue: {
    marginLeft: 8,
    marginTop: 1,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "800",
    color: colors.ink,
  },
  subjectList: {
    marginTop: 10,
    gap: 8,
  },
  subjectCard: {
    minHeight: 112,
    borderRadius: 14,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingTop: 9,
    paddingBottom: 9,
  },
  subjectTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  subjectCodeBox: {
    minWidth: 42,
    height: 18,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF0F3",
  },
  subjectCodeText: {
    fontSize: 7,
    lineHeight: 10,
    fontWeight: "800",
    color: colors.inkMuted,
  },
  attendanceBadge: {
    height: 18,
    marginLeft: 5,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.successSoft,
    paddingHorizontal: 6,
  },
  attendanceText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "800",
    color: "#18794E",
  },
  subjectHeader: {
    marginTop: 5,
    flexDirection: "row",
    alignItems: "center",
  },
  subjectName: {
    flex: 1,
    fontFamily: fonts.serif,
    fontSize: 14,
    lineHeight: 18,
    color: colors.ink,
  },
  subjectMetaRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaText: {
    marginLeft: 3,
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  metaDot: {
    marginHorizontal: 5,
    fontSize: 8,
    color: colors.inkMuted,
  },
  subjectActions: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 6,
  },
  detailsButton: {
    height: 28,
    minWidth: 58,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: colors.field,
  },
  detailsButtonText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: colors.ink,
  },
  attendanceButton: {
    height: 28,
    minWidth: 68,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  attendanceButtonText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "800",
    color: colors.onPrimary,
  },
});
