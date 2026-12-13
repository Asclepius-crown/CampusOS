import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FLOATING_TAB_BAR_HEIGHT } from "@/components/floating-tab-bar";

import {
  SUBJECT_THEME_STYLES,
  SubjectCard,
  type ClassroomSubject,
  type SubjectTheme,
} from "@/components/classroom/subject-card";
import { colors, fonts } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import {
  readClassroomCache,
  writeClassroomCache,
  type ClassroomCache,
} from "@/utils/classroom-storage";
import { getStackedCardGroupStyle } from "@/utils/stacked-card";
import {
  beuBranches,
  getBeuBranch,
  getBeuSemester,
  normalizeCourseCode,
  normalizeCourseTitle,
  resolveBeuCourses,
  resolveStudentAcademics,
  semesterSlugFromNumber,
  type BeuCourseCategory,
} from "@/lib/beu-syllabus";
import { queryClient, trpc } from "@/utils/trpc";

const THEME_OPTIONS = Object.keys(SUBJECT_THEME_STYLES) as SubjectTheme[];

const CATEGORY_THEME: Record<BeuCourseCategory, SubjectTheme> = {
  theory: "indigo",
  lab: "amber",
  elective: "rose",
};

const LEGACY_MOCK_SUBJECT_KEYS = new Set([
  "CS-701::compiler design",
  "CS-702::distributed systems",
  "CS-703::machine learning",
  "CS-704::software engineering",
]);

function isLegacyMockSubject(subject: Pick<ClassroomSubject, "code" | "name">) {
  return LEGACY_MOCK_SUBJECT_KEYS.has(
    `${normalizeCourseCode(subject.code)}::${normalizeCourseTitle(subject.name)}`,
  );
}

type ClassroomListItem = ClassroomSubject & {
  courseId?: string;
  branchSlug?: string;
  trackSlug?: string;
  isBeuCatalog?: boolean;
};

function getBeuSubjectsForSemester(
  branchSlug: string | null | undefined,
  semesterNumber: number,
): ClassroomListItem[] {
  const branch = getBeuBranch(branchSlug ?? undefined) ?? beuBranches[0];
  const track = branch?.tracks[0];
  const semester = track ? getBeuSemester(track, semesterSlugFromNumber(semesterNumber)) : null;
  if (!semester) return [];

  return resolveBeuCourses(semester).map((entry) => ({
    id: `beu-${entry.branch.slug}-${entry.semester.slug}-${entry.id}`,
    semester: semesterNumber,
    code: entry.course.code,
    name: entry.course.title,
    faculty: `${entry.branch.name} · BEU`,
    credits: entry.credits ?? 3,
    schedule: entry.semester.name,
    room: entry.track.name,
    theme: CATEGORY_THEME[entry.course.category] ?? "indigo",
    courseId: entry.id,
    branchSlug: entry.branch.slug,
    trackSlug: entry.track.slug,
    isBeuCatalog: true,
  }));
}

