import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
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

const categories = ["College", "Department", "Examination", "University", "Events"] as const;
type NoticeCategory = (typeof categories)[number];

const audiences = [
  "All Students & Faculty (Public Portal)",
  "All Students",
  "Faculty Only",
] as const;

type Attachment = {
  name: string;
  size: number;
  uri: string;
};

function SettingToggle({
  icon,
  label,
  value,
  onChange,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.settingToggle}
    >
      <Ionicons name={icon} size={14} color={colors.inkMuted} />
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={[styles.checkbox, value ? styles.checkboxChecked : null]}>
        {value ? <Ionicons name="checkmark" size={12} color={colors.onPrimary} /> : null}
      </View>
    </Pressable>
  );
}

export default function FacultyPublishNoticeScreen() {
  const insets = useSafeAreaInsets();
  const { facultyName, facultyId } = useFaculty();
  const department = facultyId?.split("-")[1] || "CSE";
  const [category, setCategory] = useState<NoticeCategory>("College");
  const [audience, setAudience] = useState<(typeof audiences)[number]>(audiences[0]);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [headline, setHeadline] = useState("");
  const [description, setDescription] = useState("");
  const [publishDate, setPublishDate] = useState("25-12-2026");
  const [expiryDate, setExpiryDate] = useState("05-01-2027");
  const [pinToTop, setPinToTop] = useState(true);
  const [sendPushAlert, setSendPushAlert] = useState(true);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [formError, setFormError] = useState("");

  const chooseAttachment = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf"],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const file = result.assets[0];
      setAttachment({
        name: file.name,
        size: file.size ?? 0,
        uri: file.uri,
      });
    } catch {
      setFormError("Unable to select the attachment. Please try again.");
    }
  };

  const validateNotice = () => {
    if (!headline.trim()) {
      setFormError("Enter a notice headline.");
      return false;
    }
    if (!description.trim()) {
      setFormError("Enter a notice description.");
      return false;
    }
    if (!/^\d{2}-\d{2}-\d{4}$/.test(publishDate) || !/^\d{2}-\d{2}-\d{4}$/.test(expiryDate)) {
      setFormError("Enter dates in DD-MM-YYYY format.");
      return false;
    }
    setFormError("");
    return true;
  };

  const handlePublish = () => {
    if (!validateNotice()) return;
    Alert.alert(
      "Publishing unavailable",
      "The notices publishing service is not connected yet. Your notice has not been published.",
    );
  };

  const handleSaveDraft = () => {
    Alert.alert(
      "Draft saving unavailable",
      "The notices service is not connected yet. Your current form remains open, but the draft has not been saved.",
    );
  };

  const formatFileSize = (size: number) =>
    size >= 1024 * 1024
      ? `${(size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(size / 1024))} KB`;

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 8,
            paddingBottom: Math.max(insets.bottom, 18) + 76,
          },
        ]}
      >
        <View style={styles.backRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/(faculty)/notices" as never);
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={19} color={colors.ink} />
          </Pressable>
        </View>
        <View style={styles.pageHeader}>
          <View style={styles.headerText}>
            <Text style={styles.pageTitle}>Publish Public Notice</Text>
            <Text style={styles.pageSubtitle}>GEC Buxar Official Notice Board</Text>
          </View>
          <View style={styles.publicBadge}>
            <Ionicons name="globe-outline" size={11} color={colors.ink} />
            <Text style={styles.publicBadgeText}>Public</Text>
          </View>
        </View>

        <View style={styles.publisherCard}>
          <View style={styles.publisherAvatar}>
            <Ionicons name="person" size={20} color={colors.ink} />
          </View>
          <View style={styles.publisherInfo}>
            <Text style={styles.publishingAs}>Publishing As</Text>
            <Text numberOfLines={1} style={styles.publisherName}>
              {facultyName || "Faculty Member"}
            </Text>
            <Text style={styles.publisherRole}>Associate Professor · Dept. of {department}</Text>
          </View>
          <View style={styles.facultyIdBadge}>
            <Text style={styles.facultyIdText}>{facultyId || "GECB-CSE-042"}</Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionLabel}>Notice Category</Text>
          <View style={styles.categoryGrid}>
            {categories.map((item) => {
              const selected = item === category;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setCategory(item)}
                  style={[styles.categoryChip, selected ? styles.categoryChipSelected : null]}
                >
                  <Text style={[styles.categoryText, selected ? styles.categoryTextSelected : null]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>Public Visibility &amp; Audience</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: audienceOpen }}
            onPress={() => setAudienceOpen((open) => !open)}
            style={styles.audienceSelector}
          >
            <Text numberOfLines={1} style={styles.audienceText}>{audience}</Text>
            <Ionicons
              name={audienceOpen ? "chevron-up" : "chevron-down"}
              size={15}
              color={colors.inkMuted}
            />
          </Pressable>
          {audienceOpen ? (
            <View style={styles.audienceOptions}>
              {audiences.map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  onPress={() => {
                    setAudience(option);
                    setAudienceOpen(false);
                  }}
                  style={styles.audienceOption}
                >
                  <Text style={styles.audienceOptionText}>{option}</Text>
                  {audience === option ? (
                    <Ionicons name="checkmark" size={16} color={colors.ink} />
                  ) : null}
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.formSection}>
          <View style={styles.fieldHeader}>
            <Text style={styles.sectionLabel}>Notice Headline</Text>
          </View>
          <TextInput
            accessibilityLabel="Notice headline"
            value={headline}
            onChangeText={(value) => {
              setHeadline(value);
              setFormError("");
            }}
            maxLength={120}
            placeholder="Enter a concise notice headline"
            style={styles.headlineInput}
          />

          <View style={styles.fieldHeader}>
            <Text style={styles.sectionLabel}>Notice Description</Text>
            <Text style={styles.characterCount}>{description.length} / 500</Text>
          </View>
          <TextInput
            accessibilityLabel="Notice description"
            value={description}
            onChangeText={(value) => {
              setDescription(value);
              setFormError("");
            }}
            maxLength={500}
            multiline
            textAlignVertical="top"
            placeholder="Write the details for students and faculty..."
            style={styles.descriptionInput}
          />
        </View>

        <View style={styles.formSection}>
          <Text style={styles.sectionLabel}>Official Circular / Attachment</Text>
          {attachment ? (
            <View style={styles.attachmentCard}>
              <View style={styles.attachmentIcon}>
                <Ionicons name="document-text-outline" size={17} color={colors.ink} />
              </View>
              <View style={styles.attachmentInfo}>
                <Text numberOfLines={1} style={styles.attachmentName}>{attachment.name}</Text>
                <Text style={styles.attachmentMeta}>{formatFileSize(attachment.size)} · PDF</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove attachment"
                onPress={() => setAttachment(null)}
                hitSlop={8}
              >
                <Ionicons name="close" size={17} color={colors.inkMuted} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => void chooseAttachment()}
              style={({ pressed }) => [styles.attachmentPicker, pressed ? styles.pressed : null]}
            >
              <Ionicons name="attach-outline" size={17} color={colors.inkMuted} />
              <Text style={styles.attachmentPickerText}>Choose PDF attachment</Text>
              <Ionicons name="add-circle-outline" size={17} color={colors.inkMuted} />
            </Pressable>
          )}
        </View>

        <View style={styles.formSection}>
          <Text style={styles.sectionTitle}>Publishing Options</Text>
          <View style={styles.datesRow}>
            <View style={styles.dateField}>
              <Text style={styles.dateLabel}>Publish Date</Text>
              <View style={styles.dateInputBox}>
                <TextInput
                  accessibilityLabel="Publish date"
                  value={publishDate}
                  onChangeText={setPublishDate}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  style={styles.dateInput}
                />
                <Ionicons name="calendar-outline" size={13} color={colors.inkMuted} />
              </View>
            </View>
            <View style={styles.dateField}>
              <Text style={styles.dateLabel}>Expires On</Text>
              <View style={styles.dateInputBox}>
                <TextInput
                  accessibilityLabel="Expiry date"
                  value={expiryDate}
                  onChangeText={setExpiryDate}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  style={styles.dateInput}
                />
                <Ionicons name="calendar-outline" size={13} color={colors.inkMuted} />
              </View>
            </View>
          </View>
          <SettingToggle
            icon="pin-outline"
            label="Pin to Top of Notice Board"
            value={pinToTop}
            onChange={setPinToTop}
          />
          <SettingToggle
            icon="paper-plane-outline"
            label="Send Push Alert to Students"
            value={sendPushAlert}
            onChange={setSendPushAlert}
          />
        </View>

        {formError ? <Text selectable style={styles.formError}>{formError}</Text> : null}

        <View style={styles.actionGroup}>
          <View style={styles.publishBorder}>
            <Pressable
              accessibilityRole="button"
              onPress={handlePublish}
              style={({ pressed }) => [styles.publishAction, pressed ? styles.pressed : null]}
            >
              <Ionicons name="paper-plane-outline" size={14} color={colors.onPrimary} />
              <Text style={styles.publishActionText}>Publish Public Notice</Text>
            </Pressable>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={handleSaveDraft}
            style={({ pressed }) => [styles.draftAction, pressed ? styles.pressed : null]}
          >
            <Text style={styles.draftActionText}>Save as Draft</Text>
          </Pressable>
        </View>
      </ScrollView>
      <FacultyNavigationBar active="Notices" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F2F2F2",
  },
  scrollContent: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 14,
    gap: 10,
  },
  backRow: {
    minHeight: 34,
    justifyContent: "center",
  },
  pageHeader: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  headerText: {
    flex: 1,
  },
  pageTitle: {
    fontFamily: fonts.serif,
    fontSize: 17,
    lineHeight: 21,
    color: colors.ink,
  },
  pageSubtitle: {
    fontSize: 9,
    lineHeight: 12,
    color: colors.inkMuted,
  },
  publicBadge: {
    height: 25,
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.labelSky,
    paddingHorizontal: 8,
  },
  publicBadgeText: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  publisherCard: {
    minHeight: 60,
    borderRadius: 14,
    backgroundColor: colors.surfaceMidnight,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 8,
  },
  publisherAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelPeach,
  },
  publisherInfo: {
    flex: 1,
  },
  publishingAs: {
    fontSize: 8,
    lineHeight: 10,
    color: "#D6DCF0",
  },
  publisherName: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "800",
    color: colors.onPrimary,
  },
  publisherRole: {
    fontSize: 8,
    lineHeight: 10,
    color: "#D6DCF0",
  },
  facultyIdBadge: {
    maxWidth: 75,
    borderRadius: 10,
    backgroundColor: colors.surface,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  facultyIdText: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.ink,
  },
  formCard: {
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    padding: 11,
    gap: 9,
  },
  sectionLabel: {
    fontFamily: fonts.serif,
    fontSize: 11,
    lineHeight: 14,
    color: colors.ink,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  categoryChip: {
    minHeight: 24,
    borderRadius: 12,
    backgroundColor: colors.field,
    justifyContent: "center",
    paddingHorizontal: 9,
  },
  categoryChipSelected: {
    backgroundColor: colors.primary,
  },
  categoryText: {
    fontSize: 9,
    lineHeight: 12,
    color: colors.ink,
  },
  categoryTextSelected: {
    fontWeight: "700",
    color: colors.onPrimary,
  },
  audienceSelector: {
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
  },
  audienceText: {
    flex: 1,
    fontSize: 10,
    lineHeight: 14,
    color: colors.inkSoft,
  },
  audienceOptions: {
    overflow: "hidden",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  audienceOption: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  audienceOptionText: {
    fontSize: 10,
    color: colors.ink,
  },
  formSection: {
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    padding: 11,
    gap: 8,
  },
  fieldHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headlineInput: {
    minHeight: 38,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    paddingHorizontal: 10,
    fontSize: 10,
    lineHeight: 14,
    color: colors.ink,
  },
  characterCount: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  descriptionInput: {
    minHeight: 84,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    paddingHorizontal: 10,
    paddingTop: 9,
    fontSize: 10,
    lineHeight: 15,
    color: colors.ink,
  },
  attachmentPicker: {
    minHeight: 42,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    gap: 8,
  },
  attachmentPickerText: {
    flex: 1,
    fontSize: 10,
    color: colors.inkMuted,
  },
  attachmentCard: {
    minHeight: 46,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    gap: 8,
  },
  attachmentIcon: {
    width: 27,
    height: 27,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelSky,
  },
  attachmentInfo: {
    flex: 1,
  },
  attachmentName: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "600",
    color: colors.ink,
  },
  attachmentMeta: {
    marginTop: 2,
    fontSize: 8,
    lineHeight: 10,
    color: colors.inkMuted,
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 13,
    lineHeight: 17,
    color: colors.ink,
  },
  datesRow: {
    flexDirection: "row",
    gap: 8,
  },
  dateField: {
    flex: 1,
    gap: 4,
  },
  dateLabel: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  dateInputBox: {
    minHeight: 36,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
  },
  dateInput: {
    flex: 1,
    paddingVertical: 4,
    fontSize: 9,
    color: colors.ink,
  },
  settingToggle: {
    minHeight: 25,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  settingLabel: {
    flex: 1,
    fontSize: 9,
    lineHeight: 13,
    color: colors.inkSoft,
  },
  checkbox: {
    width: 15,
    height: 15,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  formError: {
    fontSize: 11,
    lineHeight: 15,
    color: colors.dangerText,
  },
  actionGroup: {
    gap: 7,
  },
  publishBorder: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.haloPink,
    padding: 2,
    backgroundColor: colors.haloViolet,
  },
  publishAction: {
    minHeight: 42,
    borderRadius: 999,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  publishActionText: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  draftAction: {
    minHeight: 40,
    borderRadius: 999,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  draftActionText: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
    color: colors.ink,
  },
  pressed: {
    opacity: 0.72,
  },
});
