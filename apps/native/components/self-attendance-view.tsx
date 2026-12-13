import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  Pressable,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector, ScrollView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  FadeIn,
  FadeOut,
  interpolate,
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ToastBanner } from "@/components/ui/toast-banner";
import { colors, loadedFonts, radii } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import { getWeekdayFromDate } from "@/utils/display-helpers";
import {
  type AttendanceRecords,
  type AttendanceStatus,
  readSelfAttendance,
  saveSelfAttendance,
} from "@/utils/self-attendance-storage";
import { formatClassTime, sortClassesByTime } from "@/utils/timetable";
import { readTimetable } from "@/utils/timetable-storage";
import { useToastMessage } from "@/utils/use-toast-message";

type TabKey = "you" | "buddy";

function toDateKey(year: number, monthIndex: number, day: number) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

interface SubjectItem {
  key: string;
  code: string;
  name: string;
  time: string;
  room: string;
  attended: number;
  total: number;
  status: AttendanceStatus;
}

const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;
const CARD_STEP_DISTANCE = 108;
const STACK_EASING = Easing.bezier(0.2, 0, 0, 1);

interface TypefaceMap {
  heading: string;
  body: string;
  medium: string;
  label: string;
}

interface SubjectStackCardProps {
  subject: SubjectItem;
  index: number;
  activeIndex: number;
  totalCount: number;
  activeIdxSV: SharedValue<number>;
  dragY: SharedValue<number>;
  typeface: TypefaceMap;
  onSelect: (index: number) => void;
}

