import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import type { Tabs } from "expo-router";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, loadedFonts } from "@/constants/theme";

const PILL_TABS = [
  { name: "index", label: "Home", activeIcon: "home", inactiveIcon: "home-outline" },
  { name: "class", label: "Class", activeIcon: "checkbox", inactiveIcon: "checkbox-outline" },
  { name: "classroom", label: "Subject", activeIcon: "school", inactiveIcon: "school-outline" },
  { name: "notices", label: "Notices", activeIcon: "notifications", inactiveIcon: "notifications-outline" },
] as const;

const PROFILE_TAB = {
  name: "profile",
  label: "Profile",
  activeIcon: "person",
  inactiveIcon: "person-outline",
} as const;

const ICON_SIZE = 20;
const BUTTON_HEIGHT = 48;
const PILL_PADDING_INACTIVE = 12;
const PILL_PADDING_ACTIVE = 16;
const LABEL_GAP = 6;
const TRACK_GAP = 4;

const DEFAULT_LABEL_WIDTHS = [40, 37, 51, 52];

const EXPAND_EASING = Easing.bezier(0.22, 1, 0.36, 1);
const INDICATOR_EASING = Easing.out(Easing.cubic);
const SPRING_OVERSHOOT_EASING = Easing.bezier(0.32, 1.15, 0.45, 1);

/** Bottom clearance (excluding safe-area inset) so scroll views clear the floating tab bar. */
export const FLOATING_TAB_BAR_HEIGHT = 80;

interface PillButtonProps {
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
  isFocused: boolean;
  labelWidth: number;
  progress: SharedValue<number>;
  iconScale: SharedValue<number>;
  pressScale: SharedValue<number>;
  onPress: () => void;
  onLongPress: () => void;
  accessibilityLabel?: string;
}

function PillTabButton({
  label,
  activeIcon,
  inactiveIcon,
  isFocused,
  labelWidth,
  progress,
  iconScale,
  pressScale,
  onPress,
  onLongPress,
  accessibilityLabel,
}: PillButtonProps) {
  const buttonAnimatedStyle = useAnimatedStyle(() => {
    const padX = interpolate(progress.value, [0, 1], [PILL_PADDING_INACTIVE, PILL_PADDING_ACTIVE]);
    return {
      paddingHorizontal: padX,
      transform: [{ scale: pressScale.value }],
    };
  });

  const labelAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      width: p * (LABEL_GAP + labelWidth),
      opacity: p,
    };
  });

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        pressScale.value = withTiming(0.95, { duration: 100 });
      }}
      onPressOut={() => {
        pressScale.value = withTiming(1, { duration: 120 });
      }}
    >
      <Animated.View style={[styles.pillButton, buttonAnimatedStyle]}>
        <Animated.View style={iconAnimatedStyle}>
          <Ionicons
            name={isFocused ? activeIcon : inactiveIcon}
            size={ICON_SIZE}
            color={isFocused ? colors.ink : "rgba(255, 255, 255, 0.7)"}
          />
        </Animated.View>
        <Animated.View style={[styles.labelWrapper, labelAnimatedStyle]}>
          <Text numberOfLines={1} style={styles.pillLabel}>
            {label}
          </Text>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

