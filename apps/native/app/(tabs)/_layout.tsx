import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

const icons = {
  index: { active: "home", inactive: "home-outline" },
  tasks: { active: "checkbox", inactive: "checkbox-outline" },
  classroom: { active: "school", inactive: "school-outline" },
  profile: { active: "person", inactive: "person-outline" },
} as const;

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.nav,
          borderTopWidth: 0,
          height: 76 + insets.bottom,
          paddingTop: 10,
          paddingBottom: Math.max(insets.bottom, 10),
        },
        tabBarLabelStyle: {
          fontSize: 10,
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
              style={{ backgroundColor: focused ? "rgba(32, 200, 120, 0.16)" : "transparent" }}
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
        name="tasks"
        options={{
          title: "Tasks",
          tabBarIcon: ({ color, focused }) => (
            <View
              className="h-7 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: focused ? "rgba(32, 200, 120, 0.16)" : "transparent" }}
            >
              <Ionicons
                name={focused ? icons.tasks.active : icons.tasks.inactive}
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
          title: "Classroom",
          tabBarIcon: ({ color, focused }) => (
            <View
              className="h-7 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: focused ? "rgba(32, 200, 120, 0.16)" : "transparent" }}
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
              style={{ backgroundColor: focused ? "rgba(32, 200, 120, 0.16)" : "transparent" }}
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
