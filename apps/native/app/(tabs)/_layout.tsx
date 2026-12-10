import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

const icons = {
  index: { active: "home", inactive: "home-outline" },
  class: { active: "checkbox", inactive: "checkbox-outline" },
  classroom: { active: "school", inactive: "school-outline" },
  profile: { active: "person", inactive: "person-outline" },
} as const;

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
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
  );
}
