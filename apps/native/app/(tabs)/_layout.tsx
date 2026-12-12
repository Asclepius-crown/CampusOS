import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Tabs, useSegments } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  Pressable,
  type ColorValue,
  type PressableProps,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  type GestureType,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SelfAttendanceView } from "@/components/self-attendance-view";
import { colors } from "@/constants/theme";

const MemoSelfAttendanceView = memo(SelfAttendanceView);

const icons = {
  index: { active: "home", inactive: "home-outline" },
  class: { active: "checkbox", inactive: "checkbox-outline" },
  classroom: { active: "school", inactive: "school-outline" },
  notices: { active: "notifications", inactive: "notifications-outline" },
  profile: { active: "person", inactive: "person-outline" },
} as const;

type TabIconKey = keyof typeof icons;

function renderTabIcon(name: TabIconKey) {
  return ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <View
      style={[
        styles.tabIconPill,
        focused ? styles.tabIconPillActive : null,
      ]}
    >
      <Ionicons
        name={focused ? icons[name].active : icons[name].inactive}
        size={20}
        color={color}
      />
    </View>
  );
}

/** Isolates `useSegments()` so route changes don't re-render the entire TabLayout or drawer. */
function EdgeSwipeTrigger({
  isDrawerOpen,
  topInset,
  gesture,
}: {
  isDrawerOpen: boolean;
  topInset: number;
  gesture: GestureType;
}) {
  const segments = useSegments();
  const isHomeTab = segments[segments.length - 1] === "(tabs)";

  if (!isHomeTab || isDrawerOpen) return null;

  return (
    <View
      style={[
        styles.edgeTrigger,
        { height: Math.max(topInset + 140, 180) },
      ]}
    >
      <GestureDetector gesture={gesture}>
        <View style={styles.flexOne} />
      </GestureDetector>
    </View>
  );
}

