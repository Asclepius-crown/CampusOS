import { Inter_400Regular, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { Newsreader_500Medium } from "@expo-google-fonts/newsreader";
import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts as fallbackFonts, radii } from "@/constants/theme";

export default function AttendanceScreen() {
  const insets = useSafeAreaInsets();
  const [designFontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Newsreader_500Medium,
  });
  const typeface = designFontsLoaded
    ? {
        heading: "Newsreader_500Medium",
        body: "Inter_400Regular",
        label: "Inter_600SemiBold",
      }
    : {
        heading: fallbackFonts.serif,
        body: fallbackFonts.sans,
        label: fallbackFonts.sans,
      };

  return (
    <View className="flex-1" style={{ backgroundColor: colors.canvas }}>
      <View
        className="flex-row items-center px-5 pb-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to home"
          onPress={() => router.back()}
          className="h-12 w-12 items-center justify-center"
          style={{
            backgroundColor: colors.surface,
            borderRadius: radii.lg,
          }}
        >
          <Ionicons name="arrow-back" size={23} color={colors.primary} />
        </Pressable>
        <Text
          className="ml-4 text-xl font-semibold"
          style={{ color: colors.ink, fontFamily: typeface.label }}
        >
          Attendance
        </Text>
        <View
          className="ml-auto rounded-full px-3 py-2"
          style={{ backgroundColor: colors.labelMint }}
        >
          <Text
            className="text-xs font-semibold"
            style={{ color: colors.ink, fontFamily: typeface.label }}
          >
            Faculty records
          </Text>
        </View>
      </View>

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 18,
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom, 24) + 12,
        }}
      >
        <View className="mb-6">
          <Text
            style={{
              color: colors.ink,
              fontFamily: typeface.heading,
              fontSize: 44,
              fontWeight: "500",
              lineHeight: 48,
              letterSpacing: -1,
            }}
          >
            Your attendance{"\n"}records
          </Text>
          <Text
            className="mt-2 text-base"
            style={{ color: colors.inkMuted, fontFamily: typeface.body }}
          >
            View attendance recorded by your faculty.
          </Text>
        </View>

        <View
          className="flex-1 items-center justify-center px-6 py-10"
          style={{
            minHeight: 300,
            backgroundColor: colors.surface,
            borderRadius: radii.xxl,
          }}
        >
          <View
            className="mb-5 h-16 w-16 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.labelSky }}
          >
            <Ionicons
              name="calendar-outline"
              size={30}
              color={colors.haloViolet}
            />
          </View>
          <Text
            className="text-center"
            style={{
              color: colors.ink,
              fontFamily: typeface.heading,
              fontSize: 24,
              lineHeight: 32,
              letterSpacing: -0.5,
            }}
          >
            No faculty records yet
          </Text>
          <Text
            className="mt-2 text-center text-base"
            style={{
              color: colors.inkMuted,
              fontFamily: typeface.body,
              lineHeight: 24,
            }}
          >
            Attendance will appear here after your faculty records it.
          </Text>
        </View>
        <Text
          className="mt-4 text-center text-xs"
          style={{ color: colors.inkMuted, fontFamily: typeface.body }}
        >
          This page is read-only for students.
        </Text>
      </ScrollView>
    </View>
  );
}
