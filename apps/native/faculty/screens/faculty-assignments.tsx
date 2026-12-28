import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { FacultyNavigationBar } from "@/faculty/components/faculty-navigation-bar";

type AssignmentStatus = "Active" | "Graded";
type Assignment = {
  code: string;
  semester: number;
  section: string;
  title: string;
  status: AssignmentStatus;
  submissions: number;
  students: number;
  due: string;
  marks: number;
};

const assignments: readonly Assignment[] = [
  {
    code: "CS-502",
    semester: 5,
    section: "A",
    title: "Assignment 3: Page Replacement",
    status: "Active",
    submissions: 44,
    students: 62,
    due: "28 Dec 2026",
    marks: 10,
  },
  {
    code: "CS-504",
    semester: 5,
    section: "B",
    title: "Assignment 2: SQL Joins & Keys",
    status: "Active",
    submissions: 51,
    students: 60,
    due: "26 Dec 2026",
    marks: 15,
  },
  {
    code: "CS-301",
    semester: 3,
    section: "A",
    title: "Lab Task 4: AVL Implementation",
    status: "Graded",
    submissions: 64,
    students: 64,
    due: "Closed 18 Dec 2026",
    marks: 20,
  },
];

const statusFilters = ["All", "Active", "Graded"] as const;
type StatusFilter = (typeof statusFilters)[number];

const courseFilters = [
  { label: "All Courses", code: null },
  { label: "CS-502 · OS", code: "CS-502" },
  { label: "CS-504 · DBMS", code: "CS-504" },
  { label: "CS-301 · DSA", code: "CS-301" },
] as const;

