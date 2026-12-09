import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, Text, View, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

const subjectGreen = "#22B55E";
const subjectGreenSoft = "#E3F5EA";
const subjectPurple = "#5B5BD6";
const subjectPurpleSoft = "#E8E8FA";

export default function SubjectDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { courseId, name, code, faculty, semester, branch, track } = useLocalSearchParams<{
    courseId?: string;
    name?: string;
    code?: string;
    faculty?: string;
    semester?: string;
    branch?: string;
    track?: string;
  }>();

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 8,
          paddingHorizontal: 18,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 22,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => router.back()}
              hitSlop={8}
              style={{ padding: 6 }}
            >
              <Ionicons name="chevron-back" size={24} color={colors.ink} />
            </Pressable>
            <View style={{ width: 36 }} />
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 24 }}>
            <View
              style={{
                width: 62,
                height: 62,
                borderRadius: 16,
                borderCurve: "continuous",
                backgroundColor: subjectGreen,
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 6px 14px rgba(34, 181, 94, 0.25)",
              }}
            >
              <MaterialCommunityIcons name="code-tags" size={32} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                selectable
                style={{ fontSize: 21, lineHeight: 25, fontWeight: "800", color: colors.ink }}
              >
                {name || "Subject"}
              </Text>
              <Text selectable style={{ marginTop: 4, fontSize: 13, color: colors.muted }}>
                {code || "Subject code"}
              </Text>
            </View>
          </View>

          <View style={{ gap: 14 }}>
            <View
              accessibilityLabel={`Faculty in-charge: ${faculty || "Faculty TBD"}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: 14,
                borderRadius: 16,
                borderCurve: "continuous",
                borderWidth: 1,
                borderColor: "#E3ECE7",
                backgroundColor: "#FFFFFF",
                boxShadow: "0 2px 10px rgba(30, 80, 50, 0.08)",
              }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: subjectGreenSoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="person-outline" size={20} color={subjectGreen} />
              </View>
              <View style={{ flex: 1 }}>
                <Text selectable style={{ fontSize: 14, fontWeight: "700", color: colors.ink }}>
                  {faculty || "Faculty TBD"}
                </Text>
                <Text style={{ marginTop: 2, fontSize: 12, color: colors.muted }}>
                  Faculty In-charge
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View syllabus"
              onPress={() =>
                router.push({
                  pathname: "/syllabus",
                  params: {
                    courseId,
                    name: name || "Compiler Design",
                    code: code || "CS-701",
                    semester,
                    branch,
                    track,
                  },
                })
              }
              style={{ borderRadius: 16, borderCurve: "continuous" }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 12,
                  padding: 16,
                  borderRadius: 16,
                  borderCurve: "continuous",
                  backgroundColor: subjectGreenSoft,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: "rgba(34, 181, 94, 0.15)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="book-outline" size={22} color={subjectGreen} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ marginBottom: 4, fontSize: 15, fontWeight: "800", color: colors.ink }}>
                    Syllabus
                  </Text>
                  <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.muted }}>
                    View the complete subject syllabus and unit-wise topics.
                  </Text>
                </View>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: subjectGreen,
                    alignItems: "center",
                    justifyContent: "center",
                    alignSelf: "center",
                  }}
                >
                  <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                </View>
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View previous year questions"
              onPress={() =>
                router.push({
                  pathname: "/previous-year-questions",
                  params: {
                    name: name || "Compiler Design",
                    code: code || "CS-701",
                  },
                })
              }
              style={{ borderRadius: 16, borderCurve: "continuous" }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 12,
                  padding: 16,
                  borderRadius: 16,
                  borderCurve: "continuous",
                  backgroundColor: subjectPurpleSoft,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: "rgba(91, 91, 214, 0.15)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="document-text-outline" size={22} color={subjectPurple} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ marginBottom: 4, fontSize: 15, fontWeight: "800", color: colors.ink }}
                  >
                    Previous Year Questions
                  </Text>
                  <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.muted }}>
                    Practice with previous-year examination papers.
                  </Text>
                </View>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: subjectGreen,
                    alignItems: "center",
                    justifyContent: "center",
                    alignSelf: "center",
                  }}
                >
                  <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                </View>
              </View>
            </Pressable>
          </View>

          <View
            accessible={false}
            style={{
              minHeight: 190,
              marginTop: "auto",
              paddingTop: 32,
              alignItems: "center",
              justifyContent: "flex-end",
            }}
          >
            <View
              style={{
                position: "absolute",
                bottom: 10,
                width: "85%",
                height: 112,
                borderRadius: 100,
                backgroundColor: subjectGreenSoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialCommunityIcons name="school" size={76} color="#3AA86D" />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
