import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useMemo } from "react";
import { Pressable, type ColorValue, type PressableProps, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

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
    <View style={[styles.tabIconPill, focused ? styles.tabIconPillActive : null]}>
      <Ionicons
        name={focused ? icons[name].active : icons[name].inactive}
        size={20}
        color={color}
      />
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  const tabScreenOptions = useMemo(
    () => ({
      headerShown: false,
      lazy: true,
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
  );
}

const styles = StyleSheet.create({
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
});