export default function FacultyAssignmentsScreen() {
  const insets = useSafeAreaInsets();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [courseFilter, setCourseFilter] = useState<string | null>(null);

  const filteredAssignments = useMemo(
    () =>
      assignments.filter(
        (assignment) =>
          (statusFilter === "All" || assignment.status === statusFilter) &&
          (!courseFilter || assignment.code === courseFilter),
      ),
    [courseFilter, statusFilter],
  );

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 86,
          },
        ]}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/(faculty)/dashboard" as never);
            }}
            style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}
          >
            <Ionicons name="arrow-back" size={18} color={colors.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Assignments</Text>
            <Text style={styles.subtitle}>Tasks, Deadlines &amp; Grading</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(faculty)/new-task" as never)}
            style={({ pressed }) => [styles.newTaskButton, pressed ? styles.pressed : null]}
          >
            <Ionicons name="add" size={14} color={colors.onPrimary} />
            <Text style={styles.newTaskText}>New Task</Text>
          </Pressable>
        </View>

        <View style={styles.statusFilterRow}>
          {statusFilters.map((filter) => {
            const selected = statusFilter === filter;
            const count =
              filter === "All"
                ? assignments.length
                : assignments.filter((assignment) => assignment.status === filter).length;
            return (
              <Pressable
                key={filter}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setStatusFilter(filter)}
                style={[styles.statusFilter, selected ? styles.statusFilterActive : null]}
              >
                {filter !== "All" ? (
                  <View
                    style={[
                      styles.statusDot,
                      filter === "Active" ? styles.activeDot : styles.gradedDot,
                    ]}
                  />
                ) : null}
                <Text
                  style={[
                    styles.statusFilterText,
                    selected ? styles.statusFilterTextActive : null,
                  ]}
                >
                  {filter} {count}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.courseFilterRow}
        >
          {courseFilters.map((filter) => {
            const selected = courseFilter === filter.code;
            return (
              <Pressable
                key={filter.label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setCourseFilter(filter.code)}
                style={[styles.courseChip, selected ? styles.courseChipActive : null]}
              >
                {filter.code ? (
                  <View
                    style={[
                      styles.courseDot,
                      filter.code === "CS-502"
                        ? styles.osDot
                        : filter.code === "CS-504"
                          ? styles.dbmsDot
                          : styles.dsaDot,
                    ]}
                  />
                ) : null}
                <Text style={[styles.courseText, selected ? styles.courseTextActive : null]}>
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Class Assignments</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(faculty)/notes" as never)}
          >
            <Text style={styles.notesLink}>Lecture Notes</Text>
          </Pressable>
        </View>

        <View style={styles.assignmentList}>
          {filteredAssignments.map((assignment) => {
            const progress = assignment.submissions / assignment.students;
            const graded = assignment.status === "Graded";
            return (
              <View key={assignment.title} style={styles.assignmentCard}>
                <View style={styles.assignmentMetaRow}>
                  <Text style={styles.courseInfo}>
                    {assignment.code} · Sem {assignment.semester} {assignment.section}
                  </Text>
                  <View style={[styles.assignmentStatus, graded ? styles.gradedStatus : null]}>
                    <Text style={styles.assignmentStatusText}>{assignment.status}</Text>
                  </View>
                </View>
                <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                <View style={styles.submissionHeader}>
                  <Text style={styles.submissionLabel}>Submissions</Text>
                  <Text style={styles.submissionCount}>
                    {assignment.submissions} / {assignment.students}
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${progress * 100}%` },
                      graded ? styles.progressFillGraded : null,
                    ]}
                  />
                </View>
                <View style={styles.assignmentFooter}>
                  <View style={styles.dueRow}>
                    <Ionicons
                      name={graded ? "checkmark-circle-outline" : "calendar-outline"}
                      size={12}
                      color={colors.inkMuted}
                    />
                    <Text style={styles.dueText}>{assignment.due}</Text>
                  </View>
                  <Text style={styles.marksText}>{assignment.marks} Marks</Text>
                </View>
              </View>
            );
          })}
          {filteredAssignments.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No assignments found</Text>
              <Text style={styles.emptyDescription}>
                Try another status or course filter.
              </Text>
            </View>
          ) : null}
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
    paddingHorizontal: 12,
    gap: 8,
  },
  header: {
    minHeight: 43,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  backButton: {
    width: 31,
    height: 31,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 17,
    lineHeight: 20,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  newTaskButton: {
    minHeight: 31,
    borderRadius: 17,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 9,
    gap: 2,
  },
  newTaskText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  statusFilterRow: {
    minHeight: 35,
    borderRadius: 18,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    padding: 3,
    gap: 3,
  },
  statusFilter: {
    flex: 1,
    height: 27,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  statusFilterActive: {
    backgroundColor: colors.primary,
  },
  statusFilterText: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  statusFilterTextActive: {
    fontWeight: "700",
    color: colors.onPrimary,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  activeDot: {
    backgroundColor: "#E6A51B",
  },
  gradedDot: {
    backgroundColor: colors.success,
  },
  courseFilterRow: {
    alignItems: "center",
    gap: 5,
    paddingVertical: 1,
  },
  courseChip: {
    minHeight: 23,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    gap: 4,
  },
  courseChipActive: {
    backgroundColor: colors.surfaceMidnight,
    borderColor: colors.surfaceMidnight,
  },
  courseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  osDot: {
    backgroundColor: "#F27E9D",
  },
  dbmsDot: {
    backgroundColor: colors.haloViolet,
  },
  dsaDot: {
    backgroundColor: "#F4B838",
  },
  courseText: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.inkSoft,
  },
  courseTextActive: {
    fontWeight: "700",
    color: colors.onPrimary,
  },
  sectionHeader: {
    marginTop: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 13,
    lineHeight: 17,
    color: colors.ink,
  },
  notesLink: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "600",
    color: colors.ink,
  },
  assignmentList: {
    gap: 8,
  },
  assignmentCard: {
    minHeight: 105,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    paddingHorizontal: 11,
    paddingTop: 9,
    paddingBottom: 8,
  },
  assignmentMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  courseInfo: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.ink,
  },
  assignmentStatus: {
    borderRadius: 9,
    backgroundColor: colors.labelPeach,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  gradedStatus: {
    backgroundColor: colors.labelMint,
  },
  assignmentStatusText: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.ink,
  },
  assignmentTitle: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    color: colors.ink,
  },
  submissionHeader: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  submissionLabel: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.inkSoft,
  },
  submissionCount: {
    fontSize: 8,
    lineHeight: 10,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  progressTrack: {
    height: 5,
    marginTop: 3,
    borderRadius: 3,
    backgroundColor: colors.field,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  progressFillGraded: {
    backgroundColor: colors.success,
  },
  assignmentFooter: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dueText: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkSoft,
  },
  marksText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "600",
    color: colors.ink,
  },
  emptyState: {
    minHeight: 100,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  emptyTitle: {
    fontFamily: fonts.serif,
    fontSize: 14,
    color: colors.ink,
  },
  emptyDescription: {
    fontSize: 9,
    color: colors.inkMuted,
  },
  pressed: {
    opacity: 0.75,
  },
});
