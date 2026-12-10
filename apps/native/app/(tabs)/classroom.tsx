import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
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

import {
  SUBJECT_THEME_STYLES,
  SubjectCard,
  type ClassroomSubject,
  type SubjectTheme,
} from "@/components/classroom/subject-card";
import { colors, fonts } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import { getStackedCardGroupStyle, getStackedCardStyle } from "@/utils/stacked-card";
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

function formatNotificationTime(isoString: string) {
  if (!isoString) return "Recently";
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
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
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<ClassroomListItem | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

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

  const requestedSemester = selectedSemester ?? studentAcademics.defaultSemester ?? undefined;

  const classroomQuery = useQuery(
    trpc.classroom.list.queryOptions(
      requestedSemester !== undefined ? { semester: requestedSemester } : undefined,
      {
        placeholderData: (previous) => previous,
        staleTime: 1000 * 60,
      },
    ),
  );

  const invalidateClassroom = () =>
    queryClient.invalidateQueries({ queryKey: trpc.classroom.list.queryKey() });

  const setActiveSemesterMutation = useMutation(
    trpc.classroom.setActiveSemester.mutationOptions({
      onSuccess: () => {
        invalidateClassroom();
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

  const markReadMutation = useMutation(
    trpc.classroom.markNotificationsRead.mutationOptions({
      onSuccess: () => {
        invalidateClassroom();
      },
    }),
  );

  const data = classroomQuery.data;
  const activeSemester =
    selectedSemester ?? studentAcademics.defaultSemester ?? data?.activeSemester ?? 7;
  const activeSemesterLabel = `Semester ${activeSemester}`;

  const beuSubjectsBySemester = useMemo(() => {
    const map = new Map<number, ClassroomListItem[]>();
    for (let sem = 1; sem <= 8; sem += 1) {
      map.set(sem, getBeuSubjectsForSemester(studentAcademics.branchSlug, sem));
    }
    return map;
  }, [studentAcademics.branchSlug]);

  const semesters = useMemo(() => {
    const backendCounts = new Map<number, number>(
      (data?.semesters ?? []).map((entry) => [entry.semester, entry.count]),
    );
    return Array.from({ length: 8 }, (_, index) => {
      const semNumber = index + 1;
      const beuCount = beuSubjectsBySemester.get(semNumber)?.length ?? 0;
      const backendCount = backendCounts.get(semNumber) ?? 0;
      return {
        semester: semNumber,
        label: `Semester ${semNumber}`,
        count: Math.max(beuCount, backendCount),
      };
    });
  }, [data?.semesters, beuSubjectsBySemester]);

  const subjects = useMemo(() => {
    const customSubjects: ClassroomListItem[] = (data?.subjects ?? []).filter(
      (subject) => subject.semester === activeSemester && !isLegacyMockSubject(subject),
    );
    const beuSubjects = beuSubjectsBySemester.get(activeSemester) ?? [];
    if (customSubjects.length === 0) return beuSubjects;

    const seenCodes = new Set(customSubjects.map((item) => normalizeCourseCode(item.code)));
    const seenTitles = new Set(customSubjects.map((item) => normalizeCourseTitle(item.name)));
    const merged: ClassroomListItem[] = [...customSubjects];

    for (const beuItem of beuSubjects) {
      const codeKey = normalizeCourseCode(beuItem.code);
      const titleKey = normalizeCourseTitle(beuItem.name);
      if ((codeKey && seenCodes.has(codeKey)) || (titleKey && seenTitles.has(titleKey))) {
        continue;
      }
      merged.push(beuItem);
    }
    return merged;
  }, [data?.subjects, activeSemester, beuSubjectsBySemester]);

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSubjects = normalizedQuery
    ? subjects.filter(
        (subject) =>
          subject.name.toLowerCase().includes(normalizedQuery) ||
          subject.code.toLowerCase().includes(normalizedQuery),
      )
    : subjects;

  const handleSelectSemester = (semesterNumber: number) => {
    setSelectedSemester(semesterNumber);
    setSearchQuery("");
    setSemesterDropdownOpen(false);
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

  const isInitialLoading = data === undefined && classroomQuery.isLoading;
  const isInitialError = data === undefined && Boolean(classroomQuery.error);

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
            onRefresh={() => classroomQuery.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: Math.max(insets.bottom, 24) + 12,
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

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Subject notifications"
              onPress={() => setNotificationsOpen(true)}
              hitSlop={8}
              style={({ pressed }) => [
                {
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                },
                pressed && { backgroundColor: colors.soft },
              ]}
            >
              <Ionicons name="notifications-outline" size={24} color={colors.ink} />
              {unreadCount > 0 ? (
                <View
                  style={{
                    position: "absolute",
                    top: 7,
                    right: 7,
                    width: 9,
                    height: 9,
                    borderRadius: 4.5,
                    backgroundColor: colors.green,
                    borderWidth: 1.5,
                    borderColor: colors.white,
                  }}
                />
              ) : null}
            </Pressable>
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

          {/* Non-blocking refresh error banner when stale data is displayed */}
          {data !== undefined && classroomQuery.error ? (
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
                Could not refresh subjects. Showing cached data.
              </Text>
              <Pressable onPress={() => classroomQuery.refetch()} hitSlop={8}>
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
                  {isInitialLoading ? "–" : filteredSubjects.length}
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
                  backgroundColor: colors.soft,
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

          {/* Subjects States: Loading -> Error -> Content / Empty */}
          {isInitialLoading ? (
            <View style={{ gap: 12 }}>
              {[0, 1, 2, 3].map((slot) => (
                <View
                  key={slot}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 14,
                    backgroundColor: colors.white,
                    borderRadius: 20,
                    borderCurve: "continuous",
                    borderWidth: 1,
                    borderColor: "#EFEFEF",
                    paddingHorizontal: 14,
                    paddingVertical: 14,
                  }}
                >
                  <View
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 14,
                      backgroundColor: "#F3F4F6",
                    }}
                  />
                  <View style={{ flex: 1, gap: 8 }}>
                    <View
                      style={{
                        height: 15,
                        width: "62%",
                        borderRadius: 6,
                        backgroundColor: "#F3F4F6",
                      }}
                    />
                    <View
                      style={{
                        height: 12,
                        width: "28%",
                        borderRadius: 6,
                        backgroundColor: "#F5F6F8",
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : isInitialError ? (
            <View
              style={{
                borderRadius: 20,
                borderCurve: "continuous",
                borderWidth: 1,
                borderColor: "#FEE4E2",
                backgroundColor: "#FEF3F2",
                padding: 24,
                alignItems: "center",
              }}
            >
              <Ionicons name="cloud-offline-outline" size={28} color="#B42318" />
              <Text
                style={{
                  marginTop: 10,
                  fontSize: 15,
                  fontWeight: "600",
                  color: "#B42318",
                }}
              >
                Unable to load subjects
              </Text>
              <Text
                selectable
                style={{
                  marginTop: 4,
                  fontSize: 13,
                  color: "#7A271A",
                  textAlign: "center",
                }}
              >
                {classroomQuery.error?.message || "Check your server connection and try again."}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => classroomQuery.refetch()}
                style={{
                  marginTop: 14,
                  borderRadius: 999,
                  backgroundColor: "#B42318",
                  paddingHorizontal: 18,
                  paddingVertical: 9,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.white }}>Retry</Text>
              </Pressable>
            </View>
          ) : filteredSubjects.length > 0 ? (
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
              borderColor: colors.border,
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

      {/* Notifications Modal */}
      <Modal
        visible={notificationsOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNotificationsOpen(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "rgba(23, 23, 23, 0.35)",
            justifyContent: "center",
            paddingHorizontal: 24,
          }}
          onPress={() => setNotificationsOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: "100%",
              maxWidth: 420,
              maxHeight: "75%",
              alignSelf: "center",
              backgroundColor: colors.white,
              borderRadius: 24,
              borderCurve: "continuous",
              padding: 20,
              gap: 14,
              boxShadow: "0 18px 40px rgba(23, 23, 23, 0.16)",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 17, fontWeight: "700", color: colors.ink }}>
                Subject Updates
              </Text>
              {unreadCount > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={markReadMutation.isPending}
                  onPress={() => markReadMutation.mutate()}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.primary }}>
                    {markReadMutation.isPending ? "Updating..." : "Mark all read"}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {notifications.length > 0 ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={getStackedCardGroupStyle()}>
                  {notifications.map((item, index) => (
                    <View
                      key={item.id}
                      style={{
                        ...getStackedCardStyle(index === 0, index === notifications.length - 1),
                        backgroundColor: item.read ? colors.soft : "#E7F8EE",
                        padding: 12,
                      }}
                    >
                      <Text style={{ fontSize: 13.5, fontWeight: "500", color: colors.ink }}>
                        {item.title}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: colors.muted, marginTop: 4 }}>
                        {formatNotificationTime(item.createdAt)}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            ) : (
              <Text style={{ fontSize: 13.5, color: colors.muted, paddingVertical: 8 }}>
                No subject updates yet.
              </Text>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={() => setNotificationsOpen(false)}
              style={{
                borderRadius: 14,
                borderCurve: "continuous",
                backgroundColor: colors.ink,
                paddingVertical: 12,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: "600", color: colors.white }}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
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
                  backgroundColor: colors.soft,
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
                    backgroundColor: colors.green,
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
                      backgroundColor: colors.soft,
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
                        backgroundColor: colors.soft,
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
                        backgroundColor: colors.soft,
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
                      backgroundColor: colors.soft,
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
                        backgroundColor: colors.soft,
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
                        backgroundColor: colors.soft,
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
                    backgroundColor: colors.soft,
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
