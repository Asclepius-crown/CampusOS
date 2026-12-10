import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import { getStackedCardGroupStyle, getStackedCardStyle } from "@/utils/stacked-card";
import {
  beuBranches,
  findBeuCourse,
  formatBeuCourseContext,
  getBeuBranch,
  getBeuSemester,
  getBeuTrack,
  resolveBeuCourses,
  resolveStudentAcademics,
  searchBeuCourses,
  semesterSlugFromNumber,
  type BeuCourseCategory,
  type BeuResolvedCourse,
  type BeuUnit,
} from "@/lib/beu-syllabus";

const syllabusGreen = colors.primary;
const syllabusGreenDark = colors.ink;
const syllabusGreenSoft = colors.labelMint;
const syllabusBorder = colors.hairline;
const syllabusMuted = colors.inkMuted;

const CATEGORY_META: Record<
  BeuCourseCategory,
  {
    label: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    color: string;
    background: string;
  }
> = {
  theory: {
    label: "Theory",
    icon: "book-open-variant",
    color: colors.ink,
    background: colors.labelSky,
  },
  lab: {
    label: "Laboratory",
    icon: "flask-outline",
    color: colors.ink,
    background: colors.labelPeach,
  },
  elective: {
    label: "Elective",
    icon: "shape-outline",
    color: colors.ink,
    background: colors.labelMint,
  },
};

function paramValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: active ? syllabusGreen : syllabusBorder,
        backgroundColor: active ? syllabusGreen : colors.white,
      }}
    >
      <Text
        style={{
          fontSize: 12.5,
          fontWeight: "700",
          color: active ? colors.white : colors.ink,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function SyllabusScreen() {
  const { data: session } = authClient.useSession();
  const params = useLocalSearchParams<{
    courseId?: string;
    name?: string;
    code?: string;
    semester?: string;
    branch?: string;
    track?: string;
  }>();

  const courseId = paramValue(params.courseId);
  const name = paramValue(params.name);
  const code = paramValue(params.code);
  const semesterParam = paramValue(params.semester);
  const insets = useSafeAreaInsets();
  const branchParam = paramValue(params.branch);
  const trackParam = paramValue(params.track);

  const studentAcademics = useMemo(
    () => resolveStudentAcademics(session?.user?.rollNo, session?.user?.branch),
    [session?.user?.rollNo, session?.user?.branch],
  );

  const parsedSemesterParam = semesterParam ? Number.parseInt(semesterParam, 10) : undefined;
  const effectiveSemester =
    parsedSemesterParam !== undefined && Number.isFinite(parsedSemesterParam)
      ? parsedSemesterParam
      : (studentAcademics.defaultSemester ?? undefined);
  const effectiveBranchSlug = branchParam ?? studentAcademics.branchSlug ?? undefined;

  const [selectedCourseId, setSelectedCourseId] = useState<string | undefined>(undefined);
  const [browsing, setBrowsing] = useState(false);

  const activeCourseId = selectedCourseId ?? courseId;

  const match = useMemo(() => {
    if (selectedCourseId) {
      return findBeuCourse({ courseId: selectedCourseId });
    }
    return findBeuCourse({
      courseId: activeCourseId,
      name,
      code,
      semester: effectiveSemester,
      branchSlug: effectiveBranchSlug,
      trackSlug: trackParam,
    });
  }, [
    selectedCourseId,
    activeCourseId,
    name,
    code,
    effectiveSemester,
    effectiveBranchSlug,
    trackParam,
  ]);

  const [branchOverride, setBranchOverride] = useState<string | undefined>(undefined);
  const [trackOverride, setTrackOverride] = useState<string | undefined>(undefined);
  const [semesterOverride, setSemesterOverride] = useState<string | undefined>(undefined);
  const [query, setQuery] = useState("");

  const [expandedUnits, setExpandedUnits] = useState<number[]>([0]);
  const [selectedOption, setSelectedOption] = useState(0);

  const defaultBranchSlug = effectiveBranchSlug ?? beuBranches[0]?.slug ?? "";
  const branch = getBeuBranch(branchOverride ?? defaultBranchSlug) ?? beuBranches[0];
  const track = branch
    ? (getBeuTrack(branch, trackOverride ?? trackParam) ?? branch.tracks[0])
    : undefined;
  const defaultSemesterSlug =
    effectiveSemester !== undefined ? semesterSlugFromNumber(effectiveSemester) : undefined;
  const semester = track
    ? (getBeuSemester(track, semesterOverride ?? defaultSemesterSlug) ?? track.semesters[0])
    : undefined;

  const normalizedQuery = query.trim();
  const catalogCourses = useMemo(() => {
    if (!semester) return [];
    if (normalizedQuery) return searchBeuCourses(normalizedQuery, 60);
    return resolveBeuCourses(semester);
  }, [normalizedQuery, semester]);

  const showBrowser = browsing || !match;

  const electiveOptions = match?.course.electiveOptions ?? [];
  const activeOption = electiveOptions[selectedOption];
  const units: BeuUnit[] = activeOption?.units ?? match?.course.units ?? [];

  const toggleUnit = (index: number) => {
    setExpandedUnits((current) =>
      current.includes(index)
        ? current.filter((unitIndex) => unitIndex !== index)
        : [...current, index],
    );
  };

  const openCatalogCourse = (entry: BeuResolvedCourse) => {
    setSelectedCourseId(entry.id);
    setSelectedOption(0);
    setExpandedUnits([0]);
    setBrowsing(false);
  };

  if (showBrowser) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.canvas }}
        contentContainerStyle={{
          paddingHorizontal: Math.max(insets.left, insets.right, 18),
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom, 24) + 12,
          gap: 16,
          width: "100%",
          maxWidth: 560,
          alignSelf: "center",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 14,
            padding: 14,
            borderRadius: 16,
            borderCurve: "continuous",
            backgroundColor: syllabusGreenSoft,
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              borderCurve: "continuous",
              backgroundColor: "#C9EBD6",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialCommunityIcons name="bookshelf" size={24} color={syllabusGreen} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: colors.ink }}>Syllabus</Text>
            <Text style={{ marginTop: 2, fontSize: 12.5, color: syllabusMuted }}>
              Official Bihar Engineering University catalogue
            </Text>
          </View>
          {match ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to selected course"
              onPress={() => setBrowsing(false)}
              style={{
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: colors.white,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: syllabusGreenDark }}>
                Done
              </Text>
            </Pressable>
          ) : null}
        </View>

        {!match && (name || code) ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: syllabusBorder,
              backgroundColor: "#F7F9F8",
            }}
          >
            <Ionicons name="information-circle-outline" size={18} color={syllabusMuted} />
            <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 18, color: syllabusMuted }}>
              Could not auto-match &ldquo;{name || code}&rdquo;. Pick a course below or search the
              BEU syllabus.
            </Text>
          </View>
        ) : null}

        <View
          style={{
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
            value={query}
            onChangeText={setQuery}
            placeholder="Search all BEU courses..."
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            autoCorrect={false}
            style={{ flex: 1, fontSize: 14, color: colors.ink, paddingVertical: 0 }}
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setQuery("")}
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        {normalizedQuery.length === 0 ? (
          <View style={{ gap: 14 }}>
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "800", color: colors.muted }}>BRANCH</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
              >
                {beuBranches.map((item) => (
                  <Chip
                    key={item.slug}
                    label={item.name}
                    active={item.slug === branch?.slug}
                    onPress={() => {
                      setBranchOverride(item.slug);
                      setTrackOverride(undefined);
                      setSemesterOverride(undefined);
                    }}
                  />
                ))}
              </ScrollView>
            </View>

            {branch && branch.tracks.length > 1 ? (
              <View style={{ gap: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: "800", color: colors.muted }}>TRACK</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
                >
                  {branch.tracks.map((item) => (
                    <Chip
                      key={item.slug}
                      label={item.name}
                      active={item.slug === track?.slug}
                      onPress={() => {
                        setTrackOverride(item.slug);
                        setSemesterOverride(undefined);
                      }}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {track ? (
              <View style={{ gap: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: "800", color: colors.muted }}>
                  SEMESTER
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
                >
                  {track.semesters.map((item) => (
                    <Chip
                      key={item.slug}
                      label={item.name.replace(" Semester", " Sem")}
                      active={item.slug === semester?.slug}
                      onPress={() => setSemesterOverride(item.slug)}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </View>
        ) : null}

        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <Text style={{ fontSize: 18, fontWeight: "800", color: colors.ink }}>
            {normalizedQuery ? "Search results" : (semester?.name ?? "Courses")}
          </Text>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: syllabusGreenSoft,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: syllabusGreenDark }}>
              {catalogCourses.length} {catalogCourses.length === 1 ? "course" : "courses"}
            </Text>
          </View>
        </View>

        {catalogCourses.length > 0 ? (
          <View
            style={{
              ...getStackedCardGroupStyle(),
              borderWidth: 1,
              borderColor: syllabusBorder,
            }}
          >
            {catalogCourses.map((entry, index) => {
              const meta = CATEGORY_META[entry.course.category];
              const optionCount = entry.course.electiveOptions?.length ?? 0;

              return (
                <Pressable
                  key={`${entry.branch.slug}-${entry.track.slug}-${entry.semester.slug}-${entry.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${entry.course.title}, ${entry.course.code}`}
                  onPress={() => openCatalogCourse(entry)}
                  style={({ pressed }) => [
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      padding: 13,
                      backgroundColor: colors.white,
                      ...getStackedCardStyle(
                        index === 0,
                        index === catalogCourses.length - 1,
                        undefined,
                        syllabusBorder,
                      ),
                    },
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      backgroundColor: meta.background,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <MaterialCommunityIcons name={meta.icon} size={21} color={meta.color} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      numberOfLines={2}
                      style={{ fontSize: 14, fontWeight: "700", color: colors.ink }}
                    >
                      {entry.course.title}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{ marginTop: 3, fontSize: 11.5, color: syllabusMuted }}
                    >
                      {entry.course.code}
                      {entry.credits != null ? ` · ${entry.credits} credits` : ""}
                      {optionCount > 0 ? ` · ${optionCount} electives` : ` · ${meta.label}`}
                    </Text>
                    {normalizedQuery ? (
                      <Text
                        numberOfLines={1}
                        style={{ marginTop: 2, fontSize: 10.5, color: "#9AA69F" }}
                      >
                        {entry.branch.name} · {entry.semester.name}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#6B7280" />
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={{ alignItems: "center", paddingVertical: 36, gap: 8 }}>
            <MaterialCommunityIcons name="book-search-outline" size={32} color="#8A968F" />
            <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink }}>
              No courses found
            </Text>
            <Text style={{ fontSize: 12, color: syllabusMuted, textAlign: "center" }}>
              {normalizedQuery
                ? `Nothing matches "${normalizedQuery}" in the BEU catalogue.`
                : "This semester has no published courses yet."}
            </Text>
          </View>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{
        paddingHorizontal: Math.max(insets.left, insets.right, 18),
        paddingTop: 16,
        paddingBottom: Math.max(insets.bottom, 24) + 12,
        gap: 14,
        width: "100%",
        maxWidth: 560,
        alignSelf: "center",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          padding: 14,
          borderRadius: 16,
          borderCurve: "continuous",
          backgroundColor: syllabusGreenSoft,
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            borderCurve: "continuous",
            backgroundColor: "#C9EBD6",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialCommunityIcons name="book-open-page-variant" size={24} color={syllabusGreen} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text selectable style={{ fontSize: 15, fontWeight: "800", color: colors.ink }}>
            {match.course.title || name || "Course Syllabus"}
          </Text>
          <Text selectable style={{ marginTop: 2, fontSize: 12.5, color: colors.muted }}>
            {match.course.code || code || "BEU syllabus"}
          </Text>
        </View>
        {match.credits != null ? (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: "#FFFFFF",
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "800", color: syllabusGreenDark }}>
              {match.credits} {match.credits === 1 ? "Credit" : "Credits"}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={{ gap: 6 }}>
        <Text selectable style={{ fontSize: 12.5, color: colors.muted }}>
          {formatBeuCourseContext(match)}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View
              style={{
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: "#F1F4F2",
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#52605A" }}>
                {CATEGORY_META[match.course.category].label}
              </Text>
            </View>
            <Text style={{ fontSize: 11.5, color: colors.muted }}>
              {units.length} {units.length === 1 ? "unit" : "units"}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Browse all BEU courses"
            onPress={() => setBrowsing(true)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: syllabusBorder,
              backgroundColor: colors.white,
            }}
          >
            <Ionicons name="swap-horizontal" size={13} color={syllabusGreenDark} />
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: syllabusGreenDark }}>
              Browse all
            </Text>
          </Pressable>
        </View>
      </View>

      {electiveOptions.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: colors.ink }}>
            Choose an elective
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          >
            {electiveOptions.map((option, index) => {
              const isActive = index === selectedOption;

              return (
                <Pressable
                  key={`${option.code}-${option.title}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  onPress={() => {
                    setSelectedOption(index);
                    setExpandedUnits([0]);
                  }}
                  style={{
                    maxWidth: 230,
                    paddingHorizontal: 13,
                    paddingVertical: 9,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: isActive ? syllabusGreen : syllabusBorder,
                    backgroundColor: isActive ? syllabusGreenSoft : colors.white,
                  }}
                >
                  <Text
                    numberOfLines={2}
                    style={{
                      fontSize: 12.5,
                      fontWeight: "700",
                      color: isActive ? syllabusGreenDark : colors.ink,
                    }}
                  >
                    {option.title}
                  </Text>
                  <Text
                    style={{
                      marginTop: 2,
                      fontSize: 11,
                      color: isActive ? syllabusGreenDark : colors.muted,
                    }}
                  >
                    {option.code}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {units.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text style={{ fontSize: 19, fontWeight: "800", color: colors.ink }}>
            {activeOption ? activeOption.title : "Course Syllabus"}
          </Text>

          <View
            style={{
              ...getStackedCardGroupStyle(),
              borderWidth: 1,
              borderColor: syllabusBorder,
            }}
          >
            {units.map((unit, index) => {
              const isExpanded = expandedUnits.includes(index);
              const topics = unit.topics.filter((topic) => topic.trim().length > 0);
              const isFirst = index === 0;
              const isLast = index === units.length - 1;

              return (
                <View
                  key={`${unit.title}-${index}`}
                  style={{
                    overflow: "hidden",
                    backgroundColor: colors.white,
                    ...getStackedCardStyle(isFirst, isLast, undefined, syllabusBorder),
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={unit.title}
                    accessibilityState={{ expanded: isExpanded }}
                    onPress={() => toggleUnit(index)}
                    style={{
                      minHeight: 54,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 15,
                      backgroundColor: isExpanded ? syllabusGreenSoft : colors.white,
                    }}
                  >
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 13.5,
                        fontWeight: "700",
                        color: colors.ink,
                      }}
                    >
                      {unit.title}
                    </Text>
                    <Ionicons
                      name={isExpanded ? "chevron-up" : "chevron-down"}
                      size={18}
                      color={colors.ink}
                    />
                  </Pressable>

                  {isExpanded ? (
                    <View
                      style={{
                        paddingHorizontal: 18,
                        paddingTop: 8,
                        paddingBottom: 14,
                        gap: 4,
                      }}
                    >
                      {topics.length > 0 ? (
                        topics.map((topic, topicIndex) => (
                          <View
                            key={`${topic}-${topicIndex}`}
                            style={{
                              flexDirection: "row",
                              alignItems: "flex-start",
                              gap: 12,
                              paddingHorizontal: 4,
                              paddingVertical: 6,
                            }}
                          >
                            <View
                              style={{
                                width: 7,
                                height: 7,
                                marginTop: 6,
                                borderRadius: 4,
                                backgroundColor: syllabusGreen,
                              }}
                            />
                            <Text
                              selectable
                              style={{
                                flex: 1,
                                fontSize: 12.5,
                                lineHeight: 19,
                                color: "#26362E",
                              }}
                            >
                              {topic}
                            </Text>
                          </View>
                        ))
                      ) : (
                        <Text selectable style={{ fontSize: 12.5, color: colors.muted }}>
                          No topics listed for this unit.
                        </Text>
                      )}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        <View
          style={{
            padding: 20,
            borderRadius: 16,
            borderCurve: "continuous",
            backgroundColor: "#F7F9F8",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Ionicons name="information-circle-outline" size={22} color={colors.muted} />
          <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink }}>
            No detailed units available
          </Text>
          <Text style={{ fontSize: 12, lineHeight: 18, color: colors.muted, textAlign: "center" }}>
            BEU lists this course in the credit structure but does not publish unit-wise topics for
            it.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