export type FloatingTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const [labelWidths, setLabelWidths] = useState<number[]>(DEFAULT_LABEL_WIDTHS);
  const labelWidthsSV = useSharedValue<number[]>(DEFAULT_LABEL_WIDTHS);

  const activeRouteName = state.routes[state.index]?.name ?? "index";
  const pillIndex = PILL_TABS.findIndex((t) => t.name === activeRouteName);
  const isProfileActive = activeRouteName === PROFILE_TAB.name;

  // Progress shared values: 0 = collapsed/inactive, 1 = expanded/active
  const p0 = useSharedValue(pillIndex === 0 ? 1 : 0);
  const p1 = useSharedValue(pillIndex === 1 ? 1 : 0);
  const p2 = useSharedValue(pillIndex === 2 ? 1 : 0);
  const p3 = useSharedValue(pillIndex === 3 ? 1 : 0);
  const pillProgress = [p0, p1, p2, p3];

  const dockOpacity = useSharedValue(isProfileActive ? 0 : 1);
  const dockFromIndex = useSharedValue(pillIndex >= 0 ? pillIndex : 0);
  const dockToIndex = useSharedValue(pillIndex >= 0 ? pillIndex : 0);
  const dockSlide = useSharedValue(1);

  const profileProgress = useSharedValue(isProfileActive ? 1 : 0);

  const iconScale0 = useSharedValue(1);
  const iconScale1 = useSharedValue(1);
  const iconScale2 = useSharedValue(1);
  const iconScale3 = useSharedValue(1);
  const iconScale4 = useSharedValue(1);
  const iconScales = [iconScale0, iconScale1, iconScale2, iconScale3, iconScale4];

  const pressScale0 = useSharedValue(1);
  const pressScale1 = useSharedValue(1);
  const pressScale2 = useSharedValue(1);
  const pressScale3 = useSharedValue(1);
  const pressScale4 = useSharedValue(1);
  const pressScales = [pressScale0, pressScale1, pressScale2, pressScale3, pressScale4];

  const prevRouteRef = useRef(activeRouteName);

  useEffect(() => {
    const prevName = prevRouteRef.current;
    if (prevName === activeRouteName) return;
    prevRouteRef.current = activeRouteName;

    const prevPillIdx = PILL_TABS.findIndex((t) => t.name === prevName);
    const nextPillIdx = PILL_TABS.findIndex((t) => t.name === activeRouteName);
    const wasProfile = prevName === PROFILE_TAB.name;
    const isProfile = activeRouteName === PROFILE_TAB.name;

    if (reducedMotion) {
      for (let i = 0; i < 4; i++) {
        pillProgress[i].value = i === nextPillIdx ? 1 : 0;
      }
      if (isProfile) {
        dockOpacity.value = 0;
        profileProgress.value = 1;
      } else {
        dockFromIndex.value = nextPillIdx;
        dockToIndex.value = nextPillIdx;
        dockSlide.value = 1;
        dockOpacity.value = 1;
        profileProgress.value = 0;
      }
      return;
    }

    // Collapse previous pill tab if coming from one
    if (prevPillIdx >= 0) {
      pillProgress[prevPillIdx].value = withTiming(0, {
        duration: 280,
        easing: EXPAND_EASING,
      });
    }

    if (isProfile) {
      dockOpacity.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.ease) });
      profileProgress.value = withTiming(1, {
        duration: 280,
        easing: SPRING_OVERSHOOT_EASING,
      });
      iconScales[4].value = withSequence(
        withTiming(1.18, { duration: 126, easing: SPRING_OVERSHOOT_EASING }),
        withTiming(1, { duration: 154, easing: INDICATOR_EASING }),
      );
    } else if (nextPillIdx >= 0) {
      profileProgress.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.ease) });
      pillProgress[nextPillIdx].value = withTiming(1, {
        duration: 280,
        easing: EXPAND_EASING,
      });

      if (wasProfile) {
        dockFromIndex.value = nextPillIdx;
        dockToIndex.value = nextPillIdx;
        dockSlide.value = 1;
        dockOpacity.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.ease) });
      } else {
        dockFromIndex.value = prevPillIdx >= 0 ? prevPillIdx : nextPillIdx;
        dockToIndex.value = nextPillIdx;
        dockSlide.value = 0;
        dockOpacity.value = 1;
        dockSlide.value = withTiming(1, {
          duration: 340,
          easing: INDICATOR_EASING,
        });
      }

      iconScales[nextPillIdx].value = withSequence(
        withTiming(1.18, { duration: 126, easing: SPRING_OVERSHOOT_EASING }),
        withTiming(1, { duration: 154, easing: INDICATOR_EASING }),
      );
    }
  }, [activeRouteName, reducedMotion]);

  const dockIndicatorStyle = useAnimatedStyle(() => {
    const widths = labelWidthsSV.value;
    const progresses = [p0.value, p1.value, p2.value, p3.value];

    const btnWidths: number[] = [];
    const btnXs: number[] = [];
    let runningX = 0;

    for (let i = 0; i < 4; i++) {
      const p = progresses[i];
      const w = ICON_SIZE + 2 * (PILL_PADDING_INACTIVE + 4 * p) + p * (LABEL_GAP + (widths[i] ?? 44));
      btnXs.push(runningX);
      btnWidths.push(w);
      runningX += w + TRACK_GAP;
    }

    const fromIdx = Math.max(0, Math.min(3, Math.round(dockFromIndex.value)));
    const toIdx = Math.max(0, Math.min(3, Math.round(dockToIndex.value)));
    const t = dockSlide.value;

    const x = interpolate(t, [0, 1], [btnXs[fromIdx], btnXs[toIdx]]);
    const w = interpolate(t, [0, 1], [btnWidths[fromIdx], btnWidths[toIdx]]);

    return {
      opacity: dockOpacity.value,
      width: w,
      transform: [{ translateX: x }],
    };
  });

  const profileIndicatorStyle = useAnimatedStyle(() => ({
    opacity: profileProgress.value,
    transform: [{ scale: interpolate(profileProgress.value, [0, 1], [0.75, 1]) }],
  }));

  const profileButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScales[4].value }],
  }));

  const profileIconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScales[4].value }],
  }));

  const handleTabPress = (routeName: string) => {
    const route = state.routes.find((r) => r.name === routeName);
    if (!route) return;

    const isFocused = activeRouteName === routeName;
    const event = emitter.emit({
      type: "tabPress",
      target: route.key,
      canPreventDefault: true,
    });

    if (!isFocused && !event.defaultPrevented) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      navigateToTab(route.key);
    }
  };

  const handleTabLongPress = (routeName: string) => {
    const route = state.routes.find((r) => r.name === routeName);
    if (!route) return;
    emitter.emit({
      type: "tabLongPress",
      target: route.key,
    });
  };

  const updateLabelWidth = (index: number, measuredWidth: number) => {
    const rounded = Math.ceil(measuredWidth);
    if (rounded <= 0) return;
    setLabelWidths((prev) => {
      if (Math.abs(prev[index] - rounded) < 0.5) return prev;
      const next = [...prev];
      next[index] = rounded;
      labelWidthsSV.value = next;
      return next;
    });
  };

  const profileRoute = state.routes.find((r) => r.name === PROFILE_TAB.name);
  const profileDescriptor = profileRoute ? descriptors[profileRoute.key] : undefined;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, 16) },
      ]}
    >
      {/* Hidden label measurement row so indicator width is exact on any font scaling */}
      <View pointerEvents="none" style={styles.measureContainer} accessible={false}>
        {PILL_TABS.map((tab, idx) => (
          <Text
            key={tab.name}
            numberOfLines={1}
            style={styles.pillLabel}
            onLayout={(e) => updateLabelWidth(idx, e.nativeEvent.layout.width)}
          >
            {tab.label}
          </Text>
        ))}
      </View>

      <View pointerEvents="box-none" style={styles.row}>
        {/* Main Dark Pill Capsule (4 Tabs: Home, Class, Subject, Notices) */}
        <View style={[styles.glossPill, styles.mainCapsule]}>
          <View style={styles.dockTrack}>
            <Animated.View pointerEvents="none" style={[styles.dockIndicator, dockIndicatorStyle]} />
            {PILL_TABS.map((tab, idx) => {
              const route = state.routes.find((r) => r.name === tab.name);
              const descriptor = route ? descriptors[route.key] : undefined;
              const isFocused = activeRouteName === tab.name;

              return (
                <PillTabButton
                  key={tab.name}
                  label={tab.label}
                  activeIcon={tab.activeIcon}
                  inactiveIcon={tab.inactiveIcon}
                  isFocused={isFocused}
                  labelWidth={labelWidths[idx]}
                  progress={pillProgress[idx]}
                  iconScale={iconScales[idx]}
                  pressScale={pressScales[idx]}
                  accessibilityLabel={descriptor?.options.tabBarAccessibilityLabel ?? tab.label}
                  onPress={() => handleTabPress(tab.name)}
                  onLongPress={() => handleTabLongPress(tab.name)}
                />
              );
            })}
          </View>
        </View>

        {/* Detached Right Circular Tab (Profile) */}
        <View style={[styles.glossPill, styles.profileCapsule]}>
          <View style={styles.profileTrack}>
            <Animated.View pointerEvents="none" style={[styles.profileIndicator, profileIndicatorStyle]} />
            <Pressable
              accessibilityRole="tab"
              accessibilityState={isProfileActive ? { selected: true } : {}}
              accessibilityLabel={profileDescriptor?.options.tabBarAccessibilityLabel ?? PROFILE_TAB.label}
              onPress={() => handleTabPress(PROFILE_TAB.name)}
              onLongPress={() => handleTabLongPress(PROFILE_TAB.name)}
              onPressIn={() => {
                pressScales[4].value = withTiming(0.95, { duration: 100 });
              }}
              onPressOut={() => {
                pressScales[4].value = withTiming(1, { duration: 120 });
              }}
            >
              <Animated.View style={[styles.profileButton, profileButtonStyle]}>
                <Animated.View style={profileIconStyle}>
                  <Ionicons
                    name={isProfileActive ? PROFILE_TAB.activeIcon : PROFILE_TAB.inactiveIcon}
                    size={ICON_SIZE}
                    color={isProfileActive ? colors.ink : "rgba(255, 255, 255, 0.8)"}
                  />
                </Animated.View>
              </Animated.View>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 8,
    zIndex: 40,
  },
  measureContainer: {
    position: "absolute",
    opacity: 0,
    left: -9999,
    top: -9999,
    flexDirection: "row",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  glossPill: {
    backgroundColor: colors.primary,
    borderRadius: 9999,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.16)",
    ...Platform.select({
      ios: {
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.22,
        shadowRadius: 16,
      },
      android: {
        elevation: 10,
      },
      default: {
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.18,
        shadowRadius: 16,
      },
    }),
  },
  mainCapsule: {
    flexDirection: "row",
    alignItems: "center",
  },
  dockTrack: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    gap: TRACK_GAP,
  },
  dockIndicator: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 9999,
    backgroundColor: colors.surface,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  pillButton: {
    height: BUTTON_HEIGHT,
    borderRadius: 9999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  labelWrapper: {
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  pillLabel: {
    fontFamily: loadedFonts.label,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
    marginLeft: LABEL_GAP,
  },
  profileCapsule: {
    alignItems: "center",
    justifyContent: "center",
  },
  profileTrack: {
    position: "relative",
    width: BUTTON_HEIGHT,
    height: BUTTON_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  profileIndicator: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 9999,
    backgroundColor: colors.surface,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  profileButton: {
    width: BUTTON_HEIGHT,
    height: BUTTON_HEIGHT,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
});
