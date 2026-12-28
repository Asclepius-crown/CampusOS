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

const subjects = [
  "CS-502 · Operating Systems (Sem 5 A)",
  "CS-504 · Database Systems (Sem 5 B)",
  "CS-301 · Data Structures (Sem 3 A)",
  "CS-701 · Software Engineering (Sem 7 A)",
] as const;

const formats = ["Lecture PDF", "Slide Deck", "Lab Manual", "Handout"] as const;
type MaterialFormat = (typeof formats)[number];

type SelectedFile = {
  name: string;
  size: number;
};

const maxFileSize = 25 * 1024 * 1024;

function formatFileSize(size: number) {
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;
}

export default function FacultyUploadNoteScreen() {
  const insets = useSafeAreaInsets();
  const [subject, setSubject] = useState<string>(subjects[0]);
  const [subjectOptionsOpen, setSubjectOptionsOpen] = useState(false);
  const [format, setFormat] = useState<MaterialFormat>("Lecture PDF");
  const [topic, setTopic] = useState("");
  const [summary, setSummary] = useState("");
  const [file, setFile] = useState<SelectedFile | null>(null);
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [allowOffline, setAllowOffline] = useState(true);
  const [error, setError] = useState("");

  const chooseFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/vnd.ms-powerpoint",
          "application/msword",
        ],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const selected = result.assets[0];
      if ((selected.size ?? 0) > maxFileSize) {
        setError("File size must be 25 MB or less.");
        return;
      }
      setFile({ name: selected.name, size: selected.size ?? 0 });
      setError("");
    } catch {
      setError("Unable to open files. Please try again.");
    }
  };

  const submitUpload = () => {
    if (!topic.trim()) {
      setError("Enter a unit or topic title.");
      return;
    }
    if (!file) {
      setError("Choose a document before uploading.");
      return;
    }
    setError("");
    Alert.alert(
      "Upload unavailable",
      "The shared notes service is not connected yet. Your note has not been uploaded.",
    );
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 7,
            paddingBottom: Math.max(insets.bottom, 16) + 78,
          },
        ]}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back to lecture notes"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}
          >
            <Ionicons name="arrow-back" size={17} color={colors.ink} />
          </Pressable>
          <View style={styles.headerText}>
            <Text style={styles.title}>Upload Note</Text>
            <Text style={styles.subtitle}>Share Study Material with Class</Text>
          </View>
          <View style={styles.visibilityBadge}>
            <Ionicons name="lock-closed-outline" size={10} color={colors.ink} />
            <Text style={styles.visibilityText}>Class Only</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Assigned Subject</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: subjectOptionsOpen }}
            onPress={() => setSubjectOptionsOpen((open) => !open)}
            style={styles.subjectSelector}
          >
            <Text numberOfLines={1} style={styles.subjectValue}>{subject}</Text>
            <Ionicons
              name={subjectOptionsOpen ? "chevron-up" : "chevron-down"}
              size={13}
              color={colors.inkMuted}
            />
          </Pressable>
          {subjectOptionsOpen ? (
            <View style={styles.subjectOptions}>
              {subjects.map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  onPress={() => {
                    setSubject(item);
                    setSubjectOptionsOpen(false);
                  }}
                  style={styles.subjectOption}
                >
                  <Text style={styles.subjectOptionText}>{item}</Text>
                  {item === subject ? (
                    <Ionicons name="checkmark" size={14} color={colors.ink} />
                  ) : null}
                </Pressable>
              ))}
            </View>
          ) : null}

          <Text style={[styles.fieldLabel, styles.formatLabel]}>Material Format</Text>
          <View style={styles.formatRow}>
            {formats.map((item) => {
              const selected = item === format;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setFormat(item)}
                  style={[styles.formatChip, selected ? styles.formatChipActive : null]}
                >
                  <Text style={[styles.formatText, selected ? styles.formatTextActive : null]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Unit / Topic Title</Text>
          <TextInput
            accessibilityLabel="Unit or topic title"
            value={topic}
            onChangeText={(value) => {
              setTopic(value);
              setError("");
            }}
            maxLength={120}
            placeholder="e.g. Unit 4: File Systems & Disk Scheduling"
            style={styles.input}
          />
          <Text style={[styles.fieldLabel, styles.summaryLabel]}>Summary Notes (Optional)</Text>
          <TextInput
            accessibilityLabel="Summary notes"
            value={summary}
            onChangeText={setSummary}
            maxLength={500}
            multiline
            textAlignVertical="top"
            placeholder="Add a short summary for your students..."
            style={[styles.input, styles.summaryInput]}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Document File</Text>
          {file ? (
            <View style={styles.fileRow}>
              <View style={styles.fileIcon}>
                <Ionicons name="document-text-outline" size={15} color={colors.ink} />
              </View>
              <View style={styles.fileText}>
                <Text numberOfLines={1} style={styles.fileName}>{file.name}</Text>
                <Text style={styles.fileMeta}>{formatFileSize(file.size)} · Ready to upload</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove selected file"
                onPress={() => setFile(null)}
                hitSlop={8}
              >
                <Ionicons name="close" size={16} color={colors.inkMuted} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => void chooseFile()}
              style={({ pressed }) => [styles.filePicker, pressed ? styles.pressed : null]}
            >
              <View style={styles.uploadIcon}>
                <Ionicons name="cloud-upload-outline" size={17} color={colors.ink} />
              </View>
              <Text style={styles.browseTitle}>Tap to browse device files</Text>
              <Text style={styles.browseMeta}>PDF, PPTX, or DOCX · Max 25 MB</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.optionsCard}>
          <OptionToggle
            icon="notifications-outline"
            label="Notify Enrolled Students"
            value={notifyStudents}
            onChange={setNotifyStudents}
          />
          <View style={styles.optionDivider} />
          <OptionToggle
            icon="download-outline"
            label="Allow Offline Download"
            value={allowOffline}
            onChange={setAllowOffline}
          />
        </View>

        {error ? <Text selectable style={styles.errorText}>{error}</Text> : null}

        <View style={styles.publishBorder}>
          <Pressable
            accessibilityRole="button"
            onPress={submitUpload}
            style={({ pressed }) => [styles.submitButton, pressed ? styles.pressed : null]}
          >
            <Ionicons name="share-outline" size={13} color={colors.onPrimary} />
            <Text style={styles.submitText}>Upload &amp; Share with Class</Text>
          </Pressable>
        </View>
      </ScrollView>
      <FacultyNavigationBar active="Subjects" />
    </View>
  );
}

function OptionToggle({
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
      style={({ pressed }) => [styles.optionRow, pressed ? styles.pressed : null]}
    >
      <Ionicons name={icon} size={13} color={colors.inkMuted} />
      <Text style={styles.optionLabel}>{label}</Text>
      <View style={[styles.checkbox, value ? styles.checkboxChecked : null]}>
        {value ? <Ionicons name="checkmark" size={10} color={colors.onPrimary} /> : null}
      </View>
    </Pressable>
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
    paddingHorizontal: 12,
    gap: 9,
  },
  header: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  backButton: {
    width: 29,
    height: 29,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 15,
    lineHeight: 18,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.inkMuted,
  },
  visibilityBadge: {
    minHeight: 23,
    borderRadius: 12,
    backgroundColor: colors.labelSky,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
  },
  visibilityText: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.ink,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    padding: 10,
  },
  fieldLabel: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "600",
    color: colors.ink,
  },
  subjectSelector: {
    minHeight: 35,
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 9,
    gap: 5,
  },
  subjectValue: {
    flex: 1,
    fontSize: 9,
    lineHeight: 12,
    color: colors.ink,
  },
  subjectOptions: {
    marginTop: 4,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.hairline,
    overflow: "hidden",
  },
  subjectOption: {
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  subjectOptionText: {
    flex: 1,
    fontSize: 8,
    lineHeight: 11,
    color: colors.ink,
  },
  formatLabel: {
    marginTop: 8,
  },
  formatRow: {
    marginTop: 4,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  formatChip: {
    minHeight: 21,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.field,
    paddingHorizontal: 7,
  },
  formatChipActive: {
    backgroundColor: colors.primary,
  },
  formatText: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.ink,
  },
  formatTextActive: {
    fontWeight: "700",
    color: colors.onPrimary,
  },
  input: {
    minHeight: 34,
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    paddingHorizontal: 9,
    fontSize: 9,
    lineHeight: 13,
    color: colors.ink,
  },
  summaryLabel: {
    marginTop: 8,
  },
  summaryInput: {
    minHeight: 60,
    paddingTop: 7,
  },
  cardTitle: {
    fontFamily: fonts.serif,
    fontSize: 12,
    lineHeight: 15,
    color: colors.ink,
  },
  filePicker: {
    minHeight: 78,
    marginTop: 7,
    borderRadius: 11,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
    gap: 2,
  },
  uploadIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelSky,
    marginBottom: 1,
  },
  browseTitle: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "600",
    color: colors.ink,
  },
  browseMeta: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.inkMuted,
  },
  fileRow: {
    minHeight: 40,
    marginTop: 7,
    borderRadius: 10,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 7,
  },
  fileIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelMint,
  },
  fileText: {
    flex: 1,
  },
  fileName: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "600",
    color: colors.ink,
  },
  fileMeta: {
    fontSize: 7,
    lineHeight: 10,
    color: colors.inkMuted,
  },
  optionsCard: {
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
  },
  optionRow: {
    minHeight: 31,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  optionLabel: {
    flex: 1,
    fontSize: 9,
    lineHeight: 12,
    color: colors.ink,
  },
  optionDivider: {
    height: 1,
    backgroundColor: colors.hairline,
  },
  checkbox: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.inkMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  errorText: {
    fontSize: 9,
    lineHeight: 13,
    color: colors.dangerText,
  },
  publishBorder: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.haloPink,
    backgroundColor: colors.haloViolet,
    padding: 2,
  },
  submitButton: {
    minHeight: 38,
    borderRadius: 999,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  submitText: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.75,
  },
});
