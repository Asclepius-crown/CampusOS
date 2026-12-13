import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, Text, View, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { getStackedCardGroupStyle, getStackedCardStyle } from "@/utils/stacked-card";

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
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 8,
          paddingHorizontal: Math.max(insets.left, insets.right, 18),
          paddingBottom: Math.max(insets.bottom, 24) + 8,
          width: "100%",
          maxWidth: 520,
          alignSelf: "center",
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
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.surface,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: colors.hairline,
              }}
            >
              <Ionicons name="chevron-back" size={20} color={colors.ink} />
            </Pressable>
            <View style={{ width: 36 }} />
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 24 }}>
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 16,
                borderCurve: "continuous",
                backgroundColor: colors.primary,
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.14)",
              }}
            >
              <MaterialCommunityIcons name="code-tags" size={30} color={colors.onPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                selectable
                style={{
                  fontFamily: fonts.serif,
                  fontSize: 26,
                  lineHeight: 31,
                  fontWeight: "500",
                  letterSpacing: -0.5,
                  color: colors.ink,
                }}
              >
                {name || "Subject"}
              </Text>
              <Text selectable style={{ marginTop: 4, fontSize: 13, color: colors.inkMuted }}>
                {code || "Subject code"}
              </Text>
            </View>
          </View>

          <View style={getStackedCardGroupStyle()}>
            <View
              accessibilityLabel={`Faculty in-charge: ${faculty || "Faculty TBD"}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: 16,
                backgroundColor: colors.surface,
                ...getStackedCardStyle(true, false),
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: colors.labelPeach,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="person-outline" size={20} color={colors.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text selectable style={{ fontSize: 14, fontWeight: "700", color: colors.ink }}>
                  {faculty || "Faculty TBD"}
                </Text>
                <Text style={{ marginTop: 2, fontSize: 12, color: colors.muted }}>
                  Faculty In-charge
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View syllabus"
              onPress={() =>
                router.push({
                  pathname: "/syllabus",
                  params: {
                    ...(courseId ? { courseId } : {}),
                    ...(name ? { name } : {}),
                    ...(code ? { code } : {}),
                    ...(semester ? { semester } : {}),
                    ...(branch ? { branch } : {}),
                    ...(track ? { track } : {}),
                  },
                })
              }
              style={{}}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 12,
                  padding: 18,
                  backgroundColor: colors.surface,
                  ...getStackedCardStyle(false, false),
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: colors.labelMint,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="book-outline" size={20} color={colors.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ marginBottom: 4, fontSize: 16, fontWeight: "600", color: colors.ink }}
                  >
                    Syllabus
                  </Text>
                  <Text style={{ fontSize: 13, lineHeight: 18, color: colors.inkMuted }}>
                    View the complete subject syllabus and unit-wise topics.
                  </Text>
                </View>
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: colors.primary,
                    alignItems: "center",
                    justifyContent: "center",
                    alignSelf: "center",
                  }}
                >
                  <Ionicons name="arrow-forward" size={14} color={colors.onPrimary} />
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
                    ...(courseId ? { courseId } : {}),
                    ...(name ? { name } : {}),
                    ...(code ? { code } : {}),
                  },
                })
              }
              style={{}}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 12,
                  padding: 18,
                  backgroundColor: colors.surfaceMidnight,
                  ...getStackedCardStyle(false, true),
                  borderTopWidth: 0,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: "rgba(255, 255, 255, 0.14)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="document-text-outline" size={20} color={colors.onPrimary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      marginBottom: 4,
                      fontSize: 16,
                      fontWeight: "600",
                      color: colors.onPrimary,
                    }}
                  >
                    Previous Year Questions
                  </Text>
                  <Text
                    style={{ fontSize: 13, lineHeight: 18, color: "rgba(255, 255, 255, 0.72)" }}
                  >
                    Practice with previous-year examination papers.
                  </Text>
                </View>
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: colors.onPrimary,
                    alignItems: "center",
                    justifyContent: "center",
                    alignSelf: "center",
                  }}
                >
                  <Ionicons name="arrow-forward" size={14} color={colors.surfaceBlack} />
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
                backgroundColor: colors.labelSky,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialCommunityIcons name="school" size={76} color={colors.ink} />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
