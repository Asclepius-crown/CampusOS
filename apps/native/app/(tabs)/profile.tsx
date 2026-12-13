import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FLOATING_TAB_BAR_HEIGHT } from "@/components/floating-tab-bar";
import { colors, fonts } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import { formatSemesterLabel, resolveStudentAcademics } from "@/lib/beu-syllabus";
import { isValidRollNo, normalizeRollNo } from "@/utils/auth-validation";
import { getInitials } from "@/utils/display-helpers";
import { queryClient, trpc } from "@/utils/trpc";
import { clearUserLocalData } from "@/utils/user-storage-cleanup";

const settings = [
  { title: "Change Password", icon: "lock-closed-outline" },
  { title: "Notification Preferences", icon: "notifications-outline" },
  { title: "Privacy Settings", icon: "shield-checkmark-outline" },
  { title: "Help & Support", icon: "help-circle-outline" },
  { title: "About CampusOS", icon: "information-circle-outline" },
] as const;

export default function ProfileScreen() {
  const { data: session, refetch: refetchSession } = authClient.useSession();
  const insets = useSafeAreaInsets();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [activeModal, setActiveModal] = useState<"profile" | "password" | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editName, setEditName] = useState("");
  const [editRollNo, setEditRollNo] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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
  const initials = getInitials(name, "U");

  const signOut = async () => {
    setIsSigningOut(true);
    setSignOutError("");
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            void clearUserLocalData(user?.id);
            queryClient.clear();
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

  const openProfileEditor = () => {
    setEditName(user?.name ?? "");
    setEditRollNo(user?.rollNo ?? "");
    setFormError("");
    setActiveModal("profile");
  };

  const saveProfile = async () => {
    const nextName = editName.trim();
    const rollNo = normalizeRollNo(editRollNo);
    if (nextName.length < 2 || nextName.length > 100) {
      setFormError("Name must be between 2 and 100 characters.");
      return;
    }
    if (!isValidRollNo(rollNo)) {
      setFormError("Enter a valid roll number, for example 23CS10.");
      return;
    }

    setIsSaving(true);
    setFormError("");
    try {
      const { error } = await authClient.updateUser({ name: nextName, rollNo });
      if (error) {
        setFormError(error.message || "Unable to update your profile.");
        return;
      }
      await refetchSession();
      await queryClient.invalidateQueries({ queryKey: trpc.classroom.list.queryKey() });
      setActiveModal(null);
      Alert.alert("Profile updated", "Your profile changes have been saved.");
    } catch {
      setFormError("Unable to save changes. Check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const savePassword = async () => {
    if (!currentPassword) {
      setFormError("Enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      setFormError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError("New passwords do not match.");
      return;
    }

    setIsSaving(true);
    setFormError("");
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (error) {
        setFormError(error.message || "Unable to change your password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setActiveModal(null);
      Alert.alert("Password changed", "Your password has been updated.");
    } catch {
      setFormError("Unable to change password. Check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const showSetting = (title: (typeof settings)[number]["title"]) => {
    if (title === "Change Password") {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setFormError("");
      setActiveModal("password");
      return;
    }
    if (title === "About CampusOS") {
      Alert.alert("About CampusOS", "CampusOS helps you stay organized throughout campus life.");
      return;
    }

    Alert.alert(title, `${title} will be available here in a future update.`);
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{
        paddingHorizontal: Math.max(insets.left, insets.right, 18),
        paddingTop: insets.top + 12,
        paddingBottom: Math.max(insets.bottom, 24) + FLOATING_TAB_BAR_HEIGHT,
        gap: 16,
      }}
    >
      <View style={{ width: "100%", maxWidth: 520, alignSelf: "center", gap: 16 }}>
        <Modal
          visible={activeModal !== null}
          transparent
          animationType="slide"
          onRequestClose={() => {
            if (!isSaving) setActiveModal(null);
          }}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={{
              flex: 1,
              justifyContent: "center",
              padding: 20,
              backgroundColor: "rgba(0,0,0,0.35)",
            }}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
            >
              <View
                style={{
                  gap: 16,
                  padding: 22,
                  borderRadius: 28,
                  borderCurve: "continuous",
                  backgroundColor: colors.white,
                  boxShadow: "0 12px 24px rgba(92, 52, 130, 0.12)",
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.serif,
                      fontSize: 24,
                      fontWeight: "500",
                      letterSpacing: -0.5,
                      color: colors.ink,
                    }}
                  >
                    {activeModal === "profile" ? "Edit Profile" : "Change Password"}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    disabled={isSaving}
                    onPress={() => setActiveModal(null)}
                    hitSlop={8}
                  >
                    <Ionicons name="close" size={24} color={colors.muted} />
                  </Pressable>
                </View>

                {activeModal === "profile" ? (
                  <>
                    <View style={{ gap: 7 }}>
                      <Text style={{ fontSize: 13, fontWeight: "600", color: colors.ink }}>
                        Full name
                      </Text>
                      <TextInput
                        accessibilityLabel="Full name"
                        value={editName}
                        onChangeText={setEditName}
                        autoCapitalize="words"
                        maxLength={100}
                        placeholder="Your full name"
                        style={formInputStyle}
                      />
                    </View>
                    <View style={{ gap: 7 }}>
                      <Text style={{ fontSize: 13, fontWeight: "600", color: colors.ink }}>
                        Roll number
                      </Text>
                      <TextInput
                        accessibilityLabel="Roll number"
                        value={editRollNo}
                        onChangeText={setEditRollNo}
                        autoCapitalize="characters"
                        maxLength={20}
                        placeholder="23CS10"
                        style={formInputStyle}
                      />
                    </View>
                  </>
                ) : (
                  <>
                    <View style={{ gap: 7 }}>
                      <Text style={{ fontSize: 13, fontWeight: "600", color: colors.ink }}>
                        Current password
                      </Text>
                      <TextInput
                        accessibilityLabel="Current password"
                        value={currentPassword}
                        onChangeText={setCurrentPassword}
                        secureTextEntry
                        autoComplete="current-password"
                        autoCapitalize="none"
                        style={formInputStyle}
                      />
                    </View>
                    <View style={{ gap: 7 }}>
                      <Text style={{ fontSize: 13, fontWeight: "600", color: colors.ink }}>
                        New password
                      </Text>
                      <TextInput
                        accessibilityLabel="New password"
                        value={newPassword}
                        onChangeText={setNewPassword}
                        secureTextEntry
                        autoComplete="new-password"
                        autoCapitalize="none"
                        style={formInputStyle}
                      />
                    </View>
                    <View style={{ gap: 7 }}>
                      <Text style={{ fontSize: 13, fontWeight: "600", color: colors.ink }}>
                        Confirm new password
                      </Text>
                      <TextInput
                        accessibilityLabel="Confirm new password"
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        secureTextEntry
                        autoComplete="new-password"
                        autoCapitalize="none"
                        style={formInputStyle}
                      />
                    </View>
                  </>
                )}

                {formError ? (
                  <Text selectable style={{ fontSize: 13, lineHeight: 18, color: "#C62828" }}>
                    {formError}
                  </Text>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving}
                  onPress={() => void (activeModal === "profile" ? saveProfile() : savePassword())}
                  style={{
                    minHeight: 50,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    borderRadius: 24,
                    backgroundColor: colors.primary,
                    opacity: isSaving ? 0.7 : 1,
                  }}
                >
                  {isSaving ? <ActivityIndicator color={colors.onPrimary} /> : null}
                  <Text style={{ color: colors.onPrimary, fontSize: 15, fontWeight: "600" }}>
                    {isSaving
                      ? "Saving..."
                      : activeModal === "profile"
                        ? "Save Profile"
                        : "Change Password"}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 2,
          }}
        >
          <View>
            <Text
              style={{
                fontFamily: fonts.serif,
                fontSize: 30,
                lineHeight: 36,
                fontWeight: "500",
                letterSpacing: -0.7,
                color: colors.ink,
              }}
            >
              My Profile
            </Text>
            <Text style={{ marginTop: 3, fontSize: 13, color: colors.inkMuted }}>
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
            padding: 18,
            borderRadius: 20,
            borderCurve: "continuous",
            backgroundColor: colors.surface,
            boxShadow: "0 0 4px rgba(0, 0, 0, 0.02), 0 4px 8px rgba(0, 0, 0, 0.06)",
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            onPress={openProfileEditor}
            style={{
              alignSelf: "flex-end",
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: colors.canvas,
            }}
          >
            <Ionicons name="create-outline" size={14} color={colors.ink} />
            <Text style={{ fontSize: 12, fontWeight: "600", color: colors.ink }}>Edit Profile</Text>
          </Pressable>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 12 }}>
            <View
              style={{
                position: "relative",
                width: 80,
                height: 80,
                flexShrink: 0,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 3,
                borderColor: colors.surface,
                borderRadius: 40,
                backgroundColor: colors.labelPeach,
              }}
            >
              <Text selectable style={{ fontSize: 24, fontWeight: "700", color: colors.ink }}>
                {initials}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change profile photo"
                onPress={() =>
                  Alert.alert(
                    "Change photo",
                    "Photo uploads aren't available from this screen yet.",
                  )
                }
                style={{
                  position: "absolute",
                  right: -3,
                  bottom: -3,
                  width: 30,
                  height: 30,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2.5,
                  borderColor: colors.surface,
                  borderRadius: 15,
                  backgroundColor: colors.primary,
                }}
              >
                <Ionicons name="camera-outline" size={14} color={colors.onPrimary} />
              </Pressable>
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
              <Text
                selectable
                style={{ fontSize: 18, lineHeight: 23, fontWeight: "700", color: colors.ink }}
              >
                {name}
              </Text>
              <View
                style={{
                  alignSelf: "flex-start",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: colors.labelSky,
                }}
              >
                <Ionicons name="school-outline" size={13} color={colors.ink} />
                <Text style={{ fontSize: 11, fontWeight: "600", color: colors.ink }}>Student</Text>
              </View>
            </View>
          </View>

          <View style={{ gap: 11, marginTop: 18 }}>
            {user?.email ? (
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 9 }}>
                <Ionicons
                  name="mail-outline"
                  size={16}
                  color={colors.inkMuted}
                  style={{ marginTop: 1 }}
                />
                <Text
                  selectable
                  style={{ flex: 1, fontSize: 13, lineHeight: 18, color: colors.inkSoft }}
                >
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
                  color={colors.inkMuted}
                  style={{ marginTop: 1 }}
                />
                <Text
                  selectable
                  style={{ flex: 1, fontSize: 13, lineHeight: 18, color: colors.inkSoft }}
                >
                  {detail.label}: {detail.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View
          style={{
            overflow: "hidden",
            paddingHorizontal: 16,
            borderRadius: 20,
            borderCurve: "continuous",
            backgroundColor: colors.surface,
            boxShadow: "0 0 4px rgba(0, 0, 0, 0.02), 0 4px 8px rgba(0, 0, 0, 0.06)",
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
                borderBottomColor: colors.hairline,
              }}
            >
              <Ionicons name={setting.icon} size={20} color={colors.ink} />
              <Text style={{ flex: 1, fontSize: 14, fontWeight: "500", color: colors.ink }}>
                {setting.title}
              </Text>
              <Ionicons name="chevron-forward" size={17} color={colors.inkMuted} />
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
            borderRadius: 24,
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
      </View>
    </ScrollView>
  );
}

const formInputStyle = {
  minHeight: 50,
  borderWidth: 1,
  borderColor: colors.hairline,
  borderRadius: 16,
  paddingHorizontal: 14,
  color: colors.ink,
  backgroundColor: colors.field,
};