const DRAWER_EASING = Easing.bezier(0.2, 0, 0, 1);

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDraggingDrawer, setIsDraggingDrawer] = useState(false);
  const [isDrawerReady, setIsDrawerReady] = useState(false);
  const drawerX = useSharedValue(-windowWidth);

  useEffect(() => {
    const timer = setTimeout(() => setIsDrawerReady(true), 250);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isDrawerOpen && !isDraggingDrawer) {
      drawerX.value = -windowWidth;
    }
  }, [windowWidth, isDrawerOpen, isDraggingDrawer, drawerX]);

  const onDrawerOpened = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => {},
    );
    setIsDrawerOpen(true);
    setIsDraggingDrawer(false);
  }, []);

  const onDrawerClosed = useCallback(() => {
    setIsDrawerOpen(false);
    setIsDraggingDrawer(false);
  }, []);

  const closeDrawer = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => {},
    );
    drawerX.value = withTiming(
      -windowWidth,
      { duration: 220, easing: DRAWER_EASING },
      (finished) => {
        if (finished) {
          runOnJS(onDrawerClosed)();
        }
      },
    );
  }, [drawerX, onDrawerClosed, windowWidth]);

  const openEdgeGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX(6)
        .failOffsetY([-24, 24])
        .onStart(() => {
          runOnJS(setIsDraggingDrawer)(true);
        })
        .onUpdate((event) => {
          const nextX = Math.min(
            0,
            Math.max(-windowWidth, -windowWidth + Math.max(0, event.translationX)),
          );
          drawerX.value = nextX;
        })
        .onEnd((event) => {
          if (
            event.translationX > windowWidth * 0.22 ||
            event.velocityX > 320
          ) {
            drawerX.value = withTiming(0, {
              duration: 220,
              easing: DRAWER_EASING,
            });
            runOnJS(onDrawerOpened)();
          } else {
            drawerX.value = withTiming(
              -windowWidth,
              { duration: 200, easing: DRAWER_EASING },
              (finished) => {
                if (finished) {
                  runOnJS(onDrawerClosed)();
                }
              },
            );
          }
        })
        .onFinalize(() => {
          runOnJS(setIsDraggingDrawer)(false);
        }),
    [drawerX, onDrawerClosed, onDrawerOpened, windowWidth],
  );

  const closeDrawerGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX(-12)
        .failOffsetY([-20, 20])
        .onUpdate((event) => {
          drawerX.value = Math.min(0, Math.max(-windowWidth, event.translationX));
        })
        .onEnd((event) => {
          if (
            event.translationX < -windowWidth * 0.22 ||
            event.velocityX < -320
          ) {
            drawerX.value = withTiming(
              -windowWidth,
              { duration: 210, easing: DRAWER_EASING },
              (finished) => {
                if (finished) {
                  runOnJS(onDrawerClosed)();
                }
              },
            );
          } else {
            drawerX.value = withSpring(0, { damping: 24, stiffness: 300 });
          }
        }),
    [drawerX, onDrawerClosed, windowWidth],
  );

  const drawerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drawerX.value }],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      drawerX.value,
      [-windowWidth, 0],
      [0, 0.28],
      Extrapolation.CLAMP,
    ),
  }));

  const drawerVisible = isDrawerOpen || isDraggingDrawer;

  const tabScreenOptions = useMemo(
    () => ({
      headerShown: false,
      lazy: false,
      freezeOnBlur: true,
      animation: "shift" as const,
      tabBarButton: (props: PressableProps) => (
        <Pressable
          {...props}
          android_ripple={{
            color: "rgba(21, 21, 21, 0.12)",
            radius: 22,
          }}
        />
      ),
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.inkMuted,
      tabBarStyle: {
        backgroundColor: colors.canvasSoft,
        borderTopWidth: 1,
        borderTopColor: colors.hairline,
        minHeight: 64 + insets.bottom,
        height: 66 + insets.bottom,
        paddingTop: 8,
        paddingBottom: Math.max(insets.bottom, 8),
      },
      tabBarLabelStyle: {
        fontSize: 11,
        lineHeight: 14,
        fontWeight: "600" as const,
      },
    }),
    [insets.bottom],
  );

  return (
    <View style={styles.flexOne}>
      <Tabs screenOptions={tabScreenOptions}>
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: renderTabIcon("index"),
          }}
        />
        <Tabs.Screen
          name="class"
          options={{
            title: "Class",
            tabBarIcon: renderTabIcon("class"),
          }}
        />
        <Tabs.Screen
          name="classroom"
          options={{
            title: "Subject",
            tabBarIcon: renderTabIcon("classroom"),
          }}
        />
        <Tabs.Screen
          name="notices"
          options={{
            title: "Notices",
            tabBarIcon: renderTabIcon("notices"),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Profile",
            tabBarIcon: renderTabIcon("profile"),
          }}
        />
      </Tabs>

      {/* Top-left edge swipe trigger on Home tab */}
      <EdgeSwipeTrigger
        isDrawerOpen={isDrawerOpen}
        topInset={insets.top}
        gesture={openEdgeGesture}
      />

      {/* Backdrop */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.backdrop,
          backdropAnimatedStyle,
        ]}
      />

      {/* Left-to-right Drawer Overlay */}
      <GestureDetector gesture={closeDrawerGesture}>
        <Animated.View
          pointerEvents={drawerVisible ? "auto" : "none"}
          style={[
            styles.drawerContainer,
            {
              width: windowWidth,
              shadowOpacity: drawerVisible ? 0.16 : 0,
              elevation: drawerVisible ? 16 : 0,
            },
            drawerAnimatedStyle,
          ]}
        >
          {isDrawerReady || drawerVisible ? (
            <View
              style={[
                styles.flexOne,
                !drawerVisible ? styles.hidden : null,
              ]}
            >
              <MemoSelfAttendanceView onClose={closeDrawer} />
            </View>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  hidden: {
    display: "none",
  },
  tabIconPill: {
    height: 28,
    width: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9999,
    backgroundColor: "transparent",
  },
  tabIconPillActive: {
    backgroundColor: colors.chipFill,
  },
  edgeTrigger: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 52,
    zIndex: 40,
  },
  backdrop: {
    backgroundColor: "#000000",
    zIndex: 50,
  },
  drawerContainer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    zIndex: 60,
    shadowColor: "#000000",
    shadowOffset: { width: 4, height: 0 },
    shadowRadius: 16,
  },
});
