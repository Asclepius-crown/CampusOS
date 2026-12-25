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
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { FacultyNavigationBar } from "@/faculty/components/faculty-navigation-bar";

type Note = {
  code: string;
  semester: number;
  section: string;
  title: string;
  size: string;
  date: string;
  viewed: string;
};

const notes: readonly Note[] = [
  {
    code: "CS-502",
    semester: 5,
    section: "A",
    title: "Unit 3: Virtual Memory & Paging",
    size: "2.4 MB",
    date: "22 Dec 2026",
    viewed: "58/62 Viewed",
  },
  {
    code: "CS-504",
    semester: 5,
    section: "B",
    title: "Module 4: BCNF & Normalization",
    size: "3.1 MB",
    date: "18 Dec 2026",
    viewed: "54/60 Viewed",
  },
  {
    code: "CS-502",
    semester: 5,
    section: "A",
    title: "Unit 2: Semaphores & Deadlocks",
    size: "1.8 MB",
    date: "14 Dec 2026",
    viewed: "61/62 Viewed",
  },
  {
    code: "CS-301",
    semester: 3,
    section: "A",
    title: "AVL Trees & Rotations Handout",
    size: "1.5 MB",
    date: "10 Dec 2026",
    viewed: "63/64 Viewed",
  },
];

const filters = [
  { label: "All Subjects", code: null },
  { label: "CS-502 · OS", code: "CS-502" },
  { label: "CS-504 · DBMS", code: "CS-504" },
  { label: "CS-301", code: "CS-301" },
] as const;

export default function FacultyNotesScreen() {
  const insets = useSafeAreaInsets();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const filteredNotes = selectedCode
    ? notes.filter((note) => note.code === selectedCode)
    : notes;

  const chooseUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf"],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      Alert.alert(
        "Upload unavailable",
        `${result.assets[0].name} was selected, but shared note storage is not connected yet.`,
      );
    } catch {
      Alert.alert("Unable to select file", "Please try again.");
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
            paddingBottom: insets.bottom + 88,
          },
        ]}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/(faculty)/dashboard" as never);
            }}
            style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}
          >
            <Ionicons name="arrow-back" size={18} color={colors.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Lecture Notes</Text>
            <Text style={styles.subtitle}>Study Materials &amp; Handouts</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => void chooseUpload()}
            style={({ pressed }) => [styles.uploadButton, pressed ? styles.pressed : null]}
          >
            <Ionicons name="add" size={15} color={colors.onPrimary} />
            <Text style={styles.uploadText}>Upload</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filters.map((filter) => {
            const selected = filter.code === selectedCode;
            return (
              <Pressable
                key={filter.label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setSelectedCode(filter.code)}
                style={[styles.filterChip, selected ? styles.filterChipActive : null]}
              >
                <Text style={[styles.filterText, selected ? styles.filterTextActive : null]}>
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.sectionTitle}>Shared Materials</Text>
        <View style={styles.notesList}>
          {filteredNotes.map((note) => (
            <View key={`${note.code}-${note.title}`} style={styles.noteCard}>
              <View style={styles.noteTop}>
                <View style={styles.fileIcon}>
                  <Ionicons name="document-text-outline" size={17} color={colors.ink} />
                </View>
                <View style={styles.noteCopy}>
                  <Text style={styles.noteMeta}>
                    {note.code} · Sem {note.semester} {note.section}
                  </Text>
                  <Text style={styles.noteTitle}>{note.title}</Text>
                </View>
                <View style={styles.pdfBadge}>
                  <Text style={styles.pdfText}>PDF</Text>
                </View>
              </View>

              <View style={styles.noteFooter}>
                <View style={styles.noteStats}>
                  <Text style={styles.fileInfo}>{note.size} · {note.date}</Text>
                  <View style={styles.viewedBadge}>
                    <Text style={styles.viewedText}>{note.viewed}</Text>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Read ${note.title}`}
                  onPress={() =>
                    Alert.alert(
                      "Preview unavailable",
                      "The shared notes preview service is not connected yet.",
                    )
                  }
                  style={({ pressed }) => [styles.readButton, pressed ? styles.pressed : null]}
                >
                  <Ionicons name="book-outline" size={11} color={colors.onPrimary} />
                  <Text style={styles.readText}>Read</Text>
                </Pressable>
              </View>
            </View>
          ))}
          {filteredNotes.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No shared materials for this subject yet.</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
      <FacultyNavigationBar active="Subjects" />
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
    paddingHorizontal: 12,
    gap: 9,
  },
  header: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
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
  headerCopy: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.inkMuted,
  },
  uploadButton: {
    minHeight: 30,
    borderRadius: 16,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    gap: 2,
  },
  uploadText: {
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  filterRow: {
    alignItems: "center",
    gap: 5,
    paddingVertical: 2,
  },
  filterChip: {
    minHeight: 22,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontSize: 8,
    lineHeight: 10,
    color: colors.ink,
  },
  filterTextActive: {
    fontWeight: "700",
    color: colors.onPrimary,
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 12,
    lineHeight: 16,
    color: colors.ink,
  },
  notesList: {
    gap: 8,
  },
  noteCard: {
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
  },
  noteTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
  },
  fileIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.labelSky,
  },
  noteCopy: {
    flex: 1,
    gap: 2,
  },
  noteMeta: {
    fontSize: 8,
    lineHeight: 11,
    color: colors.ink,
  },
  noteTitle: {
    fontFamily: fonts.serif,
    fontSize: 12,
    lineHeight: 15,
    color: colors.ink,
  },
  pdfBadge: {
    borderRadius: 8,
    backgroundColor: colors.field,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  pdfText: {
    fontSize: 7,
    lineHeight: 9,
    color: colors.inkMuted,
  },
  noteFooter: {
    marginTop: 7,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
  },
  noteStats: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
  },
  fileInfo: {
    fontSize: 7,
    lineHeight: 10,
    color: colors.inkMuted,
  },
  viewedBadge: {
    borderRadius: 8,
    backgroundColor: colors.labelMint,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  viewedText: {
    fontSize: 7,
    lineHeight: 9,
    color: colors.ink,
  },
  readButton: {
    minHeight: 25,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingHorizontal: 8,
  },
  readText: {
    fontSize: 8,
    lineHeight: 10,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  emptyState: {
    minHeight: 80,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.surface,
    padding: 14,
  },
  emptyText: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.inkMuted,
  },
  pressed: {
    opacity: 0.75,
  },
});
