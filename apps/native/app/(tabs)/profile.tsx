import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { authClient } from "@/lib/auth-client";
import { formatSemesterLabel, resolveStudentAcademics } from "@/lib/beu-syllabus";
import { queryClient } from "@/utils/trpc";
import { router } from "expo-router";
import { colors } from "@/constants/theme";

const settings = [
  { title: "Change Password", icon: "lock-closed-outline" },
  { title: "Notification Preferences", icon: "notifications-outline" },
  { title: "Privacy Settings", icon: "shield-checkmark-outline" },
  { title: "Help & Support", icon: "help-circle-outline" },
  { title: "About CampusOS", icon: "information-circle-outline" },
] as const;

export default function ProfileScreen() {
  const { data: session } = authClient.useSession();
  const insets = useSafeAreaInsets();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  const user = session?.user;
  const name = user?.name?.trim() || "CampusOS user";
  const studentAcademics = resolveStudentAcademics(user?.rollNo, user?.branch);
  const profileDetails = [
    {
      label: "Roll No.",
      value: studentAcademics.rollNo || "Not provided",
      icon: "card-outline",
    },
    {
      label: "Branch",
      value: studentAcademics.branchName || user?.branch || "Not provided",
      icon: "git-network-outline",
    },
    {
      label: "Semester",
      value: studentAcademics.defaultSemester
        ? formatSemesterLabel(studentAcademics.defaultSemester)
        : "Not provided",
      icon: "calendar-outline",
    },
    { label: "College", value: "Not provided", icon: "business-outline" },
  ] as const;
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const signOut = async () => {
    setIsSigningOut(true);
    setSignOutError("");
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            queryClient.clear();
            router.replace("/login");
          },
          onError: ({ error }) => {
            setSignOutError(error.message);
          },
        },
      });
    } catch {
      setSignOutError("Check your connection and try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

  const showSetting = (title: (typeof settings)[number]["title"]) => {
    if (title === "About CampusOS") {
      Alert.alert("About CampusOS", "CampusOS helps you stay organized throughout campus life.");
      return;
    }

    Alert.alert(title, `${title} will be available here in a future update.`);
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: colors.white }}
      contentContainerStyle={{
        paddingHorizontal: 18,
        paddingTop: 16,
        paddingBottom: Math.max(insets.bottom, 24) + 12,
        gap: 16,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 2,
        }}
      >
        <View>
          <Text style={{ fontSize: 24, fontWeight: "800", letterSpacing: -0.3, color: colors.ink }}>
            My Profile
          </Text>
          <Text style={{ marginTop: 3, fontSize: 12, color: colors.muted }}>
            View and manage your account
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          onPress={() => Alert.alert("Notifications", "You're all caught up.")}
          hitSlop={8}
          style={{ padding: 6 }}
        >
          <Ionicons name="notifications-outline" size={24} color={colors.ink} />
        </Pressable>
      </View>

      <View
        style={{
          overflow: "hidden",
          padding: 16,
          borderWidth: 1,
          borderColor: "#DDEDE3",
          borderRadius: 20,
          borderCurve: "continuous",
          backgroundColor: "#F1FBF5",
          boxShadow: "0 2px 10px rgba(30, 80, 50, 0.08)",
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit profile"
          onPress={() =>
            Alert.alert("Edit Profile", "Profile editing isn't available from this screen yet.")
          }
          style={{
            alignSelf: "flex-end",
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingHorizontal: 11,
            paddingVertical: 6,
            borderWidth: 1,
            borderColor: "#A7DDBB",
            borderRadius: 999,
            backgroundColor: colors.white,
          }}
        >
          <Ionicons name="create-outline" size={14} color={colors.green} />
          <Text style={{ fontSize: 11, fontWeight: "700", color: colors.green }}>Edit Profile</Text>
        </Pressable>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 12 }}>
          <View
            style={{
              position: "relative",
              width: 82,
              height: 82,
              flexShrink: 0,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 3,
              borderColor: colors.white,
              borderRadius: 41,
              backgroundColor: "#B7D3C3",
              boxShadow: "0 4px 12px rgba(20, 80, 50, 0.16)",
            }}
          >
            <Text selectable style={{ fontSize: 26, fontWeight: "800", color: "#315A43" }}>
              {initials}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              onPress={() =>
                Alert.alert("Change photo", "Photo uploads aren't available from this screen yet.")
              }
              style={{
                position: "absolute",
                right: -3,
                bottom: -3,
                width: 30,
                height: 30,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 3,
                borderColor: colors.white,
                borderRadius: 15,
                backgroundColor: colors.green,
              }}
            >
              <Ionicons name="camera-outline" size={14} color={colors.white} />
            </Pressable>
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <Text
              selectable
              style={{ fontSize: 18, lineHeight: 23, fontWeight: "800", color: colors.ink }}
            >
              {name}
            </Text>
            <View
              style={{
                alignSelf: "flex-start",
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: "#DDF3E5",
              }}
            >
              <Ionicons name="school-outline" size={13} color={colors.green} />
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors.green }}>Student</Text>
            </View>
          </View>
        </View>

        <View style={{ gap: 11, marginTop: 18 }}>
          {user?.email ? (
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 9 }}>
              <Ionicons
                name="mail-outline"
                size={16}
                color={colors.green}
                style={{ marginTop: 1 }}
              />
              <Text selectable style={{ flex: 1, fontSize: 12, lineHeight: 17, color: "#26362E" }}>
                {user.email}
              </Text>
            </View>
          ) : null}
          {profileDetails.map((detail) => (
            <View
              key={detail.label}
              style={{ flexDirection: "row", alignItems: "flex-start", gap: 9 }}
            >
              <Ionicons
                name={detail.icon}
                size={16}
                color={colors.green}
                style={{ marginTop: 1 }}
              />
              <Text selectable style={{ flex: 1, fontSize: 12, lineHeight: 17, color: "#26362E" }}>
                {detail.label}: {detail.value}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={{
          overflow: "hidden",
          paddingHorizontal: 14,
          borderWidth: 1,
          borderColor: "#E3ECE7",
          borderRadius: 17,
          borderCurve: "continuous",
          backgroundColor: colors.white,
          boxShadow: "0 2px 10px rgba(30, 80, 50, 0.08)",
        }}
      >
        {settings.map((setting, index) => (
          <Pressable
            key={setting.title}
            accessibilityRole="button"
            onPress={() => showSetting(setting.title)}
            style={{
              minHeight: 54,
              flexDirection: "row",
              alignItems: "center",
              gap: 13,
              borderBottomWidth: index === settings.length - 1 ? 0 : 1,
              borderBottomColor: "#E3ECE7",
            }}
          >
            <Ionicons name={setting.icon} size={21} color={colors.green} />
            <Text style={{ flex: 1, fontSize: 13, fontWeight: "600", color: colors.ink }}>
              {setting.title}
            </Text>
            <Ionicons name="chevron-forward" size={17} color={colors.muted} />
          </Pressable>
        ))}
      </View>

      {signOutError ? (
        <Text selectable style={{ textAlign: "center", fontSize: 13, color: "#C62828" }}>
          {signOutError}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isSigningOut ? "Logging out" : "Log out"}
        disabled={isSigningOut}
        onPress={() => void signOut()}
        style={{
          minHeight: 50,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 9,
          padding: 13,
          borderWidth: 1,
          borderColor: "#F6C4C9",
          borderRadius: 15,
          borderCurve: "continuous",
          backgroundColor: "#FDE8E9",
          opacity: isSigningOut ? 0.7 : 1,
        }}
      >
        {isSigningOut ? (
          <ActivityIndicator size="small" color="#E11D2E" />
        ) : (
          <Ionicons name="log-out-outline" size={20} color="#E11D2E" />
        )}
        <Text style={{ fontSize: 14, fontWeight: "700", color: "#E11D2E" }}>
          {isSigningOut ? "Logging out..." : "Log Out"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
