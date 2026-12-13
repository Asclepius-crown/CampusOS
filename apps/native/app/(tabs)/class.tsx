import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Alert, Linking, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ClassCard } from "@/components/dashboard/class-card";
import { FLOATING_TAB_BAR_HEIGHT } from "@/components/floating-tab-bar";
import { colors, fonts, radii } from "@/constants/theme";
import { useOcria } from "@/contexts/ocria-context";
import type { Weekday } from "@/data/dashboard-data";
import { authClient } from "@/lib/auth-client";
import { getWeekdayFromDate } from "@/utils/display-helpers";
import { getStackedCardGroupStyle } from "@/utils/stacked-card";
import { WEEKDAYS, WEEKDAY_LABELS, getClassStatus, sortClassesByTime } from "@/utils/timetable";
import { parseTimetable } from "@/utils/timetable-parser";
import { readTimetable, saveTimetable } from "@/utils/timetable-storage";

export default function ClassScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const ownerKey = session?.user?.id;
  const { status: ocrStatus, statusMessage: ocrStatusMessage, parseTimetableFile } = useOcria();
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedDay, setSelectedDay] = useState<Weekday>(() => getWeekdayFromDate());
  const [now, setNow] = useState(() => new Date());

  const timetableQuery = useQuery({
    queryKey: ["timetable", ownerKey ?? "default"],
    queryFn: () => readTimetable(ownerKey),
  });
  const allClasses = timetableQuery.data ?? [];
  const todayWeekday = getWeekdayFromDate(now);
  const selectedDayLabel = WEEKDAY_LABELS[selectedDay];
  const selectedDayClasses = sortClassesByTime(
    allClasses.filter((classItem) => classItem.weekday === selectedDay),
  );

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const handleUpload = async () => {
    if (Platform.OS === "web") {
      Alert.alert(
        "Mobile Only",
        "On-device timetable OCR is only supported in the iOS and Android apps.",
      );
      return;
    }
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      if (file.size !== undefined && file.size > 20 * 1024 * 1024) {
        Alert.alert("File too large", "Choose a timetable smaller than 20 MB.");
        return;
      }

      setIsProcessing(true);
      const parsed = await parseTimetableFile(file.uri);
      const textItems = parsed.textItems ?? [];
      const weekdayCount = new Set(
        textItems
          .map((item) =>
            item.text.match(/\b(mon|tue|wed|thu|fri|sat|sun)(?:day)?\b/i)?.[1]?.toLowerCase(),
          )
          .filter(Boolean),
      ).size;
      const timeRangeCount = textItems.reduce(
        (count, item) =>
          count +
          (item.text.match(/\b\d{1,2}\s*(?:am|pm)\s*[-–—]\s*\d{1,2}\s*(?:am|pm)\b/gi)?.length ?? 0),
        0,
      );
      const classes = parseTimetable(parsed.text ?? "", textItems);
      if (classes.length === 0) {
        throw new Error(
          `OCR found ${textItems.length} text items, ${weekdayCount} weekday labels, and ${timeRangeCount} time ranges, but couldn't match any classes. Use a clear, straight-on photo of the full timetable.`,
        );
      }
      await saveTimetable(classes, ownerKey);
      await queryClient.invalidateQueries({ queryKey: ["timetable", ownerKey ?? "default"] });
      Alert.alert("Timetable ready", `${classes.length} classes were added to your schedule.`);
    } catch (error) {
      Alert.alert(
        "Timetable Error",
        error instanceof Error ? error.message : "Unable to parse your timetable.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: colors.canvas }}>
      <ScrollView
        className="flex-1"
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: Math.max(insets.bottom, 24) + FLOATING_TAB_BAR_HEIGHT,
          paddingHorizontal: Math.max(insets.left, insets.right, 0),
        }}
      >
        <View className="w-full self-center" style={{ maxWidth: 520 }}>
          <View className="px-6 pt-3">
            <View
              className="mb-2.5 self-start rounded-full px-3 py-1"
              style={{ backgroundColor: colors.labelSky }}
            >
              <Text
                className="text-[11px] font-semibold uppercase"
                style={{ color: colors.inkMuted, letterSpacing: 0.8 }}
              >
                Schedule
              </Text>
            </View>
            <View>
              <Text
                className="text-[32px] font-medium"
                style={{ fontFamily: fonts.serif, letterSpacing: -0.8, color: colors.ink }}
              >
                Classes
              </Text>
              <Text className="mt-1 text-[15px]" style={{ color: colors.inkMuted }}>
                Your academic class resources
              </Text>
            </View>
          </View>

          <View className="mt-5">
            {timetableQuery.isError ? (
              <View className="mx-5 mt-3 rounded-[20px] bg-white px-6 py-6">
                <Text
                  className="text-[15px] font-semibold"
                  style={{ color: colors.ink }}
                  selectable
                >
                  Timetable unavailable
                </Text>
                <Text className="mt-1 text-[12px]" style={{ color: colors.inkMuted }} selectable>
                  {isProcessing
                    ? ocrStatus === "loading"
                      ? ocrStatusMessage
                      : "Parsing timetable on this device…"
                    : "Upload your timetable to restore your class schedule."}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={isProcessing}
                  onPress={() => void handleUpload()}
                  className="mt-4 flex-row items-center self-start rounded-full px-4 py-2.5"
                  style={{
                    backgroundColor: colors.primary,
                    borderTopWidth: 1,
                    borderTopColor: "rgba(255,255,255,0.2)",
                  }}
                >
                  <Ionicons name="cloud-upload-outline" size={16} color={colors.onPrimary} />
                  <Text
                    className="ml-1.5 text-[13px] font-semibold"
                    style={{ color: colors.onPrimary }}
                  >
                    {isProcessing ? "Parsing" : "Upload Timetable"}
                  </Text>
                </Pressable>
              </View>
            ) : timetableQuery.isPending ? (
              <Text className="mx-5 mt-4 text-[13px]" style={{ color: colors.inkMuted }}>
                Loading classes…
              </Text>
            ) : allClasses.length === 0 ? (
              <>
                <View
                  className="mx-5 mt-3 items-center rounded-[20px] bg-white px-6 py-8"
                  style={{ boxShadow: "0 0 4px rgba(0,0,0,0.02), 0 4px 8px rgba(0,0,0,0.06)" }}
                >
                  <View
                    className="h-12 w-12 items-center justify-center rounded-[14px]"
                    style={{ backgroundColor: colors.labelPeach }}
                  >
                    <Ionicons name="cloud-upload-outline" size={24} color={colors.ink} />
                  </View>
                  <Text className="mt-3 text-[16px] font-semibold" style={{ color: colors.ink }}>
                    No timetable uploaded
                  </Text>
                  <Text
                    className="mt-1 text-center text-[13px] leading-5"
                    style={{ color: colors.inkMuted }}
                    selectable
                  >
                    {isProcessing
                      ? ocrStatus === "loading"
                        ? ocrStatusMessage
                        : "Parsing timetable on this device…"
                      : "Upload your semester timetable to view your classes day by day."}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isProcessing}
                    onPress={() => void handleUpload()}
                    className="mt-4 flex-row items-center rounded-full px-5 py-2.5"
                    style={{
                      backgroundColor: colors.primary,
                      borderTopWidth: 1,
                      borderTopColor: "rgba(255,255,255,0.2)",
                    }}
                  >
                    <Ionicons name="cloud-upload-outline" size={16} color={colors.onPrimary} />
                    <Text
                      className="ml-1.5 text-[13px] font-semibold"
                      style={{ color: colors.onPrimary }}
                    >
                      {isProcessing ? "Parsing" : "Upload Timetable"}
                    </Text>
                  </Pressable>
                </View>

                <Pressable
                  accessibilityRole="link"
                  onPress={() => {
                    void Linking.openURL(
                      "https://huggingface.co/llamaindex/OCRia-nano-1/blob/main/LICENSE",
                    ).catch(() =>
                      Alert.alert("Link Error", "Could not open the OCRia model license."),
                    );
                  }}
                  className="mx-6 mt-3"
                >
                  <Text className="text-[11px] text-[#858585]" selectable>
                    OCRia-nano-1 by LlamaIndex · timetable stays on this device · model license
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <ScrollView
                  horizontal
                  decelerationRate="fast"
                  showsHorizontalScrollIndicator={false}
                  accessibilityRole="tablist"
                  accessibilityLabel="Filter classes by weekday"
                  contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, gap: 8 }}
                >
                  {WEEKDAYS.map((weekday) => {
                    const active = selectedDay === weekday;
                    const isToday = weekday === todayWeekday;
                    const classCount = allClasses.filter((item) => item.weekday === weekday).length;
                    const hasClasses = classCount > 0;

                    const backgroundColor = active
                      ? colors.primary
                      : isToday
                        ? colors.labelMint
                        : hasClasses
                          ? colors.surface
                          : colors.chipFill;
                    const borderColor = active
                      ? colors.primary
                      : isToday
                        ? colors.labelMint
                        : hasClasses
                          ? colors.hairline
                          : colors.chipFill;
                    const textColor = active
                      ? colors.onPrimary
                      : hasClasses || isToday
                        ? colors.ink
                        : colors.inkMuted;

                    return (
                      <Pressable
                        key={weekday}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`${WEEKDAY_LABELS[weekday]}, ${classCount} ${classCount === 1 ? "class" : "classes"}`}
                        onPress={() => setSelectedDay(weekday)}
                        className="items-center justify-center px-4 py-2"
                        style={({ pressed }) => [
                          {
                            borderRadius: radii.md,
                            borderCurve: "continuous",
                            backgroundColor,
                            borderWidth: 1,
                            borderColor,
                            boxShadow: active
                              ? "0 2px 6px rgba(0, 0, 0, 0.14)"
                              : hasClasses
                                ? "0 1px 3px rgba(0, 0, 0, 0.05)"
                                : "none",
                          },
                          pressed && { transform: [{ scale: 0.97 }] },
                        ]}
                      >
                        <Text className="text-[13px] font-semibold" style={{ color: textColor }}>
                          {WEEKDAY_LABELS[weekday].slice(0, 3)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View className="px-5 pt-5">
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="min-w-0 flex-1 flex-row items-center" style={{ gap: 8 }}>
                      <Text className="text-[15px] font-semibold" style={{ color: colors.ink }}>
                        {selectedDayLabel}
                      </Text>
                      {selectedDay === todayWeekday ? (
                        <View
                          className="rounded-full px-2.5 py-0.5"
                          style={{ backgroundColor: colors.labelMint }}
                        >
                          <Text className="text-[10px] font-semibold" style={{ color: colors.ink }}>
                            Today
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text className="text-[12px] font-medium" style={{ color: colors.inkMuted }}>
                      {selectedDayClasses.length}{" "}
                      {selectedDayClasses.length === 1 ? "class" : "classes"}
                    </Text>
                  </View>

                  {selectedDayClasses.length === 0 ? (
                    <View className="mt-3 items-center rounded-[20px] bg-white px-6 py-8">
                      <View
                        className="h-12 w-12 items-center justify-center rounded-[14px]"
                        style={{ backgroundColor: colors.canvas }}
                      >
                        <Ionicons name="calendar-clear-outline" size={22} color={colors.inkMuted} />
                      </View>
                      <Text
                        className="mt-3 text-[15px] font-semibold"
                        style={{ color: colors.ink }}
                      >
                        No classes on {selectedDayLabel}
                      </Text>
                      <Text
                        className="mt-1 text-center text-[12px]"
                        style={{ color: colors.inkMuted }}
                      >
                        Select another day above to view your scheduled classes.
                      </Text>
                    </View>
                  ) : (
                    <View className="mt-3" style={getStackedCardGroupStyle()}>
                      {selectedDayClasses.map((classItem, index) => (
                        <ClassCard
                          key={classItem.id}
                          classItem={classItem}
                          isFirst={index === 0}
                          isLast={index === selectedDayClasses.length - 1}
                          status={
                            selectedDay === todayWeekday
                              ? getClassStatus(classItem, now)
                              : undefined
                          }
                          onSelect={(selected) =>
                            Alert.alert(
                              selected.name,
                              `${selectedDayLabel} · ${selected.start}–${selected.end} · ${selected.faculty} · ${selected.location}`,
                            )
                          }
                        />
                      ))}
                    </View>
                  )}
                </View>
              </>
            )}
          </View>

          {allClasses.length === 0 ? (
            <View className="mt-8 items-center justify-center">
              <View className="relative h-[180px] w-[230px] items-center justify-center">
                <View className="h-[125px] w-[165px] overflow-hidden rounded-[20px] border border-[#E6E6E6] bg-white">
                  <View className="h-7 w-full bg-[#151515]" />
                  <View className="flex-row flex-wrap justify-center gap-2 px-3 py-3">
                    {Array.from({ length: 12 }, (_, index) => (
                      <View key={index} className="h-5 w-6 rounded-md bg-[#F0F0F0]" />
                    ))}
                  </View>
                </View>

                <View className="absolute left-[55px] top-3 h-8 w-3 rounded-full border-[3px] border-[#151515] bg-white" />
                <View className="absolute right-[55px] top-3 h-8 w-3 rounded-full border-[3px] border-[#151515] bg-white" />
                <View className="absolute bottom-1 right-4 h-[72px] w-[72px] items-center justify-center rounded-full border-[4px] border-[#151515] bg-white">
                  <Ionicons name="time-outline" size={38} color={colors.primary} />
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
