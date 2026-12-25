import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

const items = [
  { label: "Home", icon: "home-outline", route: "/(faculty)/dashboard" },
  { label: "Attendance", icon: "checkbox-outline", route: "/(faculty)/faculty-attendance" },
  { label: "Subjects", icon: "school", route: "/(faculty)/subjects" },
  { label: "Notices", icon: "document-text-outline", route: "/(faculty)/notices" },
] as const;

type FacultyNavigationItem = (typeof items)[number]["label"] | "Profile" | "Timetable";

export function FacultyNavigationBar({ active }: { active: FacultyNavigationItem }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { bottom: insets.bottom + 8 }]}>
      <View style={styles.bar}>
        {items.map((item) => {
          const selected =
            item.label === active || (active === "Timetable" && item.label === "Subjects");
          return (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              onPress={() => {
                if (!selected) router.replace(item.route as never);
              }}
              style={({ pressed }) => [
                styles.item,
                selected ? styles.itemActive : null,
                item.label === "Home" && !selected ? styles.homeItemInactive : null,
                pressed ? styles.pressed : null,
              ]}
            >
              <Ionicons
                name={item.icon}
                size={19}
                color={selected ? colors.ink : colors.onPrimary}
              />
              {selected || item.label === "Home" ? (
                <Text
                  numberOfLines={1}
                  style={[styles.label, selected ? styles.labelActive : styles.labelInactive]}
                >
                  {item.label}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Profile"
        accessibilityState={{ selected: active === "Profile" }}
        onPress={() => {
          if (active !== "Profile") router.replace("/(faculty)/profile" as never);
        }}
        style={({ pressed }) => [
          styles.profileButton,
          active === "Profile" ? styles.profileButtonActive : null,
          pressed ? styles.pressed : null,
        ]}
      >
        <Ionicons
          name="person-outline"
          size={19}
          color={active === "Profile" ? colors.ink : colors.onPrimary}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 24,
    right: 24,
    maxWidth: 400,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  bar: {
    flex: 1,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
    boxShadow: "0 8px 20px rgba(0, 0, 0, 0.18)",
  },
  item: {
    flex: 1,
    height: 42,
    borderRadius: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 5,
  },
  itemActive: {
    flex: 2.2,
    backgroundColor: colors.surface,
  },
  homeItemInactive: {
    flexDirection: "column",
    gap: 0,
  },
  label: {
    fontSize: 9,
    lineHeight: 12,
  },
  labelActive: {
    color: colors.ink,
    fontWeight: "700",
  },
  labelInactive: {
    color: colors.onPrimary,
  },
  profileButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    boxShadow: "0 8px 20px rgba(0, 0, 0, 0.18)",
  },
  profileButtonActive: {
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.75,
  },
});
