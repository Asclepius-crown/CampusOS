import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { FacultyNavigationBar } from "@/faculty/components/faculty-navigation-bar";
import { useFaculty } from "@/faculty/context/faculty-context";
import { authClient } from "@/lib/auth-client";

const subjectCodes = ["CS-301", "CS-502", "CS-504", "CS-701"];

function PasswordField({
  label,
  value,
  onChangeText,
  autoComplete,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  autoComplete: "current-password" | "new-password";
}) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.editField}>
      <Text style={styles.editLabel}>{label}</Text>
      <View style={styles.passwordInputRow}>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          autoComplete={autoComplete}
          autoCapitalize="none"
          style={styles.passwordInput}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? "Hide password" : "Show password"}
          onPress={() => setVisible((current) => !current)}
          hitSlop={8}
          style={styles.passwordVisibilityButton}
        >
          <Ionicons
            name={visible ? "eye-off-outline" : "eye-outline"}
            size={19}
            color={colors.inkMuted}
          />
        </Pressable>
      </View>
    </View>
  );
}

function SettingsRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.settingsRow, pressed ? styles.rowPressed : null]}
    >
      <Ionicons name={icon} size={19} color={colors.ink} />
      <View style={styles.settingsText}>
        <Text style={styles.settingsTitle}>{title}</Text>
        <Text style={styles.settingsSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={colors.inkMuted} />
    </Pressable>
  );
}

