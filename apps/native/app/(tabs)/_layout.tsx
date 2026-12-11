import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Tabs, useSegments } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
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

const icons = {
  index: { active: "home", inactive: "home-outline" },
  class: { active: "checkbox", inactive: "checkbox-outline" },
  classroom: { active: "school", inactive: "school-outline" },
  profile: { active: "person", inactive: "person-outline" },
} as const;

const DRAWER_EASING = Easing.bezier(0.2, 0, 0, 1);

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const segments = useSegments();

  const lastSegment = segments[segments.length - 1];
  const isHomeTab = lastSegment === "(tabs)";

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDraggingDrawer, setIsDraggingDrawer] = useState(false);
  const drawerX = useSharedValue(-windowWidth);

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

  return (
    <View style={{ flex: 1 }}>
      <Tabs
      screenOptions={{
        headerShown: false,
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
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <View
              className="h-7 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: focused ? colors.chipFill : "transparent" }}
            >
              <Ionicons
                name={focused ? icons.index.active : icons.index.inactive}
                size={20}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="class"
        options={{
          title: "Class",
          tabBarIcon: ({ color, focused }) => (
            <View
              className="h-7 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: focused ? colors.chipFill : "transparent" }}
            >
              <Ionicons
                name={focused ? icons.class.active : icons.class.inactive}
                size={20}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="classroom"
        options={{
          title: "Subject",
          tabBarIcon: ({ color, focused }) => (
            <View
              className="h-7 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: focused ? colors.chipFill : "transparent" }}
            >
              <Ionicons
                name={focused ? icons.classroom.active : icons.classroom.inactive}
                size={20}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <View
              className="h-7 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: focused ? colors.chipFill : "transparent" }}
            >
              <Ionicons
                name={focused ? icons.profile.active : icons.profile.inactive}
                size={20}
                color={color}
              />
            </View>
          ),
        }}
      />
    </Tabs>

      {/* Top-left edge swipe trigger on Home tab */}
      {isHomeTab && !isDrawerOpen ? (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 52,
            height: Math.max(insets.top + 140, 180),
            zIndex: 40,
          }}
        >
          <GestureDetector gesture={openEdgeGesture}>
            <View style={{ flex: 1 }} />
          </GestureDetector>
        </View>
      ) : null}

      {/* Backdrop */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: "#000000", zIndex: 50 },
          backdropAnimatedStyle,
        ]}
      />

      {/* Left-to-right Drawer Overlay */}
      <GestureDetector gesture={closeDrawerGesture}>
        <Animated.View
          pointerEvents={isDrawerOpen || isDraggingDrawer ? "auto" : "none"}
          style={[
            {
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: windowWidth,
              zIndex: 60,
              shadowColor: "#000000",
              shadowOffset: { width: 4, height: 0 },
              shadowOpacity: 0.16,
              shadowRadius: 16,
              elevation: 16,
            },
            drawerAnimatedStyle,
          ]}
        >
          <SelfAttendanceView onClose={closeDrawer} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
