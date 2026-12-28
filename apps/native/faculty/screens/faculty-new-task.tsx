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

const submissionModes = ["PDF Upload", "Code / ZIP", "In-Class"] as const;
type SubmissionMode = (typeof submissionModes)[number];

type QuestionFile = {
  name: string;
  size: number;
};

const maxFileSize = 25 * 1024 * 1024;

function formatFileSize(size: number) {
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;
}

export default function FacultyNewTaskScreen() {
  const insets = useSafeAreaInsets();
  const [subject, setSubject] = useState<string>(subjects[0]);
  const [subjectOptionsOpen, setSubjectOptionsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [dueDate, setDueDate] = useState("04-01-2027");
  const [maxMarks, setMaxMarks] = useState("15");
  const [submissionMode, setSubmissionMode] = useState<SubmissionMode>("PDF Upload");
  const [questionFile, setQuestionFile] = useState<QuestionFile | null>(null);
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [allowLate, setAllowLate] = useState(false);
  const [error, setError] = useState("");

  const chooseQuestionFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "image/jpeg",
          "image/png",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        ],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const selected = result.assets[0];
      if ((selected.size ?? 0) > maxFileSize) {
        setError("Question sheet must be 25 MB or smaller.");
        return;
      }
      setQuestionFile({ name: selected.name, size: selected.size ?? 0 });
      setError("");
    } catch {
      setError("Unable to select the question sheet. Please try again.");
    }
  };

  const publishTask = () => {
    if (!title.trim()) {
      setError("Enter a task title.");
      return;
    }
    if (!instructions.trim()) {
      setError("Enter the task instructions.");
      return;
    }
    if (!/^\d{2}-\d{2}-\d{4}$/.test(dueDate)) {
      setError("Enter the due date in DD-MM-YYYY format.");
      return;
    }
    if (!Number.isInteger(Number(maxMarks)) || Number(maxMarks) < 1) {
      setError("Enter a valid maximum mark.");
      return;
    }
    setError("");
    Alert.alert(
      "Publishing unavailable",
      "The assignment service is not connected yet. Your task has not been published.",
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
            accessibilityLabel="Go back to assignments"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}
          >
            <Ionicons name="arrow-back" size={17} color={colors.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>New Task</Text>
            <Text style={styles.subtitle}>Create Class Assignment or Lab</Text>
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
              size={12}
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
                    <Ionicons name="checkmark" size={13} color={colors.ink} />
                  ) : null}
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Task Title</Text>
          <TextInput
            accessibilityLabel="Task title"
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              setError("");
            }}
            maxLength={120}
            placeholder="Assignment 4: Disk Scheduling Algorithms"
            style={styles.input}
          />
          <Text style={[styles.fieldLabel, styles.instructionsLabel]}>Instructions</Text>
          <TextInput
            accessibilityLabel="Task instructions"
            value={instructions}
            onChangeText={(value) => {
              setInstructions(value);
              setError("");
            }}
            maxLength={1000}
            multiline
            textAlignVertical="top"
            placeholder="Describe the assignment, requirements, and submission guidelines..."
            style={[styles.input, styles.instructionsInput]}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Deadline &amp; Grading</Text>
          <View style={styles.gradingRow}>
            <View style={styles.gradingField}>
              <Text style={styles.smallLabel}>Due Date</Text>
              <View style={styles.dateInputBox}>
                <TextInput
                  accessibilityLabel="Due date"
                  value={dueDate}
                  onChangeText={(value) => {
                    setDueDate(value);
                    setError("");
                  }}
                  maxLength={10}
                  keyboardType="numbers-and-punctuation"
                  style={styles.dateInput}
                />
                <Ionicons name="calendar-outline" size={12} color={colors.ink} />
              </View>
            </View>
            <View style={styles.gradingField}>
              <Text style={styles.smallLabel}>Max Marks</Text>
              <TextInput
                accessibilityLabel="Maximum marks"
                value={maxMarks}
                onChangeText={(value) => {
                  setMaxMarks(value);
                  setError("");
                }}
                keyboardType="number-pad"
                style={styles.marksInput}
              />
            </View>
          </View>
          <Text style={[styles.smallLabel, styles.modeLabel]}>Submission Mode</Text>
          <View style={styles.modeRow}>
            {submissionModes.map((mode) => {
              const selected = mode === submissionMode;
              return (
                <Pressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setSubmissionMode(mode)}
                  style={[styles.modeChip, selected ? styles.modeChipActive : null]}
                >
                  <Text style={[styles.modeText, selected ? styles.modeTextActive : null]}>
                    {mode}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.questionHeader}>
            <View>
              <Text style={styles.cardTitle}>Question Sheet</Text>
              <Text style={styles.questionHint}>PDF or handwritten photo</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => void chooseQuestionFile()}
              style={({ pressed }) => [styles.uploadButton, pressed ? styles.pressed : null]}
            >
              <Ionicons name="cloud-upload-outline" size={12} color={colors.onPrimary} />
              <Text style={styles.uploadText}>Upload</Text>
            </Pressable>
          </View>

          {questionFile ? (
            <View style={styles.fileRow}>
              <View style={styles.fileIcon}>
                <Ionicons name="document-text-outline" size={14} color={colors.ink} />
              </View>
              <View style={styles.fileCopy}>
                <Text numberOfLines={1} style={styles.fileName}>{questionFile.name}</Text>
                <Text style={styles.fileMeta}>{formatFileSize(questionFile.size)} · Attached</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove question sheet"
                onPress={() => setQuestionFile(null)}
                hitSlop={8}
              >
                <Ionicons name="close" size={15} color={colors.inkMuted} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => void chooseQuestionFile()}
              style={({ pressed }) => [styles.filePicker, pressed ? styles.pressed : null]}
            >
              <View style={styles.cameraIcon}>
                <Ionicons name="camera-outline" size={16} color={colors.ink} />
              </View>
              <Text style={styles.browseTitle}>Upload Handwritten Questions or PDF</Text>
              <Text style={styles.browseHint}>JPG, PNG, PDF, or DOCX · Max 25 MB</Text>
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
            icon="time-outline"
            label="Allow Late Submissions"
            value={allowLate}
            onChange={setAllowLate}
          />
        </View>

        {error ? <Text selectable style={styles.errorText}>{error}</Text> : null}

        <View style={styles.publishBorder}>
          <Pressable
            accessibilityRole="button"
            onPress={publishTask}
            style={({ pressed }) => [styles.publishButton, pressed ? styles.pressed : null]}
          >
            <Ionicons name="paper-plane-outline" size={12} color={colors.onPrimary} />
            <Text style={styles.publishText}>Publish Task to Class</Text>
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
      <Ionicons name={icon} size={12} color={colors.inkMuted} />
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
    minHeight: 35,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  backButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  headerCopy: {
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
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    padding: 10,
  },
  fieldLabel: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "600",
    color: colors.ink,
  },
  subjectSelector: {
    minHeight: 33,
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    gap: 5,
  },
  subjectValue: {
    flex: 1,
    fontSize: 8,
    lineHeight: 11,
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
    minHeight: 30,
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
  input: {
    minHeight: 32,
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    paddingHorizontal: 8,
    fontSize: 8,
    lineHeight: 12,
    color: colors.ink,
  },
  instructionsLabel: {
    marginTop: 7,
  },
  instructionsInput: {
    minHeight: 55,
    paddingTop: 7,
  },
  cardTitle: {
    fontFamily: fonts.serif,
    fontSize: 11,
    lineHeight: 14,
    color: colors.ink,
  },
  gradingRow: {
    marginTop: 5,
    flexDirection: "row",
    gap: 8,
  },
  gradingField: {
    flex: 1,
    gap: 3,
  },
  smallLabel: {
    fontSize: 7,
    lineHeight: 10,
    color: colors.inkSoft,
  },
  dateInputBox: {
    minHeight: 31,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    gap: 3,
  },
  dateInput: {
    flex: 1,
    paddingVertical: 4,
    fontSize: 8,
    color: colors.ink,
  },
  marksInput: {
    minHeight: 31,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 8,
    color: colors.ink,
  },
  modeLabel: {
    marginTop: 7,
  },
  modeRow: {
    marginTop: 3,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  modeChip: {
    minHeight: 19,
    borderRadius: 10,
    backgroundColor: colors.field,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 7,
  },
  modeChipActive: {
    backgroundColor: colors.primary,
  },
  modeText: {
    fontSize: 7,
    lineHeight: 9,
    color: colors.inkSoft,
  },
  modeTextActive: {
    fontWeight: "700",
    color: colors.onPrimary,
  },
  questionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  questionHint: {
    fontSize: 7,
    lineHeight: 9,
    color: colors.inkMuted,
  },
  uploadButton: {
    minHeight: 24,
    borderRadius: 13,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    gap: 3,
  },
  uploadText: {
    fontSize: 7,
    lineHeight: 9,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  filePicker: {
    minHeight: 72,
    marginTop: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    alignItems: "center",
    justifyContent: "center",
    padding: 7,
    gap: 2,
  },
  cameraIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelSky,
  },
  browseTitle: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "600",
    color: colors.ink,
  },
  browseHint: {
    fontSize: 7,
    lineHeight: 9,
    color: colors.inkMuted,
  },
  fileRow: {
    minHeight: 37,
    marginTop: 6,
    borderRadius: 9,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 6,
  },
  fileIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelSky,
  },
  fileCopy: {
    flex: 1,
  },
  fileName: {
    fontSize: 7,
    lineHeight: 10,
    fontWeight: "600",
    color: colors.ink,
  },
  fileMeta: {
    fontSize: 7,
    lineHeight: 9,
    color: colors.inkMuted,
  },
  optionsCard: {
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    paddingHorizontal: 9,
  },
  optionRow: {
    minHeight: 29,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  optionLabel: {
    flex: 1,
    fontSize: 8,
    lineHeight: 11,
    color: colors.ink,
  },
  optionDivider: {
    height: 1,
    backgroundColor: colors.hairline,
  },
  checkbox: {
    width: 12,
    height: 12,
    borderRadius: 6,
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
    fontSize: 8,
    lineHeight: 12,
    color: colors.dangerText,
  },
  publishBorder: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.haloPink,
    backgroundColor: colors.haloViolet,
    padding: 2,
  },
  publishButton: {
    minHeight: 35,
    borderRadius: 999,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  publishText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.75,
  },
});