export default function FacultyProfileScreen() {
  const insets = useSafeAreaInsets();
  const { facultyName, facultyId } = useFaculty();
  const { data: session, refetch: refetchSession } = authClient.useSession();
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [activeForm, setActiveForm] = useState<"profile" | "password" | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editOfficeHours, setEditOfficeHours] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const department = facultyId?.split("-")[1] || "CSE";
  const profileUser = session?.user as typeof session extends null
    ? never
    : {
        facultyPhone?: string;
        officeHours?: string;
      } | undefined;

  const openProfileEditor = () => {
    setEditName(session?.user.name ?? "");
    setEditPhone(profileUser?.facultyPhone ?? "");
    setEditOfficeHours(profileUser?.officeHours ?? "");
    setFormError("");
    setActiveForm("profile");
  };

  const saveProfile = async () => {
    const name = editName.trim();
    const phone = editPhone.trim();
    const officeHours = editOfficeHours.trim();

    if (name.length < 2 || name.length > 100) {
      setFormError("Name must be between 2 and 100 characters.");
      return;
    }
    if (phone && !/^\+?[0-9\s()-]{7,30}$/.test(phone)) {
      setFormError("Enter a valid phone number, or leave it blank.");
      return;
    }
    if (officeHours.length > 120) {
      setFormError("Office hours must be 120 characters or fewer.");
      return;
    }

    setIsSaving(true);
    setFormError("");
    try {
      const { error } = await authClient.updateUser({
        name,
        facultyPhone: phone,
        officeHours,
      });
      if (error) {
        setFormError(error.message || "Unable to update your profile.");
        return;
      }
      await refetchSession();
      setActiveForm(null);
      Alert.alert("Profile updated", "Your faculty profile has been saved.");
    } catch {
      setFormError("Unable to save changes. Check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const openPasswordEditor = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setFormError("");
    setActiveForm("password");
  };

  const savePassword = async () => {
    if (!currentPassword) {
      setFormError("Enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      setFormError("Your new password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError("The new passwords do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setFormError("Choose a new password that differs from your current password.");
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
      setActiveForm(null);
      Alert.alert("Password changed", "Your password has been updated.");
    } catch {
      setFormError("Unable to change password. Check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const showComingSoon = (feature: string) => {
    Alert.alert(feature, `${feature} settings will be available in a future update.`);
  };

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      router.replace("/faculty-login" as never);
    } catch {
      Alert.alert("Unable to log out", "Check your connection and try again.");
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 98,
          },
        ]}
      >
        <View style={styles.backRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/(faculty)/dashboard" as never);
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={19} color={colors.ink} />
          </Pressable>
        </View>

        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Profile &amp; Settings</Text>
          <View style={styles.accountBadge}>
            <Text style={styles.accountBadgeText}>Faculty</Text>
          </View>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={30} color={colors.ink} />
            </View>
            <View style={styles.profileIdentity}>
              <Text numberOfLines={1} style={styles.name}>
                {facultyName || "Faculty Member"}
              </Text>
              <Text style={styles.role}>Faculty · {department}</Text>
              <Text style={styles.facultyId}>{facultyId || "Faculty ID not set"}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.contactRow}>
            <Ionicons name="mail-outline" size={16} color={colors.inkMuted} />
            <Text numberOfLines={1} style={styles.contactText}>
              {session?.user.email || "College email unavailable"}
            </Text>
          </View>
          <View style={styles.contactRow}>
            <Ionicons name="call-outline" size={16} color={colors.inkMuted} />
            <Text style={styles.contactText}>
              {profileUser?.facultyPhone || "Phone number not provided"}
            </Text>
          </View>
          {profileUser?.officeHours ? (
            <View style={styles.contactRow}>
              <Ionicons name="time-outline" size={16} color={colors.inkMuted} />
              <Text style={styles.contactText}>{profileUser.officeHours}</Text>
            </View>
          ) : null}

          <View style={styles.subjectTags}>
            {subjectCodes.map((code) => (
              <View key={code} style={styles.subjectTag}>
                <Text style={styles.subjectTagText}>{code}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.settingsCard}>
          <SettingsRow
            icon="person-add-outline"
            title="Edit Profile"
            subtitle="Update contact phone & office hours"
            onPress={openProfileEditor}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="key-outline"
            title="Change Password"
            subtitle="Manage your account password"
            onPress={openPasswordEditor}
          />
          <View style={styles.rowDivider} />
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: alertsEnabled }}
            onPress={() => setAlertsEnabled((enabled) => !enabled)}
            style={({ pressed }) => [styles.settingsRow, pressed ? styles.rowPressed : null]}
          >
            <Ionicons name="calendar-outline" size={19} color={colors.ink} />
            <View style={styles.settingsText}>
              <Text style={styles.settingsTitle}>Class &amp; Attendance Alerts</Text>
              <Text style={styles.settingsSubtitle}>
                10 min before lecture &amp; pending reminders
              </Text>
            </View>
            <View style={[styles.checkbox, alertsEnabled ? styles.checkboxActive : null]}>
              {alertsEnabled ? (
                <Ionicons name="checkmark" size={13} color={colors.onPrimary} />
              ) : null}
            </View>
          </Pressable>
        </View>

        <View style={styles.infoCard}>
          <SettingsRow
            icon="help-circle-outline"
            title="Help & Support"
            subtitle=""
            onPress={() => showComingSoon("Help & Support")}
          />
          <View style={styles.rowDivider} />
          <Pressable
            accessibilityRole="button"
            onPress={() => Alert.alert("About CampusOS", "CampusOS Academic ERP · Version 2.4.0")}
            style={({ pressed }) => [styles.aboutRow, pressed ? styles.rowPressed : null]}
          >
            <Ionicons name="information-circle-outline" size={19} color={colors.ink} />
            <Text style={styles.aboutTitle}>About CampusOS</Text>
            <Text style={styles.version}>v2.4.0</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => void handleLogout()}
          style={({ pressed }) => [styles.logoutButton, pressed ? styles.rowPressed : null]}
        >
          <Ionicons name="log-out-outline" size={16} color={colors.dangerText} />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={activeForm !== null}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!isSaving) setActiveForm(null);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalBackdrop}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.modalScroll}
          >
            <View style={styles.editCard}>
              <View style={styles.editHeader}>
                <Text style={styles.editTitle}>
                  {activeForm === "password" ? "Change Password" : "Edit Profile"}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close form"
                  disabled={isSaving}
                  onPress={() => setActiveForm(null)}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={23} color={colors.inkMuted} />
                </Pressable>
              </View>

              <Text style={styles.editDescription}>
                {activeForm === "password"
                  ? "Enter your current password, then choose a new one."
                  : "Update your faculty contact information."}
              </Text>

              {activeForm === "password" ? (
                <>
                  <PasswordField
                    label="Current password"
                    value={currentPassword}
                    onChangeText={(value) => {
                      setCurrentPassword(value);
                      setFormError("");
                    }}
                    autoComplete="current-password"
                  />
                  <PasswordField
                    label="New password"
                    value={newPassword}
                    onChangeText={(value) => {
                      setNewPassword(value);
                      setFormError("");
                    }}
                    autoComplete="new-password"
                  />
                  <PasswordField
                    label="Confirm new password"
                    value={confirmPassword}
                    onChangeText={(value) => {
                      setConfirmPassword(value);
                      setFormError("");
                    }}
                    autoComplete="new-password"
                  />
                </>
              ) : (
                <>
                  <View style={styles.editField}>
                    <Text style={styles.editLabel}>Full name</Text>
                    <TextInput
                      accessibilityLabel="Full name"
                      value={editName}
                      onChangeText={(value) => {
                        setEditName(value);
                        setFormError("");
                      }}
                      autoCapitalize="words"
                      autoComplete="name"
                      maxLength={100}
                      returnKeyType="next"
                      placeholder="Your full name"
                      style={styles.editInput}
                    />
                  </View>

                  <View style={styles.editField}>
                    <Text style={styles.editLabel}>Contact phone</Text>
                    <TextInput
                      accessibilityLabel="Contact phone"
                      value={editPhone}
                      onChangeText={(value) => {
                        setEditPhone(value);
                        setFormError("");
                      }}
                      keyboardType="phone-pad"
                      autoComplete="tel"
                      maxLength={30}
                      returnKeyType="next"
                      placeholder="+91 94312 88410"
                      style={styles.editInput}
                    />
                  </View>

                  <View style={styles.editField}>
                    <Text style={styles.editLabel}>Office hours</Text>
                    <TextInput
                      accessibilityLabel="Office hours"
                      value={editOfficeHours}
                      onChangeText={(value) => {
                        setEditOfficeHours(value);
                        setFormError("");
                      }}
                      maxLength={120}
                      placeholder="Mon–Fri, 2:00 PM–4:00 PM"
                      style={styles.editInput}
                    />
                  </View>
                </>
              )}

              {formError ? (
                <Text selectable style={styles.formError}>{formError}</Text>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isSaving, busy: isSaving }}
                disabled={isSaving}
                onPress={() => void (activeForm === "password" ? savePassword() : saveProfile())}
                style={({ pressed }) => [
                  styles.saveButton,
                  pressed && !isSaving ? styles.saveButtonPressed : null,
                  isSaving ? styles.saveButtonDisabled : null,
                ]}
              >
                {isSaving ? <ActivityIndicator color={colors.onPrimary} /> : null}
                <Text style={styles.saveButtonText}>
                  {isSaving
                    ? activeForm === "password"
                      ? "Updating..."
                      : "Saving..."
                    : activeForm === "password"
                      ? "Update Password"
                      : "Save Profile"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <FacultyNavigationBar active="Profile" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 16,
  },
  backRow: {
    height: 44,
    justifyContent: "center",
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  pageHeader: {
    minHeight: 40,
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  pageTitle: {
    fontFamily: fonts.serif,
    fontSize: 21,
    lineHeight: 26,
    color: colors.ink,
  },
  accountBadge: {
    borderRadius: 999,
    backgroundColor: colors.labelMint,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  accountBadgeText: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  profileCard: {
    marginTop: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    padding: 14,
  },
  profileTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelPeach,
  },
  profileIdentity: {
    flex: 1,
    marginLeft: 11,
  },
  name: {
    fontFamily: fonts.serif,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "600",
    color: colors.ink,
  },
  role: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    color: colors.inkSoft,
  },
  facultyId: {
    marginTop: 2,
    fontFamily: fonts.sans,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.4,
    color: colors.ink,
  },
  divider: {
    height: 1,
    marginVertical: 10,
    backgroundColor: colors.hairline,
  },
  contactRow: {
    minHeight: 23,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  contactText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  subjectTags: {
    marginTop: 9,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  subjectTag: {
    borderRadius: 999,
    backgroundColor: colors.labelSky,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  subjectTagText: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  settingsCard: {
    marginTop: 12,
    overflow: "hidden",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  settingsRow: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    gap: 10,
  },
  settingsText: {
    flex: 1,
  },
  settingsTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    color: colors.ink,
  },
  settingsSubtitle: {
    marginTop: 2,
    fontSize: 10,
    lineHeight: 14,
    color: colors.inkMuted,
  },
  rowDivider: {
    height: 1,
    marginLeft: 13,
    backgroundColor: colors.hairline,
  },
  rowPressed: {
    opacity: 0.68,
  },
  checkbox: {
    width: 19,
    height: 19,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  infoCard: {
    marginTop: 12,
    overflow: "hidden",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  aboutRow: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    gap: 10,
  },
  aboutTitle: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    color: colors.ink,
  },
  version: {
    fontFamily: fonts.sans,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.inkMuted,
  },
  logoutButton: {
    minHeight: 44,
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: colors.dangerSoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  logoutText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.dangerText,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(0,0,0,0.38)",
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: "center",
  },
  editCard: {
    gap: 15,
    padding: 22,
    borderRadius: 26,
    borderCurve: "continuous",
    backgroundColor: colors.surface,
    boxShadow: "0 12px 24px rgba(0, 0, 0, 0.16)",
  },
  editHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  editTitle: {
    fontFamily: fonts.serif,
    fontSize: 25,
    lineHeight: 30,
    color: colors.ink,
  },
  editDescription: {
    marginTop: -8,
    fontSize: 13,
    lineHeight: 19,
    color: colors.inkMuted,
  },
  editField: {
    gap: 7,
  },
  editLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.ink,
  },
  editInput: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: 13,
    backgroundColor: colors.field,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
  },
  passwordInputRow: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: 13,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 13,
    paddingRight: 12,
  },
  passwordInput: {
    flex: 1,
    minHeight: 46,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
  },
  passwordVisibilityButton: {
    paddingLeft: 10,
    paddingVertical: 8,
  },
  formError: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.dangerText,
  },
  saveButton: {
    minHeight: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  saveButtonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  saveButtonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.onPrimary,
  },
});