function SubjectStackCard({
  subject,
  index,
  activeIndex,
  totalCount,
  activeIdxSV,
  dragY,
  typeface,
  onSelect,
}: SubjectStackCardProps) {
  const offset = (index - activeIndex + totalCount) % totalCount;

  const animatedStyle = useAnimatedStyle(() => {
    const posOffset = (index - activeIdxSV.value + totalCount) % totalCount;
    const p = Math.max(-1, Math.min(1, -dragY.value / CARD_STEP_DISTANCE));

    let translateY = 190;
    let scale = 0.92;
    let opacity = 0;
    let zIndex = 10;

    if (p >= 0) {
      if (posOffset === 0) {
        translateY = interpolate(p, [0, 1], [0, -96], Extrapolation.CLAMP);
        scale = interpolate(p, [0, 1], [1, 0.94], Extrapolation.CLAMP);
        opacity = interpolate(p, [0, 0.72, 1], [1, 0.2, 0], Extrapolation.CLAMP);
        zIndex = 40;
      } else if (posOffset === 1) {
        translateY = interpolate(p, [0, 1], [108, 0], Extrapolation.CLAMP);
        scale = interpolate(p, [0, 1], [0.96, 1], Extrapolation.CLAMP);
        opacity = interpolate(p, [0, 1], [0.65, 1], Extrapolation.CLAMP);
        zIndex = 30;
      } else if (posOffset === 2) {
        translateY = interpolate(p, [0, 1], [190, 108], Extrapolation.CLAMP);
        scale = interpolate(p, [0, 1], [0.92, 0.96], Extrapolation.CLAMP);
        opacity = interpolate(p, [0, 1], [0, 0.65], Extrapolation.CLAMP);
        zIndex = 20;
      } else {
        translateY = -96;
        scale = 0.94;
        opacity = 0;
        zIndex = 10;
      }
    } else {
      if (posOffset === totalCount - 1) {
        translateY = interpolate(p, [-1, 0], [0, -96], Extrapolation.CLAMP);
        scale = interpolate(p, [-1, 0], [1, 0.94], Extrapolation.CLAMP);
        opacity = interpolate(p, [-1, -0.28, 0], [1, 0.2, 0], Extrapolation.CLAMP);
        zIndex = 40;
      } else if (posOffset === 0) {
        translateY = interpolate(p, [-1, 0], [108, 0], Extrapolation.CLAMP);
        scale = interpolate(p, [-1, 0], [0.96, 1], Extrapolation.CLAMP);
        opacity = interpolate(p, [-1, 0], [0.65, 1], Extrapolation.CLAMP);
        zIndex = 30;
      } else if (posOffset === 1) {
        translateY = interpolate(p, [-1, 0], [190, 108], Extrapolation.CLAMP);
        scale = interpolate(p, [-1, 0], [0.92, 0.96], Extrapolation.CLAMP);
        opacity = interpolate(p, [-1, 0], [0, 0.65], Extrapolation.CLAMP);
        zIndex = 20;
      } else {
        translateY = 190;
        scale = 0.92;
        opacity = 0;
        zIndex = 10;
      }
    }

    return {
      transform: [{ translateY }, { scale }],
      opacity,
      zIndex,
    };
  });

  const pct = subject.total > 0 ? Math.round((subject.attended / subject.total) * 100) : 0;
  const statusConfig =
    subject.status === "present"
      ? { label: "Present", bg: colors.labelMint, text: colors.ink }
      : subject.status === "absent"
        ? { label: "Absent", bg: colors.labelPeach, text: colors.ink }
        : { label: "Pending", bg: colors.chipFill, text: colors.inkSoft };

  return (
    <Animated.View
      style={[styles.stackCardContainer, animatedStyle]}
      pointerEvents={offset === 0 || offset === 1 ? "auto" : "none"}
    >
      <Pressable
        onPress={() => {
          if (offset !== 0) {
            onSelect(index);
          }
        }}
        style={styles.stackCard}
        accessibilityRole="button"
        accessibilityLabel={`${subject.code} ${subject.name}, ${statusConfig.label}, ${pct} percent`}
      >
        <View className="flex-row items-start justify-between gap-3 mb-1">
          <Text
            style={{
              color: colors.inkMuted,
              fontFamily: typeface.label,
              fontSize: 12,
              lineHeight: 14,
              letterSpacing: 0.6,
              textTransform: "uppercase",
              fontVariant: ["tabular-nums"],
            }}
          >
            {subject.code} · {subject.time}
          </Text>
          <View className="rounded-full px-3 py-1" style={{ backgroundColor: statusConfig.bg }}>
            <Text
              style={{
                color: statusConfig.text,
                fontFamily: typeface.label,
                fontSize: 12,
                lineHeight: 14,
              }}
            >
              {statusConfig.label}
            </Text>
          </View>
        </View>

        <Text
          style={{
            color: colors.ink,
            fontFamily: typeface.label,
            fontSize: 17,
            lineHeight: 24,
            marginBottom: 4,
          }}
        >
          {subject.name}
        </Text>

        <View className="flex-row items-center justify-between gap-3">
          <Text
            numberOfLines={1}
            style={{
              color: colors.inkMuted,
              fontFamily: typeface.body,
              fontSize: 14,
              lineHeight: 20,
              flex: 1,
            }}
          >
            {subject.room}
          </Text>
          <Text
            style={{
              color: colors.ink,
              fontFamily: typeface.label,
              fontSize: 12,
              lineHeight: 14,
              fontVariant: ["tabular-nums"],
            }}
          >
            {pct}% ({subject.attended}/{subject.total})
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function SelfAttendanceView({ onClose }: { onClose?: () => void }) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { data: session } = authClient.useSession();
  const ownerKey = session?.user?.id;
  const typeface: TypefaceMap = loadedFonts;

  const queryClient = useQueryClient();
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const syncDate = () => {
      const now = new Date();
      setToday((prev) =>
        toDateKey(prev.getFullYear(), prev.getMonth(), prev.getDate()) ===
        toDateKey(now.getFullYear(), now.getMonth(), now.getDate())
          ? prev
          : now,
      );
    };
    const interval = setInterval(syncDate, 60_000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") syncDate();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, []);

  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDay = today.getDate();
  const todayKey = toDateKey(todayYear, todayMonth, todayDay);
  const todayWeekday = getWeekdayFromDate(today);

  const timetableQuery = useQuery({
    queryKey: ["timetable", ownerKey ?? "default"],
    queryFn: () => readTimetable(ownerKey),
  });
  const attendanceQuery = useQuery({
    queryKey: ["self-attendance", ownerKey ?? "default"],
    queryFn: () => readSelfAttendance(ownerKey),
  });

  const allClasses = timetableQuery.data ?? [];
  const records = attendanceQuery.data ?? {};

  const subjects: SubjectItem[] = useMemo(() => {
    const todaysSessions = sortClassesByTime(
      allClasses.filter((session) => session.weekday === todayWeekday),
    );
    return todaysSessions.map((session) => {
      const displayCode = session.code.trim() || session.id;
      const recordKey = session.id;
      let attended = 0;
      let total = 0;
      for (const dayRecords of Object.values(records)) {
        const dayStatus = dayRecords[recordKey] ?? dayRecords[displayCode];
        if (dayStatus === "present") {
          attended += 1;
          total += 1;
        } else if (dayStatus === "absent") {
          total += 1;
        }
      }
      const formatted = formatClassTime(session.start);
      const metaParts = [session.location, session.faculty].filter(
        (part) => part.trim().length > 0,
      );
      return {
        key: recordKey,
        code: displayCode,
        name: session.name,
        time: formatted.period ? `${formatted.time} ${formatted.period}` : formatted.time,
        room: metaParts.length > 0 ? metaParts.join(" · ") : "Scheduled class",
        attended,
        total,
        status: records[todayKey]?.[recordKey] ?? records[todayKey]?.[displayCode] ?? "pending",
      };
    });
  }, [allClasses, records, todayKey, todayWeekday]);

  const [activeTab, setActiveTab] = useState<TabKey>("you");
  const [viewDate, setViewDate] = useState(() => new Date(todayYear, todayMonth, 1));
  const [activeSubjectIdx, setActiveSubjectIdx] = useState(0);
  const { toastMessage, showToast } = useToastMessage();

  const activeIdxSV = useSharedValue(0);
  const dragY = useSharedValue(0);

  useEffect(() => {
    if (subjects.length === 0) {
      activeIdxSV.value = 0;
      dragY.value = 0;
      setActiveSubjectIdx(0);
    } else if (activeSubjectIdx >= subjects.length) {
      activeIdxSV.value = 0;
      dragY.value = 0;
      setActiveSubjectIdx(0);
    }
  }, [subjects.length, activeSubjectIdx, activeIdxSV, dragY]);

  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Tab indicator animation
  const tabWidth = windowWidth / 2;
  const tabIndicatorX = useSharedValue(0);

  useEffect(() => {
    tabIndicatorX.value = withSpring(activeTab === "you" ? 0 : tabWidth, {
      damping: 22,
      stiffness: 240,
      mass: 0.8,
    });
  }, [activeTab, tabWidth, tabIndicatorX]);

  const tabIndicatorStyle = useAnimatedStyle(() => ({
    width: tabWidth,
    transform: [{ translateX: tabIndicatorX.value }],
  }));

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    };
  }, []);

  const triggerHaptic = useCallback(
    (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
      void Haptics.impactAsync(style).catch(() => {});
    },
    [],
  );

  const onIndexCommitted = useCallback(
    (nextIdx: number) => {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
      setActiveSubjectIdx(nextIdx);
    },
    [triggerHaptic],
  );

  const stepStack = useCallback(
    (delta: number) => {
      const total = subjects.length;
      if (total <= 1) return;
      const step = delta > 0 ? 1 : -1;
      dragY.value = withTiming(
        -step * CARD_STEP_DISTANCE,
        { duration: 220, easing: STACK_EASING },
        (finished) => {
          if (finished) {
            const next = (activeIdxSV.value + step + total) % total;
            activeIdxSV.value = next;
            dragY.value = 0;
            runOnJS(onIndexCommitted)(next);
          }
        },
      );
    },
    [activeIdxSV, dragY, onIndexCommitted, subjects.length],
  );

  const selectStackCard = useCallback(
    (idx: number) => {
      if (idx === activeSubjectIdx) return;
      const forward = (idx - activeSubjectIdx + subjects.length) % subjects.length;
      stepStack(forward <= subjects.length / 2 ? 1 : -1);
    },
    [activeSubjectIdx, stepStack, subjects.length],
  );

  // Responsive UI-thread vertical swipe gesture on the card stack
  const stackPanGesture = useMemo(() => {
    const total = subjects.length;
    return Gesture.Pan()
      .enabled(total > 1)
      .activeOffsetY([-4, 4])
      .failOffsetX([-25, 25])
      .onUpdate((event) => {
        const clamped = Math.max(
          -CARD_STEP_DISTANCE * 1.15,
          Math.min(CARD_STEP_DISTANCE * 1.15, event.translationY),
        );
        dragY.value = clamped;
      })
      .onEnd((event) => {
        if (event.translationY < -28 || event.velocityY < -220) {
          dragY.value = withTiming(
            -CARD_STEP_DISTANCE,
            { duration: 160, easing: Easing.out(Easing.cubic) },
            (finished) => {
              if (finished) {
                const next = (activeIdxSV.value + 1) % total;
                activeIdxSV.value = next;
                dragY.value = 0;
                runOnJS(onIndexCommitted)(next);
              }
            },
          );
        } else if (event.translationY > 28 || event.velocityY > 220) {
          dragY.value = withTiming(
            CARD_STEP_DISTANCE,
            { duration: 160, easing: Easing.out(Easing.cubic) },
            (finished) => {
              if (finished) {
                const next = (activeIdxSV.value - 1 + total) % total;
                activeIdxSV.value = next;
                dragY.value = 0;
                runOnJS(onIndexCommitted)(next);
              }
            },
          );
        } else {
          dragY.value = withSpring(0, { damping: 22, stiffness: 320 });
        }
      });
  }, [activeIdxSV, dragY, onIndexCommitted, subjects.length]);

  const handleMarkSubject = useCallback(
    (status: "present" | "absent") => {
      const targetSubject = subjects[activeSubjectIdx];
      if (!targetSubject) return;

      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);

      const currentRecords =
        queryClient.getQueryData<AttendanceRecords>(["self-attendance", ownerKey ?? "default"]) ??
        records;
      const nextRecords: AttendanceRecords = {
        ...currentRecords,
        [todayKey]: {
          ...currentRecords[todayKey],
          [targetSubject.key]: status,
        },
      };

      queryClient.setQueryData(["self-attendance", ownerKey ?? "default"], nextRecords);
      void saveSelfAttendance(nextRecords, ownerKey);

      if (status === "present") {
        setViewDate(new Date(todayYear, todayMonth, 1));
      }

      showToast(`${targetSubject.code} marked ${status}`);

      if (subjects.length > 1) {
        if (autoAdvanceTimerRef.current) {
          clearTimeout(autoAdvanceTimerRef.current);
        }
        autoAdvanceTimerRef.current = setTimeout(() => {
          stepStack(1);
        }, 280);
      }
    },
    [
      activeSubjectIdx,
      ownerKey,
      queryClient,
      records,
      showToast,
      stepStack,
      subjects,
      todayKey,
      todayMonth,
      todayYear,
      triggerHaptic,
    ],
  );

  const handleShare = useCallback(async () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    try {
      const result = await Share.share({
        message: "Check out my CampusOS attendance summary!",
      });
      if (result.action === Share.sharedAction) {
        showToast("Attendance summary shared");
      }
    } catch {
      showToast("Unable to open share sheet");
    }
  }, [showToast, triggerHaptic]);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();
  const monthLabel = useMemo(
    () => viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase(),
    [viewDate],
  );
  const daysInMonth = useMemo(
    () => new Date(viewYear, viewMonth + 1, 0).getDate(),
    [viewYear, viewMonth],
  );
  const startDay = useMemo(() => new Date(viewYear, viewMonth, 1).getDay(), [viewYear, viewMonth]);

  const attendedSet = useMemo(() => {
    const set = new Set<number>();
    for (let day = 1; day <= daysInMonth; day++) {
      const dayRecords = records[toDateKey(viewYear, viewMonth, day)];
      if (dayRecords && Object.values(dayRecords).some((status) => status === "present")) {
        set.add(day);
      }
    }
    return set;
  }, [daysInMonth, records, viewMonth, viewYear]);

  const calendarCells = useMemo(() => {
    const cells: Array<{ key: string; day: number | null }> = [];
    for (let i = 0; i < startDay; i++) {
      cells.push({ key: `empty-${i}`, day: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ key: `day-${day}`, day });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ key: `pad-${cells.length}`, day: null });
    }
    return cells;
  }, [daysInMonth, startDay]);

  const streakLabel = attendedSet.size > 0 ? `${attendedSet.size} day streak` : "No check-ins yet";

  return (
    <View className="flex-1" style={{ backgroundColor: colors.canvas }}>
      {/* Top App Header */}
      <View
        className="px-4 pb-3 flex-row items-center justify-between"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => {
              if (onClose) {
                onClose();
              } else {
                router.back();
              }
            }}
            style={styles.iconButton}
          >
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </Pressable>
          <Text
            style={{
              color: colors.ink,
              fontFamily: typeface.heading,
              fontSize: 24,
              lineHeight: 32,
              letterSpacing: -0.5,
            }}
          >
            Attendance
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Attendance policy help"
          onPress={() => {
            triggerHaptic();
            showToast("Scroll subject cards to mark Present or Absent");
          }}
          style={styles.iconButton}
        >
          <Ionicons name="help-circle-outline" size={21} color={colors.ink} />
        </Pressable>
      </View>

      {/* Tabs */}
      <View
        className="relative border-b"
        style={{
          borderBottomColor: colors.hairline,
          backgroundColor: colors.canvas,
        }}
      >
        <View className="flex-row">
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "you" }}
            onPress={() => {
              triggerHaptic();
              setActiveTab("you");
            }}
            className="flex-1 flex-row items-center justify-center py-3"
          >
            <Text
              style={{
                color: activeTab === "you" ? colors.ink : colors.inkMuted,
                fontFamily: typeface.label,
                fontSize: 12,
                lineHeight: 14,
                letterSpacing: 0.8,
                textTransform: "uppercase",
              }}
            >
              YOU
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "buddy" }}
            onPress={() => {
              triggerHaptic();
              setActiveTab("buddy");
            }}
            className="flex-1 flex-row items-center justify-center gap-2 py-3"
          >
            <Text
              style={{
                color: activeTab === "buddy" ? colors.ink : colors.inkMuted,
                fontFamily: typeface.label,
                fontSize: 12,
                lineHeight: 14,
                letterSpacing: 0.8,
                textTransform: "uppercase",
              }}
            >
              BUDDY
            </Text>
            <View
              className="px-1.5 py-0.5"
              style={{
                backgroundColor: colors.chipFill,
                borderRadius: radii.xs,
              }}
            >
              <Text
                style={{
                  color: colors.inkSoft,
                  fontFamily: typeface.label,
                  fontSize: 12,
                  lineHeight: 14,
                  fontVariant: ["tabular-nums"],
                }}
              >
                0
              </Text>
            </View>
          </Pressable>
        </View>

        <Animated.View
          style={[
            {
              position: "absolute",
              bottom: 0,
              left: 0,
              height: 2,
              backgroundColor: colors.primary,
            },
            tabIndicatorStyle,
          ]}
        />
      </View>

      {/* Tab Content */}
      {activeTab === "you" ? (
        <Animated.View
          key="panel-you"
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(140)}
          className="flex-1"
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              paddingHorizontal: 16,
              paddingTop: 20,
              paddingBottom: Math.max(insets.bottom, 20) + 12,
              justifyContent: "space-between",
              gap: 22,
            }}
          >
            {/* Attendance Calendar Section */}
            <View className="gap-3">
              <View className="flex-row items-center justify-between gap-2">
                <Text
                  style={{
                    color: colors.inkMuted,
                    fontFamily: typeface.label,
                    fontSize: 12,
                    lineHeight: 14,
                    letterSpacing: 1.1,
                    textTransform: "uppercase",
                  }}
                >
                  ATTENDANCE CALENDAR
                </Text>

                <View
                  className="rounded-full px-3 py-1"
                  style={{ backgroundColor: colors.labelPeach }}
                >
                  <Text
                    style={{
                      color: colors.ink,
                      fontFamily: typeface.label,
                      fontSize: 12,
                      lineHeight: 14,
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {streakLabel}
                  </Text>
                </View>
              </View>

              {/* Calendar Card */}
              <View style={styles.calendarCard}>
                {/* Month Header */}
                <View className="flex-row items-center justify-between mb-5">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Previous month"
                    onPress={() => {
                      triggerHaptic();
                      setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
                    }}
                    className="w-9 h-9 rounded-full items-center justify-center"
                  >
                    <Ionicons name="chevron-back" size={20} color={colors.inkMuted} />
                  </Pressable>

                  <Text
                    style={{
                      color: colors.ink,
                      fontFamily: typeface.label,
                      fontSize: 17,
                      lineHeight: 24,
                      letterSpacing: 0.6,
                      textTransform: "uppercase",
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {monthLabel}
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next month"
                    onPress={() => {
                      triggerHaptic();
                      setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
                    }}
                    className="w-9 h-9 rounded-full items-center justify-center"
                  >
                    <Ionicons name="chevron-forward" size={20} color={colors.inkMuted} />
                  </Pressable>
                </View>

                {/* Weekday Headers */}
                <View className="flex-row mb-2">
                  {WEEKDAYS.map((dayName) => (
                    <View key={dayName} className="flex-1 items-center py-1">
                      <Text
                        style={{
                          color: colors.inkMuted,
                          fontFamily: typeface.label,
                          fontSize: 12,
                          lineHeight: 14,
                        }}
                      >
                        {dayName}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Calendar Grid */}
                <View className="gap-y-1">
                  {Array.from({ length: calendarCells.length / 7 }, (_, rowIdx) => (
                    <View key={`row-${rowIdx}`} className="flex-row">
                      {calendarCells.slice(rowIdx * 7, rowIdx * 7 + 7).map((cell) => {
                        if (cell.day === null) {
                          return <View key={cell.key} className="flex-1 h-10" />;
                        }

                        const day = cell.day;
                        const col = (startDay + day - 1) % 7;
                        const isToday =
                          viewYear === todayYear && viewMonth === todayMonth && day === todayDay;
                        const isAttended = attendedSet.has(day);
                        const prevAttended = day > 1 && col !== 0 && attendedSet.has(day - 1);
                        const nextAttended =
                          day < daysInMonth && col !== 6 && attendedSet.has(day + 1);

                        const radiusStyle = isAttended
                          ? {
                              borderTopLeftRadius: prevAttended ? 0 : 9999,
                              borderBottomLeftRadius: prevAttended ? 0 : 9999,
                              borderTopRightRadius: nextAttended ? 0 : 9999,
                              borderBottomRightRadius: nextAttended ? 0 : 9999,
                            }
                          : { borderRadius: 9999 };

                        return (
                          <Pressable
                            key={cell.key}
                            accessibilityRole="button"
                            accessibilityLabel={`${monthLabel} ${day}${isAttended ? ", present" : ""}`}
                            onPress={() => {
                              triggerHaptic();
                              const monthName = monthLabel.split(" ")[0];
                              if (isAttended) {
                                showToast(`Present on ${monthName} ${day}`);
                              } else {
                                showToast(`No session logged for ${monthName} ${day}`);
                              }
                            }}
                            className="flex-1 h-10 items-center justify-center"
                            style={[
                              isAttended && {
                                backgroundColor: colors.haloAmber,
                              },
                              !isAttended &&
                                isToday && {
                                  borderWidth: 1,
                                  borderColor: colors.keycapLine,
                                },
                              isAttended &&
                                nextAttended && {
                                  borderRightWidth: StyleSheet.hairlineWidth,
                                  borderRightColor: "rgba(33, 33, 35, 0.12)",
                                },
                              radiusStyle,
                            ]}
                          >
                            <Text
                              style={{
                                color: isAttended || isToday ? colors.ink : colors.inkMuted,
                                fontFamily: isAttended || isToday ? typeface.label : typeface.body,
                                fontSize: 14,
                                lineHeight: 20,
                                fontVariant: ["tabular-nums"],
                              }}
                            >
                              {day}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </View>

              {/* Legend */}
              <View className="flex-row items-center justify-center gap-2 pt-1">
                <View
                  className="w-4 h-4"
                  style={{
                    backgroundColor: colors.haloAmber,
                    borderRadius: radii.xs,
                  }}
                />
                <Text
                  style={{
                    color: colors.inkMuted,
                    fontFamily: typeface.label,
                    fontSize: 12,
                    lineHeight: 14,
                    letterSpacing: 1.1,
                    textTransform: "uppercase",
                  }}
                >
                  ATTENDANCE MARKED
                </Text>
              </View>
            </View>

            {/* Today's Subjects Card Stack */}
            <View className="gap-3">
              <View className="flex-row items-center justify-between gap-2">
                <Text
                  style={{
                    color: colors.inkMuted,
                    fontFamily: typeface.label,
                    fontSize: 12,
                    lineHeight: 14,
                    letterSpacing: 1.1,
                    textTransform: "uppercase",
                  }}
                >
                  TODAY'S SUBJECTS
                </Text>

                <View className="flex-row items-center gap-2">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Previous subject"
                    disabled={subjects.length <= 1}
                    onPress={() => stepStack(-1)}
                    style={[styles.stackArrowButton, subjects.length <= 1 && { opacity: 0.4 }]}
                  >
                    <Ionicons name="chevron-up" size={16} color={colors.inkMuted} />
                  </Pressable>

                  <Text
                    style={{
                      color: colors.inkSoft,
                      fontFamily: typeface.label,
                      fontSize: 12,
                      lineHeight: 14,
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {subjects.length > 0 ? `${activeSubjectIdx + 1} / ${subjects.length}` : "0 / 0"}
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next subject"
                    disabled={subjects.length <= 1}
                    onPress={() => stepStack(1)}
                    style={[styles.stackArrowButton, subjects.length <= 1 && { opacity: 0.4 }]}
                  >
                    <Ionicons name="chevron-down" size={16} color={colors.inkMuted} />
                  </Pressable>
                </View>
              </View>

              {subjects.length > 0 ? (
                <GestureDetector gesture={stackPanGesture}>
                  <View style={styles.stackViewport}>
                    {subjects.map((subj, idx) => (
                      <SubjectStackCard
                        key={subj.key}
                        subject={subj}
                        index={idx}
                        activeIndex={activeSubjectIdx}
                        totalCount={subjects.length}
                        activeIdxSV={activeIdxSV}
                        dragY={dragY}
                        typeface={typeface}
                        onSelect={selectStackCard}
                      />
                    ))}
                  </View>
                </GestureDetector>
              ) : (
                <View style={styles.stackCard}>
                  <Text
                    style={{
                      color: colors.ink,
                      fontFamily: typeface.label,
                      fontSize: 16,
                      lineHeight: 22,
                      marginBottom: 4,
                    }}
                  >
                    {allClasses.length === 0
                      ? "No timetable uploaded yet"
                      : "No classes scheduled today"}
                  </Text>
                  <Text
                    style={{
                      color: colors.inkMuted,
                      fontFamily: typeface.body,
                      fontSize: 14,
                      lineHeight: 20,
                    }}
                  >
                    {allClasses.length === 0
                      ? "Upload your timetable in the Class tab to track daily subjects here."
                      : "Check the Class tab to view your weekly timetable."}
                  </Text>
                </View>
              )}
            </View>

            {/* Present & Absent Action Row */}
            <View className="items-center gap-3 pb-2">
              <View className="flex-row gap-3 w-full">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mark Present"
                  disabled={subjects.length === 0}
                  onPress={() => handleMarkSubject("present")}
                  style={({ pressed }) => [
                    styles.presentButton,
                    subjects.length === 0 && { opacity: 0.45 },
                    pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={18} color={colors.onPrimary} />
                  <Text
                    style={{
                      color: colors.onPrimary,
                      fontFamily: typeface.label,
                      fontSize: 16,
                      lineHeight: 24,
                    }}
                  >
                    Present
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mark Absent"
                  disabled={subjects.length === 0}
                  onPress={() => handleMarkSubject("absent")}
                  style={({ pressed }) => [
                    styles.absentButton,
                    subjects.length === 0 && { opacity: 0.45 },
                    pressed && {
                      backgroundColor: colors.labelPeach,
                      transform: [{ scale: 0.985 }],
                    },
                  ]}
                >
                  <Ionicons name="close-circle" size={18} color={colors.ink} />
                  <Text
                    style={{
                      color: colors.ink,
                      fontFamily: typeface.label,
                      fontSize: 16,
                      lineHeight: 24,
                    }}
                  >
                    Absent
                  </Text>
                </Pressable>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share Your Calendar"
                onPress={handleShare}
                style={({ pressed }) => [
                  styles.shareButton,
                  pressed && { backgroundColor: colors.canvasSoft },
                ]}
              >
                <Ionicons name="share-outline" size={18} color={colors.surfaceBlack} />
                <Text
                  style={{
                    color: colors.surfaceBlack,
                    fontFamily: typeface.medium,
                    fontSize: 16,
                    lineHeight: 24,
                  }}
                >
                  Share Your Calendar
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </Animated.View>
      ) : (
        <Animated.View
          key="panel-buddy"
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(140)}
          className="flex-1"
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 20,
              paddingBottom: Math.max(insets.bottom, 20) + 12,
              gap: 16,
            }}
          >
            <View className="flex-row items-center justify-between gap-2">
              <Text
                style={{
                  color: colors.inkMuted,
                  fontFamily: typeface.label,
                  fontSize: 12,
                  lineHeight: 14,
                  letterSpacing: 1.1,
                  textTransform: "uppercase",
                }}
              >
                STUDY BUDDIES
              </Text>
              <View className="rounded-full px-3 py-1" style={{ backgroundColor: colors.chipFill }}>
                <Text
                  style={{
                    color: colors.inkSoft,
                    fontFamily: typeface.label,
                    fontSize: 12,
                    lineHeight: 14,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  Coming soon
                </Text>
              </View>
            </View>

            <View style={styles.emptySubjectsCard}>
              <Ionicons name="people-outline" size={26} color={colors.inkMuted} />
              <Text
                style={{
                  color: colors.ink,
                  fontFamily: typeface.label,
                  fontSize: 15,
                  lineHeight: 20,
                  marginTop: 10,
                }}
              >
                No study buddies connected
              </Text>
              <Text
                style={{
                  color: colors.inkMuted,
                  fontFamily: typeface.body,
                  fontSize: 13,
                  lineHeight: 18,
                  textAlign: "center",
                  marginTop: 4,
                }}
              >
                Peer attendance sharing will appear here once enabled on the server.
              </Text>
            </View>
          </ScrollView>
        </Animated.View>
      )}

      <ToastBanner message={toastMessage} bottomOffset={Math.max(insets.bottom, 16) + 12} />
    </View>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  calendarCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 20,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  stackArrowButton: {
    width: 28,
    height: 28,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  stackViewport: {
    height: 184,
    position: "relative",
    overflow: "hidden",
  },
  stackCardContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
  },
  stackCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  presentButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.xl,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 3,
  },
  absentButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  shareButton: {
    minHeight: 48,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  emptySubjectsCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    padding: 20,
    alignItems: "center",
  },
});
