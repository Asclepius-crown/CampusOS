import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from "@expo-google-fonts/inter";
import { Newsreader_500Medium } from "@expo-google-fonts/newsreader";
import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  ScrollView,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  interpolate,
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts as fallbackFonts, radii } from "@/constants/theme";

type TabKey = "you" | "buddy";
type AttendanceStatus = "pending" | "present" | "absent";

interface MonthData {
  label: string;
  year: number;
  month: number;
  daysInMonth: number;
  startDay: number;
  attended: number[];
}

interface SubjectItem {
  code: string;
  name: string;
  time: string;
  room: string;
  attended: number;
  total: number;
  status: AttendanceStatus;
}

interface BuddyItem {
  initials: string;
  name: string;
  checkedIn: string;
  streak: string;
  avatarBg: string;
  streakActive: boolean;
}

const MONTHS: MonthData[] = [
  {
    label: "NOVEMBER 2026",
    year: 2026,
    month: 10,
    daysInMonth: 30,
    startDay: 0,
    attended: [
      2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 23, 24, 25, 30,
    ],
  },
  {
    label: "DECEMBER 2026",
    year: 2026,
    month: 11,
    daysInMonth: 31,
    startDay: 2,
    attended: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
  {
    label: "JANUARY 2027",
    year: 2027,
    month: 0,
    daysInMonth: 31,
    startDay: 5,
    attended: [],
  },
];

const INITIAL_SUBJECTS: SubjectItem[] = [
  {
    code: "CS 301",
    name: "Algorithms & Data",
    time: "09:00 AM",
    room: "Hall B · Prof. R. Nair",
    attended: 22,
    total: 25,
    status: "pending",
  },
  {
    code: "DES 210",
    name: "Design Systems Studio",
    time: "11:00 AM",
    room: "Studio 4B · Prof. E. Vance",
    attended: 17,
    total: 18,
    status: "pending",
  },
  {
    code: "MATH 240",
    name: "Linear Algebra",
    time: "01:30 PM",
    room: "Room 204 · Dr. K. Zhou",
    attended: 18,
    total: 22,
    status: "pending",
  },
  {
    code: "HIST 115",
    name: "Modern Architecture",
    time: "03:30 PM",
    room: "Aud. 1 · Prof. M. Solis",
    attended: 19,
    total: 21,
    status: "pending",
  },
];

const BUDDIES: BuddyItem[] = [
  {
    initials: "MC",
    name: "Maya Chen",
    checkedIn: "Checked in 8:42 AM",
    streak: "11d",
    avatarBg: colors.labelPeach,
    streakActive: true,
  },
  {
    initials: "SA",
    name: "Sofia Alvarez",
    checkedIn: "Checked in 8:55 AM",
    streak: "11d",
    avatarBg: colors.labelSky,
    streakActive: true,
  },
  {
    initials: "AB",
    name: "Ava Brooks",
    checkedIn: "Checked in 9:04 AM",
    streak: "10d",
    avatarBg: colors.labelMint,
    streakActive: true,
  },
  {
    initials: "LP",
    name: "Liam Patel",
    checkedIn: "Checked in 9:10 AM",
    streak: "9d",
    avatarBg: colors.chipFill,
    streakActive: false,
  },
  {
    initials: "NK",
    name: "Noah Kim",
    checkedIn: "Checked in 9:18 AM",
    streak: "7d",
    avatarBg: colors.chipFill,
    streakActive: false,
  },
];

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
        opacity = interpolate(
          p,
          [0, 0.72, 1],
          [1, 0.2, 0],
          Extrapolation.CLAMP,
        );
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
        opacity = interpolate(
          p,
          [-1, -0.28, 0],
          [1, 0.2, 0],
          Extrapolation.CLAMP,
        );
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

  const pct = Math.round((subject.attended / subject.total) * 100);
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
          <View
            className="rounded-full px-3 py-1"
            style={{ backgroundColor: statusConfig.bg }}
          >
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

  const [designFontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Newsreader_500Medium,
  });

  const typeface: TypefaceMap = designFontsLoaded
    ? {
        heading: "Newsreader_500Medium",
        body: "Inter_400Regular",
        medium: "Inter_500Medium",
        label: "Inter_600SemiBold",
      }
    : {
        heading: fallbackFonts.serif ?? "serif",
        body: fallbackFonts.sans ?? "sans-serif",
        medium: fallbackFonts.sans ?? "sans-serif",
        label: fallbackFonts.sans ?? "sans-serif",
      };

  const [activeTab, setActiveTab] = useState<TabKey>("you");
  const [currentMonthIdx, setCurrentMonthIdx] = useState(1);
  const [dec12Checked, setDec12Checked] = useState(false);
  const [subjects, setSubjects] = useState<SubjectItem[]>(INITIAL_SUBJECTS);
  const [activeSubjectIdx, setActiveSubjectIdx] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeIdxSV = useSharedValue(0);
  const dragY = useSharedValue(0);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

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
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (autoAdvanceTimerRef.current)
        clearTimeout(autoAdvanceTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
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
      const forward =
        (idx - activeSubjectIdx + subjects.length) % subjects.length;
      stepStack(forward <= subjects.length / 2 ? 1 : -1);
    },
    [activeSubjectIdx, stepStack, subjects.length],
  );

  // Responsive UI-thread vertical swipe gesture on the card stack
  const stackPanGesture = useMemo(() => {
    const total = subjects.length;
    return Gesture.Pan()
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
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);

      const targetSubject = subjects[activeSubjectIdx];
      if (!targetSubject) return;

      setSubjects((prev) =>
        prev.map((subj, idx) => {
          if (idx !== activeSubjectIdx) return subj;
          let nextAttended = subj.attended;
          let nextTotal = subj.total;
          if (subj.status === "pending") {
            nextTotal += 1;
            if (status === "present") nextAttended += 1;
          } else if (subj.status !== status) {
            if (status === "present") nextAttended += 1;
            else nextAttended = Math.max(0, nextAttended - 1);
          }
          return {
            ...subj,
            attended: nextAttended,
            total: nextTotal,
            status,
          };
        }),
      );

      if (status === "present" && !dec12Checked) {
        setDec12Checked(true);
        setCurrentMonthIdx(1);
      }

      showToast(`${targetSubject.code} marked ${status}`);

      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
      autoAdvanceTimerRef.current = setTimeout(() => {
        stepStack(1);
      }, 280);
    },
    [
      activeSubjectIdx,
      dec12Checked,
      showToast,
      stepStack,
      subjects,
      triggerHaptic,
    ],
  );

  const handleShare = useCallback(async () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Share.share({
        message: "Check out my CampusOS attendance streak!",
      });
    } catch {
      // Fallback to toast notification
    }
    showToast("Calendar link copied to clipboard");
  }, [showToast, triggerHaptic]);

  const currentMonth = MONTHS[currentMonthIdx];
  const attendedSet = useMemo(() => {
    const set = new Set(currentMonth.attended);
    if (currentMonthIdx === 1 && dec12Checked) {
      set.add(12);
    }
    return set;
  }, [currentMonth, currentMonthIdx, dec12Checked]);

  const calendarCells = useMemo(() => {
    const cells: Array<{ key: string; day: number | null }> = [];
    for (let i = 0; i < currentMonth.startDay; i++) {
      cells.push({ key: `empty-${i}`, day: null });
    }
    for (let day = 1; day <= currentMonth.daysInMonth; day++) {
      cells.push({ key: `day-${day}`, day });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ key: `pad-${cells.length}`, day: null });
    }
    return cells;
  }, [currentMonth]);

  const streakLabel =
    attendedSet.size > 0
      ? `${attendedSet.size} day streak`
      : "No check-ins yet";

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
                5/5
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
                      if (currentMonthIdx > 0) {
                        triggerHaptic();
                        setCurrentMonthIdx((prev) => prev - 1);
                      }
                    }}
                    className="w-9 h-9 rounded-full items-center justify-center"
                    style={{ opacity: currentMonthIdx > 0 ? 1 : 0.35 }}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={20}
                      color={colors.inkMuted}
                    />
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
                    {currentMonth.label}
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next month"
                    onPress={() => {
                      if (currentMonthIdx < MONTHS.length - 1) {
                        triggerHaptic();
                        setCurrentMonthIdx((prev) => prev + 1);
                      }
                    }}
                    className="w-9 h-9 rounded-full items-center justify-center"
                    style={{
                      opacity: currentMonthIdx < MONTHS.length - 1 ? 1 : 0.35,
                    }}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={colors.inkMuted}
                    />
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
                  {Array.from(
                    { length: calendarCells.length / 7 },
                    (_, rowIdx) => (
                      <View key={`row-${rowIdx}`} className="flex-row">
                        {calendarCells
                          .slice(rowIdx * 7, rowIdx * 7 + 7)
                          .map((cell) => {
                            if (cell.day === null) {
                              return (
                                <View key={cell.key} className="flex-1 h-10" />
                              );
                            }

                            const day = cell.day;
                            const col = (currentMonth.startDay + day - 1) % 7;
                            const isAttended = attendedSet.has(day);
                            const prevAttended =
                              day > 1 && col !== 0 && attendedSet.has(day - 1);
                            const nextAttended =
                              day < currentMonth.daysInMonth &&
                              col !== 6 &&
                              attendedSet.has(day + 1);

                            const radiusStyle = isAttended
                              ? {
                                  borderTopLeftRadius: prevAttended ? 0 : 9999,
                                  borderBottomLeftRadius: prevAttended
                                    ? 0
                                    : 9999,
                                  borderTopRightRadius: nextAttended ? 0 : 9999,
                                  borderBottomRightRadius: nextAttended
                                    ? 0
                                    : 9999,
                                }
                              : { borderRadius: 9999 };

                            return (
                              <Pressable
                                key={cell.key}
                                accessibilityRole="button"
                                accessibilityLabel={`${currentMonth.label} ${day}${isAttended ? ", present" : ""}`}
                                onPress={() => {
                                  triggerHaptic();
                                  const monthName =
                                    currentMonth.label.split(" ")[0];
                                  if (isAttended) {
                                    showToast(`Present on ${monthName} ${day}`);
                                  } else {
                                    showToast(
                                      `No session logged for ${monthName} ${day}`,
                                    );
                                  }
                                }}
                                className="flex-1 h-10 items-center justify-center"
                                style={[
                                  isAttended && {
                                    backgroundColor: colors.haloAmber,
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
                                    color: isAttended
                                      ? colors.ink
                                      : colors.inkMuted,
                                    fontFamily: isAttended
                                      ? typeface.label
                                      : typeface.body,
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
                    ),
                  )}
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
                    onPress={() => stepStack(-1)}
                    style={styles.stackArrowButton}
                  >
                    <Ionicons
                      name="chevron-up"
                      size={16}
                      color={colors.inkMuted}
                    />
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
                    {activeSubjectIdx + 1} / {subjects.length}
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next subject"
                    onPress={() => stepStack(1)}
                    style={styles.stackArrowButton}
                  >
                    <Ionicons
                      name="chevron-down"
                      size={16}
                      color={colors.inkMuted}
                    />
                  </Pressable>
                </View>
              </View>

              <GestureDetector gesture={stackPanGesture}>
                <View style={styles.stackViewport}>
                  {subjects.map((subj, idx) => (
                    <SubjectStackCard
                      key={subj.code}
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
            </View>

            {/* Present & Absent Action Row */}
            <View className="items-center gap-3 pb-2">
              <View className="flex-row gap-3 w-full">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mark Present"
                  onPress={() => handleMarkSubject("present")}
                  style={({ pressed }) => [
                    styles.presentButton,
                    pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
                  ]}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={colors.onPrimary}
                  />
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
                  onPress={() => handleMarkSubject("absent")}
                  style={({ pressed }) => [
                    styles.absentButton,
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
                <Ionicons
                  name="share-outline"
                  size={18}
                  color={colors.surfaceBlack}
                />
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
              <View
                className="rounded-full px-3 py-1"
                style={{ backgroundColor: colors.labelMint }}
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
                  5 active
                </Text>
              </View>
            </View>

            <View className="gap-3">
              {BUDDIES.map((buddy) => (
                <View key={buddy.name} style={styles.buddyCard}>
                  <View className="flex-row items-center gap-3">
                    <View
                      className="w-10 h-10 rounded-full items-center justify-center"
                      style={{ backgroundColor: buddy.avatarBg }}
                    >
                      <Text
                        style={{
                          color: colors.ink,
                          fontFamily: typeface.label,
                          fontSize: 15,
                          lineHeight: 20,
                        }}
                      >
                        {buddy.initials}
                      </Text>
                    </View>
                    <View>
                      <Text
                        style={{
                          color: colors.ink,
                          fontFamily: typeface.label,
                          fontSize: 17,
                          lineHeight: 22,
                        }}
                      >
                        {buddy.name}
                      </Text>
                      <Text
                        style={{
                          color: colors.inkMuted,
                          fontFamily: typeface.body,
                          fontSize: 14,
                          lineHeight: 20,
                        }}
                      >
                        {buddy.checkedIn}
                      </Text>
                    </View>
                  </View>

                  <View
                    className="rounded-full px-3 py-1"
                    style={{
                      backgroundColor: buddy.streakActive
                        ? colors.haloAmber
                        : colors.chipFill,
                    }}
                  >
                    <Text
                      style={{
                        color: buddy.streakActive ? colors.ink : colors.inkSoft,
                        fontFamily: typeface.label,
                        fontSize: 12,
                        lineHeight: 14,
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {buddy.streak}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </Animated.View>
      )}

      {/* Toast Feedback */}
      {toastMessage ? (
        <Animated.View
          entering={FadeInDown.duration(180)}
          exiting={FadeOutDown.duration(160)}
          pointerEvents="none"
          style={[
            styles.toast,
            { bottom: Math.max(insets.bottom, 16) + 12 },
          ]}
        >
          <Text
            style={{
              color: colors.onPrimary,
              fontFamily: typeface.label,
              fontSize: 14,
              lineHeight: 20,
            }}
          >
            {toastMessage}
          </Text>
        </Animated.View>
      ) : null}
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
  buddyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  toast: {
    position: "absolute",
    alignSelf: "center",
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    paddingHorizontal: 16,
    paddingVertical: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 50,
  },
});
