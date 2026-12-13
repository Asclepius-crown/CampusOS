import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useDeferredValue, useMemo, useState } from "react";
import { FlatList, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import {
  findPyqSubjectsForCourse,
  getPyqSemesterGroups,
  getPyqStats,
  getPyqSubjectById,
  searchPyqSubjects,
  type NativePyqPaper,
  type NativePyqSubject,
} from "@/lib/beu-pyq";
import { getStackedCardGroupStyle, getStackedCardStyle } from "@/utils/stacked-card";

const EXAM_FILTERS = ["All", "Regular", "Special", "Old Course", "Backlog"] as const;

export default function PreviousYearQuestionsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { courseId, name, code } = useLocalSearchParams<{
    courseId?: string;
    name?: string;
    code?: string;
  }>();

  const hasCourseContext = Boolean(courseId || name || code);
  const matchedSubjects = useMemo(
    () => (hasCourseContext ? findPyqSubjectsForCourse({ courseId, code, name }) : []),
    [hasCourseContext, courseId, code, name],
  );

  const [browseAll, setBrowseAll] = useState(!hasCourseContext);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedSemGroup, setSelectedSemGroup] = useState<string>("All");
  const [activeFilter, setActiveFilter] = useState<(typeof EXAM_FILTERS)[number]>("All");

  const stats = useMemo(() => getPyqStats(), []);
  const semesterGroups = useMemo(() => ["All", ...getPyqSemesterGroups()], []);

  const selectedSubject: NativePyqSubject | null = useMemo(() => {
    if (selectedSubjectId) {
      return getPyqSubjectById(selectedSubjectId);
    }
    if (!browseAll && matchedSubjects.length > 0) {
      return matchedSubjects[0];
    }
    return null;
  }, [selectedSubjectId, browseAll, matchedSubjects]);

  const browseResults = useMemo(
    () => searchPyqSubjects(deferredSearchQuery, selectedSemGroup),
    [deferredSearchQuery, selectedSemGroup],
  );

  const visiblePapers: NativePyqPaper[] = useMemo(() => {
    if (!selectedSubject) return [];
    return selectedSubject.papers.filter(
      (paper) => activeFilter === "All" || paper.examType === activeFilter,
    );
  }, [selectedSubject, activeFilter]);

  const openPaper = (paper: NativePyqPaper) => {
    router.push({
      pathname: "/pyq-viewer",
      params: { paperId: paper.id },
    });
  };

  if (!selectedSubject) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.canvas,
          paddingHorizontal: Math.max(insets.left, insets.right, 16),
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 560,
            alignSelf: "center",
            paddingTop: 16,
            gap: 12,
            paddingBottom: 10,
          }}
        >
          {hasCourseContext && !browseAll && matchedSubjects.length === 0 ? (
            <View
              style={{
                padding: 14,
                borderRadius: 14,
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.hairline,
                gap: 8,
              }}
            >
              <Text style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }}>
                No direct PYQ match found for {name || code}
              </Text>
              <Text style={{ fontSize: 12.5, color: colors.inkMuted }}>
                Search the full BEU archive below by subject name or 6-digit paper code.
              </Text>
            </View>
          ) : null}

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 14,
              backgroundColor: colors.white,
              borderWidth: 1,
              borderColor: colors.hairline,
            }}
          >
            <Ionicons name="search" size={18} color={colors.inkMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search subject or code (e.g. 105601, Physics)"
              placeholderTextColor={colors.inkMuted}
              style={{
                flex: 1,
                fontSize: 14,
                color: colors.ink,
                paddingVertical: 2,
              }}
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          >
            {semesterGroups.map((group) => {
              const isActive = group === selectedSemGroup;
              return (
                <Pressable
                  key={group}
                  onPress={() => setSelectedSemGroup(group)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: isActive ? colors.primary : colors.hairline,
                    backgroundColor: isActive ? colors.primary : colors.white,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: "600",
                      color: isActive ? colors.white : colors.ink,
                    }}
                  >
                    {group === "All" ? "All Semesters" : `${group} Sem`}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <FlatList
          data={browseResults}
          keyExtractor={(item) => item.id}
          initialNumToRender={15}
          maxToRenderPerBatch={15}
          windowSize={7}
          removeClippedSubviews={Platform.OS === "android"}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={{ flex: 1, width: "100%", maxWidth: 560, alignSelf: "center" }}
          contentContainerStyle={{
            paddingTop: 4,
            paddingBottom: Math.max(insets.bottom, 24) + 12,
          }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 40 }}>
              <Text style={{ fontSize: 13, color: colors.inkMuted }}>
                No subjects match "{searchQuery}".
              </Text>
            </View>
          }
          renderItem={({ item: sub, index }) => {
            const isFirst = index === 0;
            const isLast = index === browseResults.length - 1;
            return (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setSelectedSubjectId(sub.id);
                  setActiveFilter("All");
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  padding: 13,
                  backgroundColor: colors.white,
                  borderLeftWidth: 1,
                  borderRightWidth: 1,
                  borderTopWidth: isFirst ? 1 : 0,
                  borderBottomWidth: 1,
                  borderColor: colors.hairline,
                  ...getStackedCardStyle(isFirst, isLast, undefined, colors.hairline),
                  marginTop: isFirst ? 0 : -1,
                }}
              >
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: colors.surface,
                    minWidth: 58,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: colors.ink }}>
                    {sub.code.toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={2}
                    style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }}
                  >
                    {sub.name}
                  </Text>
                  <Text style={{ marginTop: 2, fontSize: 11.5, color: colors.inkMuted }}>
                    {sub.semesterGroup} Sem · {sub.papers.length} paper
                    {sub.papers.length === 1 ? "" : "s"}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
              </Pressable>
            );
          }}
        />
      </View>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{
        paddingHorizontal: Math.max(insets.left, insets.right, 16),
        paddingTop: 16,
        paddingBottom: Math.max(insets.bottom, 24) + 12,
        gap: 14,
        width: "100%",
        maxWidth: 560,
        alignSelf: "center",
      }}
    >
      {/* Top context / archive header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          padding: 14,
          borderRadius: 16,
          borderCurve: "continuous",
          backgroundColor: colors.surface,
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            borderCurve: "continuous",
            backgroundColor: colors.labelSky,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="document-text-outline" size={24} color={colors.ink} />
        </View>
        <View style={{ flex: 1 }}>
          <Text selectable style={{ fontSize: 15, fontWeight: "800", color: colors.ink }}>
            {selectedSubject ? selectedSubject.name : name || "BEU Question Papers"}
          </Text>
          <Text selectable style={{ marginTop: 2, fontSize: 12.5, color: colors.inkMuted }}>
            {selectedSubject
              ? `${selectedSubject.code.toUpperCase()} · ${selectedSubject.semesterGroup} Sem · ${selectedSubject.papers.length} papers`
              : hasCourseContext && !browseAll
                ? `${code || "Course"} · No exact PYQ match`
                : `${stats.subjectCount} subjects · ${stats.paperCount} papers (2012–2026)`}
          </Text>
        </View>
        {(selectedSubjectId || (!browseAll && hasCourseContext)) && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setSelectedSubjectId(null);
              setBrowseAll(true);
              setActiveFilter("All");
            }}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: colors.white,
              borderWidth: 1,
              borderColor: colors.hairline,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: colors.ink }}>
              All Subjects
            </Text>
          </Pressable>
        )}
      </View>

      {/* If course had multiple matched PYQ subjects, let user switch */}
      {!browseAll && matchedSubjects.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
        >
          {matchedSubjects.map((sub) => {
            const isSelected = selectedSubject?.id === sub.id;
            return (
              <Pressable
                key={sub.id}
                onPress={() => {
                  setSelectedSubjectId(sub.id);
                  setActiveFilter("All");
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: isSelected ? colors.primary : colors.hairline,
                  backgroundColor: isSelected ? colors.primary : colors.white,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: isSelected ? colors.white : colors.ink,
                  }}
                >
                  {sub.name} ({sub.papers.length})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* Selected Subject Papers View */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2, paddingHorizontal: 2 }}
        accessibilityRole="tablist"
        accessibilityLabel="Filter by exam type"
      >
        {EXAM_FILTERS.map((filter) => {
          const isActive = filter === activeFilter;
          return (
            <Pressable
              key={filter}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => setActiveFilter(filter)}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderWidth: 1,
                borderColor: isActive ? colors.primary : colors.hairline,
                borderRadius: 999,
                backgroundColor: isActive ? colors.primary : colors.white,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: isActive ? colors.white : colors.ink,
                }}
              >
                {filter}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {visiblePapers.length > 0 ? (
        <View
          style={{
            ...getStackedCardGroupStyle(),
            borderWidth: 1,
            borderColor: colors.hairline,
          }}
        >
          {visiblePapers.map((paper, index) => (
            <Pressable
              key={paper.id}
              accessibilityRole="button"
              accessibilityLabel={`View ${paper.examTitle}`}
              onPress={() => openPaper(paper)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: 13,
                backgroundColor: colors.white,
                ...getStackedCardStyle(
                  index === 0,
                  index === visiblePapers.length - 1,
                  undefined,
                  colors.hairline,
                ),
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 44,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 10,
                  backgroundColor: colors.labelMint,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "800", color: colors.ink }}>
                  {paper.year ?? "PYQ"}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={2}
                  style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }}
                >
                  {paper.examTitle}
                </Text>
                <Text style={{ marginTop: 3, fontSize: 11.5, color: colors.inkMuted }}>
                  {paper.examType}
                  {paper.paperCode ? ` · Code ${paper.paperCode}` : ""}
                  {paper.fullMarks ? ` · ${paper.fullMarks} Marks` : ""}
                  {` · ${paper.structured.questions.length} Qs`}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ alignItems: "center", paddingVertical: 40 }}>
          <Text style={{ fontSize: 13, color: colors.inkMuted }}>No papers in this category.</Text>
        </View>
      )}
    </ScrollView>
  );
}
