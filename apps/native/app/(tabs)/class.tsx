import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { File, FileMode, type FileHandle } from "expo-file-system";
import { StatusBar } from "expo-status-bar";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import WebView, { type WebViewMessageEvent } from "react-native-webview";

import { ClassCard } from "@/components/dashboard/class-card";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { colors } from "@/constants/theme";
import type { Weekday } from "@/data/dashboard-data";
import { OCRIA_WEBVIEW_HTML } from "@/utils/ocria-webview";
import { readOcriaAsset } from "@/utils/ocria-model-assets";
import {
  WEEKDAYS,
  WEEKDAY_LABELS,
  getClassStatus,
  groupClassesByWeekday,
  sortClassesByTime,
} from "@/utils/timetable";
import { parseTimetable } from "@/utils/timetable-parser";
import { readTimetable, saveTimetable } from "@/utils/timetable-storage";

const OCRIA_CHUNK_SIZE = 512 * 1024;

export default function ClassScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webViewRef = useRef<WebView<{}>>(null);
  const pendingBase64 = useRef<string | null>(null);
  const ocriaStream = useRef<{
    name: string;
    handle: FileHandle;
    chunkIndex: number;
    chunkCount: number;
  } | null>(null);
  const [uploadedFile, setUploadedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrMessage, setOcrMessage] = useState("");
  const [ocrWebViewMounted, setOcrWebViewMounted] = useState(false);
  const [selectedDay, setSelectedDay] = useState<Weekday>(
    () => new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase() as Weekday,
  );
  const [now, setNow] = useState(() => new Date());
  const ocrRuntimeReady = useRef(false);

  const timetableQuery = useQuery({
    queryKey: ["timetable"],
    queryFn: readTimetable,
  });
  const allClasses = timetableQuery.data ?? [];
  const groupedDays = groupClassesByWeekday(allClasses);
  const todayWeekday = now
    .toLocaleDateString("en-US", { weekday: "long" })
    .toLowerCase() as Weekday;
  const selectedDayLabel = WEEKDAY_LABELS[selectedDay];
  const selectedDayClasses = sortClassesByTime(
    allClasses.filter((classItem) => classItem.weekday === selectedDay),
  );

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(
    () => () => {
      ocriaStream.current?.handle.close();
      pendingBase64.current = null;
    },
    [],
  );

  const handleUpload = async () => {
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

      setUploadedFile(file);
      setIsProcessing(true);
      setOcrMessage("Starting on-device OCR.");
      pendingBase64.current = await new File(file.uri).base64();
      if (ocrRuntimeReady.current) {
        startPendingParse();
      } else {
        setOcrWebViewMounted(true);
      }
    } catch (error) {
      setIsProcessing(false);
      Alert.alert(
        "Upload Error",
        error instanceof Error ? error.message : "Unable to read your timetable.",
      );
    }
  };

  const handleOcrMessage = async (event: WebViewMessageEvent) => {
    try {
      const message: {
        type: string;
        text?: string;
        textItems?: {
          text: string;
          x: number;
          y: number;
          width: number;
          height: number;
          words?: { text: string; x: number; width: number }[];
        }[];
        message?: string;
        name?: string;
      } = JSON.parse(event.nativeEvent.data);
      if (message.type === "status") {
        setOcrMessage(message.message ?? "Preparing OCR model…");
      } else if (message.type === "model-file-request") {
        if (!message.name) throw new Error("OCRia requested an unnamed model asset.");
        ocriaStream.current?.handle.close();
        const uri = await readOcriaAsset(message.name);
        const handle = new File(uri).open(FileMode.ReadOnly);
        const size = handle.size;
        if (size === null || size === 0) {
          handle.close();
          throw new Error(`OCRia model asset ${message.name} is empty.`);
        }
        ocriaStream.current = {
          name: message.name,
          handle,
          chunkIndex: 0,
          chunkCount: Math.ceil(size / OCRIA_CHUNK_SIZE),
        };
        await sendNextOcriaChunk();
      } else if (message.type === "model-file-next-chunk") {
        await sendNextOcriaChunk();
      } else if (message.type === "model-file-loaded") {
        ocriaStream.current?.handle.close();
        ocriaStream.current = null;
      } else if (message.type === "ready") {
        ocrRuntimeReady.current = true;
        startPendingParse();
      } else if (message.type === "result") {
        const textItems = message.textItems ?? [];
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
            (item.text.match(/\b\d{1,2}\s*(?:am|pm)\s*[-–—]\s*\d{1,2}\s*(?:am|pm)\b/gi)?.length ??
              0),
          0,
        );
        const classes = parseTimetable(message.text ?? "", textItems);
        if (classes.length === 0) {
          throw new Error(
            `OCR found ${textItems.length} text items, ${weekdayCount} weekday labels, and ${timeRangeCount} time ranges, but couldn't match any classes. Use a clear, straight-on photo of the full timetable.`,
          );
        }
        await saveTimetable(classes);
        await queryClient.invalidateQueries({ queryKey: ["timetable"] });
        setOcrMessage("");
        Alert.alert("Timetable ready", `${classes.length} classes were added to your schedule.`);
        setIsProcessing(false);
        pendingBase64.current = null;
      } else if (message.type === "error") {
        throw new Error(message.message || "OCR processing failed.");
      }
    } catch (error) {
      setIsProcessing(false);
      pendingBase64.current = null;
      if (!ocrRuntimeReady.current) setOcrWebViewMounted(false);
      ocriaStream.current?.handle.close();
      ocriaStream.current = null;
      Alert.alert(
        "Timetable Error",
        error instanceof Error ? error.message : "Unable to parse your timetable.",
      );
    }
  };

  function startPendingParse() {
    const base64 = pendingBase64.current;
    if (!base64) throw new Error("No timetable file is ready to parse.");
    webViewRef.current?.injectJavaScript(`window.parseTimetable(${JSON.stringify(base64)}); true;`);
  }

  async function sendNextOcriaChunk() {
    const stream = ocriaStream.current;
    if (!stream) throw new Error("OCRia model asset stream is not open.");

    const bytes = await stream.handle.readBytes(OCRIA_CHUNK_SIZE);
    if (bytes.length === 0) throw new Error(`OCRia model asset ${stream.name} ended early.`);
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 8192) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    }

    webViewRef.current?.injectJavaScript(
      `window.receiveOcriaChunk(${JSON.stringify(stream.name)},${stream.chunkIndex},${stream.chunkCount},${JSON.stringify(btoa(binary))}); true;`,
    );
    stream.chunkIndex += 1;
  }

  const openTimetable = () => {
    if (isProcessing) {
      Alert.alert("Timetable", ocrMessage);
      return;
    }
    if (allClasses.length > 0) {
      Alert.alert(
        uploadedFile?.name ?? "Saved Timetable",
        `${allClasses.length} ${allClasses.length === 1 ? "class" : "classes"} scheduled across ${groupedDays.length} ${groupedDays.length === 1 ? "day" : "days"}.`,
      );
      return;
    }
    if (uploadedFile) {
      Alert.alert("Timetable", uploadedFile.name);
      return;
    }

    void handleUpload();
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: 24 }}
      >
        <View className="w-full self-center" style={{ maxWidth: 480 }}>
          <View className="px-6 pt-3">
            <View>
              <Text className="text-[30px] font-extrabold text-[#171717]">Class</Text>
              <Text className="mt-1 text-[15px] text-[#858585]">Your academic class resources</Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={openTimetable}
            className="mx-5 mt-7 flex-row items-center rounded-[22px] border border-[#E5F5EC] bg-[#EAFBF2] p-4"
          >
            <View className="h-[68px] w-[68px] items-center justify-center rounded-2xl bg-[#D7F8E6]">
              <Ionicons name="calendar-outline" size={39} color={colors.green} />
            </View>
            <View className="ml-4 flex-1">
              <Text className="text-[18px] font-bold text-[#171717]">Timetable</Text>
              <Text className="mt-1 text-[14px] leading-5 text-[#555B60]">
                View, upload or update{"\n"}your class timetable
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={25} color={colors.ink} />
          </Pressable>

          <View className="mx-5 mt-3 flex-row items-center rounded-[22px] border border-[#E5E7EB] bg-[#F7F8FA] p-4">
            <View className="h-[68px] w-[68px] items-center justify-center rounded-2xl bg-[#E3F9EC]">
              <Ionicons name="cloud-upload-outline" size={39} color={colors.green} />
            </View>
            <View className="ml-4 flex-1">
              <Text className="text-[17px] font-bold text-[#171717]">Upload Timetable</Text>
              <Text
                numberOfLines={2}
                className="mt-1 text-[13px] leading-5 text-[#666666]"
                selectable
              >
                {isProcessing
                  ? ocrMessage
                  : (uploadedFile?.name ?? "Upload or replace your semester timetable")}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={isProcessing}
              onPress={() => void handleUpload()}
              className="ml-2 flex-row items-center rounded-xl border border-[#20C878] bg-white px-3 py-2.5"
            >
              <Ionicons name="cloud-upload-outline" size={17} color={colors.green} />
              <Text className="ml-1.5 text-[13px] font-semibold text-[#20C878]">
                {isProcessing ? "Parsing" : "Upload"}
              </Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="link"
            onPress={() => {
              void Linking.openURL(
                "https://huggingface.co/llamaindex/OCRia-nano-1/blob/main/LICENSE",
              ).catch(() => Alert.alert("Link Error", "Could not open the OCRia model license."));
            }}
            className="mx-6 mt-3"
          >
            <Text className="text-[11px] text-[#858585]" selectable>
              OCRia-nano-1 by LlamaIndex · timetable stays on this device · model license
            </Text>
          </Pressable>

          <View className="mt-7">
            <View className="px-5">
              <SectionHeading
                title="All Classes"
                caption={
                  timetableQuery.isError
                    ? "Unavailable"
                    : timetableQuery.isPending
                      ? "Loading"
                      : allClasses.length === 0
                        ? "No classes"
                        : `${selectedDayClasses.length} ${selectedDayClasses.length === 1 ? "class" : "classes"}`
                }
              />
            </View>

            {timetableQuery.isError ? (
              <View className="mx-5 mt-3 rounded-[26px] bg-[#F6F7F9] px-6 py-6">
                <Text className="text-[15px] font-semibold text-[#171717]" selectable>
                  Timetable unavailable
                </Text>
                <Text className="mt-1 text-[12px] text-[#858585]" selectable>
                  Re-upload your timetable above to restore your class schedule.
                </Text>
              </View>
            ) : timetableQuery.isPending ? (
              <Text className="mx-5 mt-4 text-[13px] text-[#858585]">Loading classes…</Text>
            ) : allClasses.length === 0 ? (
              <View className="mx-5 mt-3 items-center rounded-[26px] bg-[#F6F7F9] px-6 py-8">
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white">
                  <Ionicons name="calendar-outline" size={22} color={colors.muted} />
                </View>
                <Text className="mt-3 text-[15px] font-semibold text-[#171717]">
                  No classes uploaded yet
                </Text>
                <Text className="mt-1 text-center text-[12px] text-[#858585]">
                  Upload your timetable above to see every class across the week.
                </Text>
              </View>
            ) : (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, gap: 8 }}
                >
                  {WEEKDAYS.map((weekday) => {
                    const active = selectedDay === weekday;
                    const count = allClasses.filter((item) => item.weekday === weekday).length;
                    return (
                      <Pressable
                        key={weekday}
                        accessibilityRole="button"
                        onPress={() => setSelectedDay(weekday)}
                        className="rounded-full px-3.5 py-1.5"
                        style={{
                          backgroundColor: active ? colors.ink : colors.soft,
                        }}
                      >
                        <Text
                          className="text-[12px] font-semibold"
                          style={{ color: active ? colors.white : colors.ink }}
                        >
                          {WEEKDAY_LABELS[weekday].slice(0, 3)}
                          {count > 0 ? ` (${count})` : ""}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View className="px-5 pt-5">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                      <Text className="text-[15px] font-bold text-[#171717]">
                        {selectedDayLabel}
                      </Text>
                      {selectedDay === todayWeekday ? (
                        <View
                          className="rounded-full px-2 py-0.5"
                          style={{ backgroundColor: "rgba(32, 200, 120, 0.14)" }}
                        >
                          <Text
                            className="text-[10px] font-semibold"
                            style={{ color: colors.green }}
                          >
                            Today
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text className="text-[12px] font-medium text-[#858585]">
                      {selectedDayClasses.length}{" "}
                      {selectedDayClasses.length === 1 ? "class" : "classes"}
                    </Text>
                  </View>

                  {selectedDayClasses.length === 0 ? (
                    <View className="mt-3 items-center rounded-[26px] bg-[#F6F7F9] px-6 py-8">
                      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white">
                        <Ionicons name="calendar-clear-outline" size={22} color={colors.muted} />
                      </View>
                      <Text className="mt-3 text-[15px] font-semibold text-[#171717]">
                        No classes on {selectedDayLabel}
                      </Text>
                      <Text className="mt-1 text-center text-[12px] text-[#858585]">
                        Select another day above to view your scheduled classes.
                      </Text>
                    </View>
                  ) : (
                    selectedDayClasses.map((classItem) => (
                      <ClassCard
                        key={classItem.id}
                        classItem={classItem}
                        status={
                          selectedDay === todayWeekday ? getClassStatus(classItem, now) : undefined
                        }
                        onSelect={(selected) =>
                          Alert.alert(
                            selected.name,
                            `${selectedDayLabel} · ${selected.start}–${selected.end} · ${selected.faculty} · ${selected.location}`,
                          )
                        }
                      />
                    ))
                  )}
                </View>
              </>
            )}
          </View>

          {allClasses.length === 0 ? (
            <View className="mt-8 items-center justify-center">
              <View className="relative h-[180px] w-[230px] items-center justify-center">
                <View className="h-[125px] w-[165px] overflow-hidden rounded-[24px] border-[5px] border-[#B7F2D1] bg-[#E8FAF0]">
                  <View className="h-7 w-full bg-[#20C878]" />
                  <View className="flex-row flex-wrap justify-center gap-2 px-3 py-3">
                    {Array.from({ length: 12 }, (_, index) => (
                      <View key={index} className="h-5 w-6 rounded-md bg-[#D1F5E1]" />
                    ))}
                  </View>
                </View>

                <View className="absolute left-[55px] top-3 h-8 w-3 rounded-full border-[4px] border-[#20C878] bg-white" />
                <View className="absolute right-[55px] top-3 h-8 w-3 rounded-full border-[4px] border-[#20C878] bg-white" />
                <View className="absolute bottom-1 right-4 h-[75px] w-[75px] items-center justify-center rounded-full border-[6px] border-[#20C878] bg-white">
                  <Ionicons name="time-outline" size={45} color={colors.green} />
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {ocrWebViewMounted && (
        <WebView<{}>
          ref={webViewRef}
          source={{ html: OCRIA_WEBVIEW_HTML, baseUrl: "https://esm.sh" }}
          onMessage={(event) => void handleOcrMessage(event)}
          onError={() => {
            setIsProcessing(false);
            setOcrWebViewMounted(false);
            ocrRuntimeReady.current = false;
            pendingBase64.current = null;
            ocriaStream.current?.handle.close();
            ocriaStream.current = null;
            Alert.alert("OCR Error", "Could not load the on-device OCR runtime.");
          }}
          style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
        />
      )}
    </View>
  );
}
