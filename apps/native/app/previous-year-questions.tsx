import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { getStackedCardGroupStyle, getStackedCardStyle } from "@/utils/stacked-card";

const questionGreen = colors.primary;
const questionGreenDark = colors.ink;
const questionGreenSoft = colors.surface;
const questionBorder = colors.hairline;
const questionMuted = colors.inkMuted;
const questionRed = "#C93B3B";
const questionRedSoft = "#FDE8E8";

const filters = ["All", "Regular", "Backlog", "Other"] as const;
type PaperType = "Regular" | "Backlog";

const papers: { type: PaperType; date: string; size: string }[] = [
  { type: "Regular", date: "Dec 2025", size: "3.2 MB" },
  { type: "Regular", date: "Dec 2024", size: "2.9 MB" },
  { type: "Regular", date: "Dec 2023", size: "3.1 MB" },
  { type: "Backlog", date: "Jun 2023", size: "2.8 MB" },
  { type: "Regular", date: "Dec 2022", size: "3.0 MB" },
];

export default function PreviousYearQuestionsScreen() {
  const { name, code } = useLocalSearchParams<{ name?: string; code?: string }>();
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState<(typeof filters)[number]>("All");

  const visiblePapers = papers.filter(
    (paper) =>
      activeFilter === "All" ||
      paper.type === activeFilter ||
      (activeFilter === "Other" && !["Regular", "Backlog"].includes(paper.type)),
  );

  const showUnavailableMessage = () => {
    Alert.alert(
      "Paper unavailable",
      "The PDF for this examination paper has not been uploaded yet.",
    );
  };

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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          padding: 14,
          borderRadius: 16,
          borderCurve: "continuous",
          backgroundColor: questionGreenSoft,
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
            {name || "Compiler Design"}
          </Text>
          <Text selectable style={{ marginTop: 2, fontSize: 12.5, color: questionMuted }}>
            {code || "CS-701"}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2, paddingHorizontal: 2 }}
        accessibilityRole="tablist"
        accessibilityLabel="Filter by exam type"
      >
        {filters.map((filter) => {
          const isActive = filter === activeFilter;

          return (
            <Pressable
              key={filter}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => setActiveFilter(filter)}
              style={{
                paddingHorizontal: 18,
                paddingVertical: 8,
                borderWidth: 1,
                borderColor: isActive ? questionGreen : questionBorder,
                borderRadius: 999,
                backgroundColor: isActive ? questionGreen : colors.white,
                boxShadow: "0 2px 10px rgba(30, 80, 50, 0.08)",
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
            borderColor: questionBorder,
          }}
        >
          {visiblePapers.map((paper, index) => (
            <View
              key={`${paper.type}-${paper.date}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: 12,
                backgroundColor: colors.white,
                ...getStackedCardStyle(
                  index === 0,
                  index === visiblePapers.length - 1,
                  undefined,
                  questionBorder,
                ),
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 40,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 8,
                  backgroundColor: questionRedSoft,
                }}
              >
                <Ionicons name="document-outline" size={19} color={questionRed} />
                <Text style={{ marginTop: -2, fontSize: 8, fontWeight: "800", color: questionRed }}>
                  PDF
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13.5, fontWeight: "800", color: colors.ink }}>
                  End Sem Examination
                </Text>
                <Text style={{ marginTop: 3, fontSize: 11.5, color: questionMuted }}>
                  {paper.type} · {paper.date} · {paper.size}
                </Text>
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`View ${paper.date} examination paper`}
                  onPress={showUnavailableMessage}
                  hitSlop={6}
                  style={{ padding: 3 }}
                >
                  <Ionicons name="eye-outline" size={22} color={questionGreenDark} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Download ${paper.date} examination paper`}
                  onPress={showUnavailableMessage}
                  hitSlop={6}
                  style={{ padding: 3 }}
                >
                  <Ionicons name="download-outline" size={22} color={questionGreenDark} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ alignItems: "center", paddingVertical: 40 }}>
          <Text style={{ fontSize: 13, color: questionMuted }}>
            No papers in this category yet.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