export default function ClassroomScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: session } = authClient.useSession();

  const studentAcademics = useMemo(
    () => resolveStudentAcademics(session?.user?.rollNo, session?.user?.branch),
    [session?.user?.rollNo, session?.user?.branch],
  );

  const [selectedSemester, setSelectedSemester] = useState<number | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState("");
  const [semesterDropdownOpen, setSemesterDropdownOpen] = useState(false);
  const [dropdownAnchor, setDropdownAnchor] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const semesterButtonRef = useRef<View>(null);
  const [selectedSubject, setSelectedSubject] = useState<ClassroomListItem | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [cachedClassroom, setCachedClassroom] = useState<ClassroomCache | null>(null);
  const [manualRefreshError, setManualRefreshError] = useState(false);
  const selectedSemesterRef = useRef<number | undefined>(undefined);
  const previousSemesterRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    selectedSemesterRef.current = selectedSemester;
  }, [selectedSemester]);

  // Add Subject draft state (preserved on error per offline/save guidelines)
  const [draftName, setDraftName] = useState("");
  const [draftCode, setDraftCode] = useState("");
  const [draftFaculty, setDraftFaculty] = useState("");
  const [draftRoom, setDraftRoom] = useState("");
  const [draftSchedule, setDraftSchedule] = useState("");
  const [draftCredits, setDraftCredits] = useState("4");
  const [draftTheme, setDraftTheme] = useState<SubjectTheme>("indigo");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const ownerKey = session?.user?.id ?? "default";

  useEffect(() => {
    let active = true;
    readClassroomCache(ownerKey).then((loaded) => {
      if (active) {
        setCachedClassroom(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, [ownerKey]);

  const requestedSemester =
    selectedSemester ?? studentAcademics.defaultSemester ?? cachedClassroom?.activeSemester;

  const classroomQuery = useQuery(
    trpc.classroom.list.queryOptions(
      requestedSemester !== undefined ? { semester: requestedSemester } : undefined,
      {
        placeholderData: (previous) => previous,
        staleTime: 1000 * 60,
        retry: false,
      },
    ),
  );

  useEffect(() => {
    const serverData = classroomQuery.data;
    if (!serverData) return;

    setManualRefreshError(false);
    const next: ClassroomCache = {
      activeSemester: selectedSemesterRef.current ?? serverData.activeSemester,
      subjectsBySemester: {
        ...cachedClassroom?.subjectsBySemester,
        [String(serverData.activeSemester)]: serverData.subjects,
      },
      semesterCounts: Object.fromEntries(
        serverData.semesters.map((entry) => [String(entry.semester), entry.count]),
      ),
    };
    setCachedClassroom(next);
    void writeClassroomCache(ownerKey, next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classroomQuery.data, ownerKey]);

  const invalidateClassroom = () =>
    queryClient.invalidateQueries({ queryKey: trpc.classroom.list.queryKey() });

  const setActiveSemesterMutation = useMutation(
    trpc.classroom.setActiveSemester.mutationOptions({
      onSuccess: () => {
        invalidateClassroom();
      },
      onError: () => {
        setSelectedSemester(previousSemesterRef.current);
      },
    }),
  );

  const createSubjectMutation = useMutation(
    trpc.classroom.createSubject.mutationOptions({
      onSuccess: () => {
        setDraftName("");
        setDraftCode("");
        setDraftFaculty("");
        setDraftRoom("");
        setDraftSchedule("");
        setDraftCredits("4");
        setDraftTheme("indigo");
        setFormError(null);
        setAddModalOpen(false);
        invalidateClassroom();
      },
      onError: (err) => {
        setFormError(err.message || "Could not save subject. Please try again.");
      },
    }),
  );

  const deleteSubjectMutation = useMutation(
    trpc.classroom.deleteSubject.mutationOptions({
      onSuccess: () => {
        setDeleteError(null);
        setSelectedSubject(null);
        invalidateClassroom();
      },
      onError: (err) => {
        setDeleteError(err.message || "Could not remove subject. Please try again.");
      },
    }),
  );

  const data = classroomQuery.data;
  const activeSemester =
    selectedSemester ??
    studentAcademics.defaultSemester ??
    data?.activeSemester ??
    cachedClassroom?.activeSemester ??
    7;
  const activeSemesterLabel = `Semester ${activeSemester}`;

  const activeBeuSubjects = useMemo(
    () => getBeuSubjectsForSemester(studentAcademics.branchSlug, activeSemester),
    [studentAcademics.branchSlug, activeSemester],
  );

  const semesters = useMemo(() => {
    const branch = getBeuBranch(studentAcademics.branchSlug ?? undefined) ?? beuBranches[0];
    const track = branch?.tracks[0];
    const backendCounts = new Map<number, number>(
      data?.semesters
        ? data.semesters.map((entry) => [entry.semester, entry.count])
        : Object.entries(cachedClassroom?.semesterCounts ?? {}).map(([sem, count]) => [
            Number(sem),
            count,
          ]),
    );
    return Array.from({ length: 8 }, (_, index) => {
      const semNumber = index + 1;
      const semObj = track ? getBeuSemester(track, semesterSlugFromNumber(semNumber)) : null;
      const beuCount = semObj?.courses.length ?? 0;
      const backendCount = backendCounts.get(semNumber) ?? 0;
      return {
        semester: semNumber,
        label: `Semester ${semNumber}`,
        count: Math.max(beuCount, backendCount),
      };
    });
  }, [data?.semesters, cachedClassroom?.semesterCounts, studentAcademics.branchSlug]);

  const subjects = useMemo(() => {
    const rawCustomSubjects =
      data && data.activeSemester === activeSemester
        ? data.subjects
        : (cachedClassroom?.subjectsBySemester[String(activeSemester)] ?? []);
    const customSubjects: ClassroomListItem[] = rawCustomSubjects.filter(
      (subject) => subject.semester === activeSemester && !isLegacyMockSubject(subject),
    );
    if (customSubjects.length === 0) return activeBeuSubjects;

    const seenCodes = new Set(customSubjects.map((item) => normalizeCourseCode(item.code)));
    const seenTitles = new Set(customSubjects.map((item) => normalizeCourseTitle(item.name)));
    const merged: ClassroomListItem[] = [...customSubjects];

    for (const beuItem of activeBeuSubjects) {
      const codeKey = normalizeCourseCode(beuItem.code);
      const titleKey = normalizeCourseTitle(beuItem.name);
      if ((codeKey && seenCodes.has(codeKey)) || (titleKey && seenTitles.has(titleKey))) {
        continue;
      }
      merged.push(beuItem);
    }
    return merged;
  }, [data, cachedClassroom?.subjectsBySemester, activeSemester, activeBeuSubjects]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSubjects = normalizedQuery
    ? subjects.filter(
        (subject) =>
          subject.name.toLowerCase().includes(normalizedQuery) ||
          subject.code.toLowerCase().includes(normalizedQuery),
      )
    : subjects;

  const handleSelectSemester = (semesterNumber: number) => {
    previousSemesterRef.current = selectedSemester;
    setSelectedSemester(semesterNumber);
    setSearchQuery("");
    setSemesterDropdownOpen(false);
    const next: ClassroomCache = {
      activeSemester: semesterNumber,
      subjectsBySemester: cachedClassroom?.subjectsBySemester ?? {},
      semesterCounts: cachedClassroom?.semesterCounts ?? {},
    };
    setCachedClassroom(next);
    void writeClassroomCache(ownerKey, next);
    setActiveSemesterMutation.mutate({ semester: semesterNumber });
  };

  const handleCreateSubject = () => {
    if (createSubjectMutation.isPending) return;
    const name = draftName.trim();
    const code = draftCode.trim();
    if (!name) {
      setFormError("Subject name is required.");
      return;
    }
    if (!code) {
      setFormError("Subject code is required.");
      return;
    }
    const parsedCredits = Number.parseInt(draftCredits, 10);
    const credits = Number.isFinite(parsedCredits) ? Math.min(12, Math.max(1, parsedCredits)) : 3;

    setFormError(null);
    createSubjectMutation.mutate({
      semester: activeSemester,
      name,
      code,
      faculty: draftFaculty.trim(),
      room: draftRoom.trim(),
      schedule: draftSchedule.trim(),
      credits,
      theme: draftTheme,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={classroomQuery.isRefetching}
            onRefresh={async () => {
              const result = await classroomQuery.refetch();
              setManualRefreshError(result.isError);
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: Math.max(insets.bottom, 24) + FLOATING_TAB_BAR_HEIGHT,
          paddingHorizontal: Math.max(insets.left, insets.right, 20),
        }}
      >
        <View style={{ width: "100%", maxWidth: 520, alignSelf: "center" }}>
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <View
                style={{
                  alignSelf: "flex-start",
                  backgroundColor: colors.labelMint,
                  borderRadius: 9999,
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                  marginBottom: 10,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "600",
                    letterSpacing: 0.8,
                    color: colors.inkMuted,
                    textTransform: "uppercase",
                  }}
                >
                  Subjects
                </Text>
              </View>
              <Text
                accessibilityRole="header"
                style={{
                  fontFamily: fonts.serif,
                  fontSize: 32,
                  lineHeight: 38,
                  fontWeight: "500",
                  letterSpacing: -0.8,
                  color: colors.ink,
                }}
              >
                My Subjects
              </Text>
              <Text
                style={{
                  marginTop: 4,
                  fontSize: 14,
                  color: colors.inkMuted,
                }}
              >
                Your semester subjects in one place.
              </Text>
            </View>
          </View>

          {/* Semester Selector */}
          <View ref={semesterButtonRef} collapsable={false} style={{ marginTop: 18 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: semesterDropdownOpen }}
              accessibilityLabel={`Selected semester: ${activeSemesterLabel}. Tap to change semester.`}
              onPress={() => {
                if (semesterDropdownOpen) {
                  setSemesterDropdownOpen(false);
                  return;
                }
                if (semesterButtonRef.current) {
                  semesterButtonRef.current.measureInWindow((x, y, width, height) => {
                    if (width > 0) {
                      setDropdownAnchor({ top: y + height + 6, left: x, width });
                    }
                    setSemesterDropdownOpen(true);
                  });
                } else {
                  setSemesterDropdownOpen(true);
                }
              }}
              style={({ pressed }) => [
                {
                  height: 48,
                  borderRadius: 14,
                  borderCurve: "continuous",
                  borderWidth: 1,
                  borderColor: semesterDropdownOpen ? colors.primary : colors.hairline,
                  backgroundColor: colors.white,
                  paddingHorizontal: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                },
                pressed && { backgroundColor: "#FAFAFA" },
              ]}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <MaterialCommunityIcons
                  name="calendar-check-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: colors.ink,
                  }}
                >
                  {activeSemesterLabel}
                </Text>
              </View>
              <Ionicons
                name={semesterDropdownOpen ? "chevron-up" : "chevron-down"}
                size={18}
                color="#374151"
              />
            </Pressable>
          </View>

          {/* Search Input */}
          <View
            style={{
              marginTop: 14,
              height: 46,
              borderRadius: 14,
              borderCurve: "continuous",
              backgroundColor: "#F5F6F8",
              paddingHorizontal: 14,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Ionicons name="search-outline" size={18} color="#6B7280" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search subjects..."
              placeholderTextColor={colors.muted}
              returnKeyType="search"
              autoCorrect={false}
              style={{
                flex: 1,
                fontSize: 14,
                color: colors.ink,
                paddingVertical: 0,
              }}
            />
            {searchQuery.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setSearchQuery("")}
                hitSlop={8}
              >
                <Ionicons name="close-circle" size={18} color={colors.muted} />
              </Pressable>
            ) : null}
          </View>

          {/* Non-blocking notice only when a manual refresh fails */}
          {manualRefreshError ? (
            <View
              style={{
                marginTop: 14,
                borderRadius: 14,
                borderCurve: "continuous",
                backgroundColor: "#FEF2F2",
                paddingHorizontal: 12,
                paddingVertical: 10,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <Text selectable style={{ flex: 1, fontSize: 12.5, color: "#B42318" }}>
                Offline mode. Showing saved and syllabus subjects.
              </Text>
              <Pressable
                onPress={async () => {
                  const result = await classroomQuery.refetch();
                  setManualRefreshError(result.isError);
                }}
                hitSlop={8}
              >
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: "#B42318" }}>Retry</Text>
              </Pressable>
            </View>
          ) : null}

          {/* My Subjects Heading */}
          <View
            style={{
              marginTop: 22,
              marginBottom: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Text
                accessibilityRole="header"
                style={{
                  fontSize: 18,
                  fontWeight: "700",
                  color: colors.ink,
                  letterSpacing: -0.4,
                }}
              >
                My Subjects
              </Text>
              <View
                style={{
                  borderRadius: 999,
                  backgroundColor: "#E7F8EE",
                  paddingHorizontal: 9,
                  paddingVertical: 2,
                  minWidth: 26,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: colors.ink,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {filteredSubjects.length}
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add subject"
              onPress={() => {
                setFormError(null);
                setAddModalOpen(true);
              }}
              hitSlop={6}
              style={({ pressed }) => [
                {
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  borderRadius: 999,
                  backgroundColor: colors.canvas,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Ionicons name="add" size={16} color={colors.ink} />
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>Add</Text>
            </Pressable>
          </View>

          {/* Subjects List / Empty */}
          {filteredSubjects.length > 0 ? (
            <View
              style={{
                ...getStackedCardGroupStyle(),
                borderWidth: 1,
                borderColor: colors.hairline,
              }}
            >
              {filteredSubjects.map((subject, index) => (
                <SubjectCard
                  key={subject.id}
                  subject={subject}
                  isFirst={index === 0}
                  isLast={index === filteredSubjects.length - 1}
                  onPress={() => {
                    setDeleteError(null);
                    router.push({
                      pathname: "/subject-details",
                      params: {
                        courseId: subject.courseId,
                        name: subject.name,
                        code: subject.code,
                        faculty: subject.faculty,
                        semester: String(subject.semester),
                        branch: subject.branchSlug,
                        track: subject.trackSlug,
                      },
                    });
                  }}
                  onLongPress={() => {
                    setDeleteError(null);
                    setSelectedSubject(subject);
                  }}
                />
              ))}
            </View>
          ) : normalizedQuery ? (
            <View
              style={{
                borderRadius: 20,
                borderCurve: "continuous",
                borderWidth: 1,
                borderColor: "#EFEFEF",
                backgroundColor: "#FAFAFA",
                padding: 24,
                alignItems: "center",
              }}
            >
              <Ionicons name="search-outline" size={28} color={colors.muted} />
              <Text
                style={{
                  marginTop: 10,
                  fontSize: 15,
                  fontWeight: "600",
                  color: colors.ink,
                }}
              >
                No subjects match "{searchQuery.trim()}"
              </Text>
              <Text
                style={{
                  marginTop: 4,
                  fontSize: 13,
                  color: colors.muted,
                  textAlign: "center",
                }}
              >
                Try searching by subject name or code.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSearchQuery("")}
                style={{
                  marginTop: 14,
                  borderRadius: 999,
                  backgroundColor: "#E7F8EE",
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.primary }}>
                  Clear search
                </Text>
              </Pressable>
            </View>
          ) : (
            <View
              style={{
                borderRadius: 20,
                borderCurve: "continuous",
                borderWidth: 1,
                borderColor: "#EFEFEF",
                backgroundColor: "#FAFAFA",
                padding: 24,
                alignItems: "center",
              }}
            >
              <Ionicons name="book-outline" size={28} color={colors.muted} />
              <Text
                style={{
                  marginTop: 10,
                  fontSize: 15,
                  fontWeight: "600",
                  color: colors.ink,
                }}
              >
                No subjects in {activeSemesterLabel}
              </Text>
              <Text
                style={{
                  marginTop: 4,
                  fontSize: 13,
                  color: colors.muted,
                  textAlign: "center",
                }}
              >
                Add a subject to start organizing this semester.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setFormError(null);
                  setAddModalOpen(true);
                }}
                style={{
                  marginTop: 14,
                  borderRadius: 999,
                  backgroundColor: "#E7F8EE",
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.primary }}>
                  Add Subject
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating Semester Dropdown Modal */}
      <Modal
        visible={semesterDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSemesterDropdownOpen(false)}
      >
        <View style={{ flex: 1 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close semester dropdown"
            onPress={() => setSemesterDropdownOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={{
              position: "absolute",
              top: dropdownAnchor?.top ?? insets.top + 132,
              left: dropdownAnchor?.left ?? 20,
              width: dropdownAnchor?.width,
              right: dropdownAnchor?.width ? undefined : 20,
              maxHeight: 280,
              borderRadius: 16,
              borderCurve: "continuous",
              borderWidth: 1,
              borderColor: colors.hairline,
              backgroundColor: colors.white,
              padding: 8,
              elevation: 10,
              boxShadow: "0 12px 28px rgba(23, 23, 23, 0.16)",
            }}
          >
            <ScrollView
              showsVerticalScrollIndicator
              bounces={false}
              contentContainerStyle={{ gap: 4 }}
            >
              {semesters.map((semester) => {
                const isSelected = semester.semester === activeSemester;
                return (
                  <Pressable
                    key={semester.semester}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => handleSelectSemester(semester.semester)}
                    style={({ pressed }) => [
                      {
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        borderRadius: 12,
                        borderCurve: "continuous",
                        backgroundColor: isSelected ? colors.chipFill : "transparent",
                      },
                      pressed && !isSelected && { backgroundColor: "#F5F6F8" },
                    ]}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <Text
                        style={{
                          fontSize: 14.5,
                          fontWeight: isSelected ? "700" : "500",
                          color: isSelected ? colors.primary : colors.ink,
                        }}
                      >
                        {semester.label}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.muted }}>
                        {semester.count} {semester.count === 1 ? "subject" : "subjects"}
                      </Text>
                    </View>
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Subject Details Modal */}
      <Modal
        visible={selectedSubject !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedSubject(null)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "rgba(23, 23, 23, 0.35)",
            justifyContent: "center",
            paddingHorizontal: 24,
          }}
          onPress={() => setSelectedSubject(null)}
        >
          {selectedSubject ? (
            <Pressable
              onPress={() => {}}
              style={{
                width: "100%",
                maxWidth: 420,
                alignSelf: "center",
                backgroundColor: colors.white,
                borderRadius: 24,
                borderCurve: "continuous",
                padding: 20,
                gap: 16,
                boxShadow: "0 18px 40px rgba(23, 23, 23, 0.16)",
              }}
            >
              {(() => {
                const themeStyle =
                  SUBJECT_THEME_STYLES[selectedSubject.theme] ?? SUBJECT_THEME_STYLES.indigo;
                return (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                    <View
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 14,
                        borderCurve: "continuous",
                        backgroundColor: themeStyle.iconBg,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <MaterialCommunityIcons
                        name={themeStyle.icon}
                        size={26}
                        color={themeStyle.iconColor}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 18, fontWeight: "700", color: colors.ink }}>
                        {selectedSubject.name}
                      </Text>
                      <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>
                        {selectedSubject.code} · {selectedSubject.credits} Credits
                      </Text>
                    </View>
                  </View>
                );
              })()}

              <View
                style={{
                  borderRadius: 16,
                  borderCurve: "continuous",
                  backgroundColor: colors.canvas,
                  padding: 14,
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ionicons name="person-outline" size={16} color={colors.muted} />
                  <Text selectable style={{ fontSize: 13.5, color: colors.ink }}>
                    {selectedSubject.faculty || "Faculty TBD"}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ionicons name="time-outline" size={16} color={colors.muted} />
                  <Text selectable style={{ fontSize: 13.5, color: colors.ink }}>
                    {selectedSubject.schedule || "Schedule TBD"}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ionicons name="location-outline" size={16} color={colors.muted} />
                  <Text selectable style={{ fontSize: 13.5, color: colors.ink }}>
                    {selectedSubject.room || "Room TBD"}
                  </Text>
                </View>
              </View>

              {deleteError ? (
                <Text selectable style={{ fontSize: 12.5, color: "#B42318" }}>
                  {deleteError}
                </Text>
              ) : null}

              <View style={{ flexDirection: "row", gap: 10 }}>
                {!selectedSubject.isBeuCatalog ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={deleteSubjectMutation.isPending}
                    onPress={() => deleteSubjectMutation.mutate({ id: selectedSubject.id })}
                    style={{
                      flex: 1,
                      borderRadius: 14,
                      borderCurve: "continuous",
                      backgroundColor: "#FEF2F2",
                      paddingVertical: 12,
                      alignItems: "center",
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: "600", color: "#B42318" }}>
                      {deleteSubjectMutation.isPending ? "Removing..." : "Remove"}
                    </Text>
                  </Pressable>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSelectedSubject(null)}
                  style={{
                    flex: 1,
                    borderRadius: 14,
                    borderCurve: "continuous",
                    backgroundColor: colors.primary,
                    paddingVertical: 12,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "600", color: colors.white }}>Done</Text>
                </Pressable>
              </View>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>

      {/* Add Subject Modal */}
      <Modal
        visible={addModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!createSubjectMutation.isPending) setAddModalOpen(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <Pressable
            style={{
              flex: 1,
              backgroundColor: "rgba(23, 23, 23, 0.35)",
              justifyContent: "center",
              paddingHorizontal: 20,
              paddingTop: insets.top + 12,
              paddingBottom: insets.bottom + 12,
            }}
            onPress={() => {
              if (!createSubjectMutation.isPending) setAddModalOpen(false);
            }}
          >
            <Pressable
              onPress={() => {}}
              style={{
                width: "100%",
                maxWidth: 420,
                maxHeight: "85%",
                alignSelf: "center",
                backgroundColor: colors.white,
                borderRadius: 24,
                borderCurve: "continuous",
                padding: 20,
                gap: 14,
                boxShadow: "0 18px 40px rgba(23, 23, 23, 0.16)",
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: "700", color: colors.ink }}>
                Add Subject · {activeSemesterLabel}
              </Text>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: 12 }}
              >
                <View style={{ gap: 6 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>
                    Subject Name *
                  </Text>
                  <TextInput
                    value={draftName}
                    onChangeText={(value) => {
                      setDraftName(value);
                      setFormError(null);
                    }}
                    placeholder="e.g. Computer Networks"
                    placeholderTextColor={colors.muted}
                    style={{
                      height: 44,
                      borderRadius: 12,
                      backgroundColor: colors.canvas,
                      paddingHorizontal: 12,
                      fontSize: 14,
                      color: colors.ink,
                    }}
                  />
                </View>

                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1.4, gap: 6 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>
                      Course Code *
                    </Text>
                    <TextInput
                      value={draftCode}
                      onChangeText={(value) => {
                        setDraftCode(value);
                        setFormError(null);
                      }}
                      placeholder="e.g. CS-705"
                      autoCapitalize="characters"
                      placeholderTextColor={colors.muted}
                      style={{
                        height: 44,
                        borderRadius: 12,
                        backgroundColor: colors.canvas,
                        paddingHorizontal: 12,
                        fontSize: 14,
                        color: colors.ink,
                      }}
                    />
                  </View>

                  <View style={{ flex: 0.8, gap: 6 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>
                      Credits
                    </Text>
                    <TextInput
                      value={draftCredits}
                      onChangeText={setDraftCredits}
                      keyboardType="number-pad"
                      placeholder="4"
                      placeholderTextColor={colors.muted}
                      style={{
                        height: 44,
                        borderRadius: 12,
                        backgroundColor: colors.canvas,
                        paddingHorizontal: 12,
                        fontSize: 14,
                        color: colors.ink,
                      }}
                    />
                  </View>
                </View>

                <View style={{ gap: 6 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>
                    Faculty
                  </Text>
                  <TextInput
                    value={draftFaculty}
                    onChangeText={setDraftFaculty}
                    placeholder="e.g. Dr. Anjali Singh"
                    placeholderTextColor={colors.muted}
                    style={{
                      height: 44,
                      borderRadius: 12,
                      backgroundColor: colors.canvas,
                      paddingHorizontal: 12,
                      fontSize: 14,
                      color: colors.ink,
                    }}
                  />
                </View>

                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>
                      Schedule
                    </Text>
                    <TextInput
                      value={draftSchedule}
                      onChangeText={setDraftSchedule}
                      placeholder="Mon, Wed · 10 AM"
                      placeholderTextColor={colors.muted}
                      style={{
                        height: 44,
                        borderRadius: 12,
                        backgroundColor: colors.canvas,
                        paddingHorizontal: 12,
                        fontSize: 14,
                        color: colors.ink,
                      }}
                    />
                  </View>

                  <View style={{ flex: 0.9, gap: 6 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>
                      Room
                    </Text>
                    <TextInput
                      value={draftRoom}
                      onChangeText={setDraftRoom}
                      placeholder="Room 304"
                      placeholderTextColor={colors.muted}
                      style={{
                        height: 44,
                        borderRadius: 12,
                        backgroundColor: colors.canvas,
                        paddingHorizontal: 12,
                        fontSize: 14,
                        color: colors.ink,
                      }}
                    />
                  </View>
                </View>

                <View style={{ gap: 8 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>
                    Icon & Accent
                  </Text>
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    {THEME_OPTIONS.map((themeKey) => {
                      const style = SUBJECT_THEME_STYLES[themeKey];
                      const selected = draftTheme === themeKey;
                      return (
                        <Pressable
                          key={themeKey}
                          accessibilityRole="button"
                          onPress={() => setDraftTheme(themeKey)}
                          style={{
                            flex: 1,
                            height: 48,
                            borderRadius: 14,
                            borderCurve: "continuous",
                            backgroundColor: style.iconBg,
                            borderWidth: selected ? 2 : 1,
                            borderColor: selected ? style.iconColor : "transparent",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <MaterialCommunityIcons
                            name={style.icon}
                            size={22}
                            color={style.iconColor}
                          />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {formError ? (
                  <Text selectable style={{ fontSize: 12.5, color: "#B42318" }}>
                    {formError}
                  </Text>
                ) : null}
              </ScrollView>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <Pressable
                  accessibilityRole="button"
                  disabled={createSubjectMutation.isPending}
                  onPress={() => setAddModalOpen(false)}
                  style={{
                    flex: 1,
                    borderRadius: 24,
                    borderCurve: "continuous",
                    backgroundColor: colors.canvas,
                    paddingVertical: 12,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "600", color: colors.ink }}>Cancel</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  disabled={createSubjectMutation.isPending}
                  onPress={handleCreateSubject}
                  style={{
                    flex: 1,
                    borderRadius: 24,
                    borderCurve: "continuous",
                    backgroundColor: colors.primary,
                    paddingVertical: 12,
                    alignItems: "center",
                    flexDirection: "row",
                    justifyContent: "center",
                    gap: 6,
                    opacity: createSubjectMutation.isPending ? 0.7 : 1,
                  }}
                >
                  {createSubjectMutation.isPending ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : null}
                  <Text style={{ fontSize: 14, fontWeight: "600", color: colors.white }}>
                    {createSubjectMutation.isPending ? "Saving..." : "Save Subject"}
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
