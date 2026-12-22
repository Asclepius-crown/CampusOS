import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { useFaculty } from "@/faculty/context/faculty-context";
import { authClient } from "@/lib/auth-client";

const subjectCodes = ["CS-301", "CS-502", "CS-504", "CS-701"];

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
  const { data: session } = authClient.useSession();
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const department = facultyId?.split("-")[1] || "CSE";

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
            <Text style={styles.contactText}>Phone number not provided</Text>
          </View>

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
            onPress={() => showComingSoon("Edit Profile")}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="key-outline"
            title="Change Password"
            subtitle="Manage your account password"
            onPress={() => showComingSoon("Change Password")}
          />
          <View style={styles.rowDivider} />
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: alertsEnabled }}
            onPress={() => setAlertsEnabled((enabled) => !enabled)}
            style={({ pressed }) => [styles.settingsRow, pressed ? styles.rowPressed : null]}
          >
            <Ionicons name="notifications-outline" size={19} color={colors.ink} />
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

      <View style={[styles.bottomNav, { bottom: insets.bottom + 8 }]}>
        {[
          { label: "Home", icon: "home-outline", route: "/(faculty)/dashboard" },
          { label: "Subjects", icon: "book-outline", route: "/(faculty)/subjects" },
          { label: "Attendance", icon: "clipboard-outline", route: null },
          { label: "Timetable", icon: "calendar-outline", route: "/(faculty)/timetable" },
          { label: "Profile", icon: "person-outline", route: "/(faculty)/profile" },
        ].map((item) => {
          const active = item.label === "Profile";
          return (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={() => {
                if (item.route) router.replace(item.route as never);
                else showComingSoon(item.label);
              }}
              style={styles.navItem}
            >
              <View style={[styles.navIcon, active ? styles.navIconActive : null]}>
                <Ionicons
                  name={item.icon as keyof typeof Ionicons.glyphMap}
                  size={19}
                  color={active ? colors.ink : colors.inkMuted}
                />
              </View>
              <Text style={[styles.navText, active ? styles.navTextActive : null]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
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
  bottomNav: {
    position: "absolute",
    left: 12,
    right: 12,
    height: 72,
    borderRadius: 22,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    boxShadow: "0 8px 20px rgba(0, 0, 0, 0.18)",
  },
  navItem: {
    minWidth: 58,
    alignItems: "center",
  },
  navIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  navIconActive: {
    backgroundColor: colors.surface,
  },
  navText: {
    marginTop: 2,
    fontSize: 9,
    lineHeight: 12,
    color: "rgba(255,255,255,0.72)",
  },
  navTextActive: {
    color: colors.onPrimary,
    fontWeight: "700",
  },
});
