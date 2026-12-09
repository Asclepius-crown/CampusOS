import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { colors } from "@/constants/theme";

const syllabusGreen = "#22B55E";
const syllabusGreenSoft = "#E3F5EA";

const units = [
  {
    title: "Unit 1: Introduction to Compilers",
    topics: [
      "Overview of Compiler and Translator",
      "Phases of a Compiler",
      "Language Processors",
      "Compiler Construction Tools",
    ],
  },
  {
    title: "Unit 2: Lexical Analysis",
    topics: [
      "Role of the Lexical Analyzer",
      "Tokens, Patterns and Lexemes",
      "Regular Expressions",
      "Finite Automata",
    ],
  },
  {
    title: "Unit 3: Syntax Analysis",
    topics: ["Context-Free Grammars", "Top-Down Parsing", "Bottom-Up Parsing", "LR Parsers"],
  },
  {
    title: "Unit 4: Semantic Analysis",
    topics: [
      "Syntax-Directed Definitions",
      "Type Checking",
      "Symbol Tables",
      "Intermediate Representations",
    ],
  },
  {
    title: "Unit 5: Code Generation and Optimization",
    topics: [
      "Issues in Code Generation",
      "Basic Blocks and Flow Graphs",
      "Peephole Optimization",
      "Register Allocation",
    ],
  },
];

export default function SyllabusScreen() {
  const { name, code } = useLocalSearchParams<{ name?: string; code?: string }>();
  const [expandedUnits, setExpandedUnits] = useState<number[]>([0]);

  const toggleUnit = (index: number) => {
    setExpandedUnits((current) =>
      current.includes(index)
        ? current.filter((unitIndex) => unitIndex !== index)
        : [...current, index],
    );
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: colors.white }}
      contentContainerStyle={{
        paddingHorizontal: 18,
        paddingTop: 16,
        paddingBottom: 28,
        gap: 14,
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
        <View style={{ flex: 1 }}>
          <Text selectable style={{ fontSize: 15, fontWeight: "800", color: colors.ink }}>
            {name || "Compiler Design"}
          </Text>
          <Text selectable style={{ marginTop: 2, fontSize: 12.5, color: colors.muted }}>
            {code || "CS-701"}
          </Text>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 6,
        }}
      >
        <Text style={{ fontSize: 19, fontWeight: "800", color: colors.ink }}>Course Syllabus</Text>
        <View
          style={{
            paddingHorizontal: 12,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: syllabusGreenSoft,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: "#12904A" }}>
            {units.length} Units
          </Text>
        </View>
      </View>

      <View style={{ gap: 10 }}>
        {units.map((unit, index) => {
          const isExpanded = expandedUnits.includes(index);

          return (
            <View
              key={unit.title}
              style={{
                overflow: "hidden",
                borderWidth: 1,
                borderColor: isExpanded ? "#CFEADB" : "#E3ECE7",
                borderRadius: 14,
                borderCurve: "continuous",
                backgroundColor: colors.white,
                boxShadow: "0 2px 10px rgba(30, 80, 50, 0.08)",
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
                <View style={{ paddingHorizontal: 18, paddingTop: 8, paddingBottom: 14, gap: 4 }}>
                  {unit.topics.map((topic) => (
                    <View
                      key={topic}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        paddingHorizontal: 4,
                        paddingVertical: 6,
                      }}
                    >
                      <View
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 4,
                          backgroundColor: syllabusGreen,
                        }}
                      />
                      <Text selectable style={{ flex: 1, fontSize: 12.5, color: "#26362E" }}>
                        {topic}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
