import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radii } from "@/constants/theme";

type NoticeBoard = "university" | "college";

type NoticeCategoryStyle = {
  bg: string;
  text: string;
};

type NoticeItem = {
  id: string;
  board: NoticeBoard;
  category: string;
  categoryStyle: NoticeCategoryStyle;
  date: string;
  title: string;
  summary: string;
  issuer: string;
  referenceNo: string;
};

const NOTICES: readonly NoticeItem[] = [
  {
    id: "uni-1",
    board: "university",
    category: "EXAMINATION",
    categoryStyle: { bg: colors.labelPeach, text: colors.ink },
    date: "Dec 12, 2026",
    title: "End-Semester Exam Schedule Released",
    summary:
      "Final timetable for Fall 2026 theory and lab assessments is live. Verify your seat numbers before Dec 16.",
    issuer: "Office of Examinations",
    referenceNo: "BEU/EXAM/2026/418",
  },
  {
    id: "uni-2",
    board: "university",
    category: "ACADEMIC",
    categoryStyle: { bg: colors.labelSky, text: colors.ink },
    date: "Dec 10, 2026",
    title: "Winter Break & Re-registration Dates",
    summary:
      "Campus closes Dec 22. Spring 2027 course registration opens Jan 4 at 9:00 AM via the student portal.",
    issuer: "Academic Registrar",
    referenceNo: "BEU/REG/2026/192",
  },
  {
    id: "uni-3",
    board: "university",
    category: "SCHOLARSHIP",
    categoryStyle: { bg: colors.labelMint, text: colors.ink },
    date: "Dec 08, 2026",
    title: "Merit Grant Renewal Window",
    summary:
      "Submit updated transcripts to the Financial Aid desk by Dec 20 to retain your Spring tuition waiver.",
    issuer: "Financial Aid Office",
    referenceNo: "BEU/FIN/2026/087",
  },
  {
    id: "uni-4",
    board: "university",
    category: "LIBRARY",
    categoryStyle: { bg: colors.chipFill, text: colors.inkSoft },
    date: "Dec 05, 2026",
    title: "24/7 Reading Room Hours",
    summary:
      "Central Library extends overnight study hall access through Dec 21 with student ID entry after 10:00 PM.",
    issuer: "Central Library",
    referenceNo: "BEU/LIB/2026/054",
  },
  {
    id: "col-1",
    board: "college",
    category: "STUDIO",
    categoryStyle: { bg: colors.labelMint, text: colors.ink },
    date: "Dec 12, 2026",
    title: "Design Systems Jury & Critique",
    summary:
      "Studio 4B juries begin at 10:00 AM on Dec 15. Pin up your final boards and prototype links 30 minutes early.",
    issuer: "Dept. of Design",
    referenceNo: "COL/DES/2026/112",
  },
  {
    id: "col-2",
    board: "college",
    category: "LABS",
    categoryStyle: { bg: colors.labelPeach, text: colors.ink },
    date: "Dec 11, 2026",
    title: "CS 301 Project Submission Portal",
    summary:
      "Push final repository tags and benchmark reports before Friday 11:59 PM for automated grading.",
    issuer: "Computer Science",
    referenceNo: "COL/CSE/2026/204",
  },
  {
    id: "col-3",
    board: "college",
    category: "EVENT",
    categoryStyle: { bg: colors.labelSky, text: colors.ink },
    date: "Dec 09, 2026",
    title: "Annual Tech & Design Showcase",
    summary:
      "Call for student demos — register your team at the Dean’s office by Dec 18 to reserve a booth.",
    issuer: "Dean’s Office",
    referenceNo: "COL/DEAN/2026/076",
  },
];

export default function NoticesScreen() {
  const insets = useSafeAreaInsets();
  const [activeBoard, setActiveBoard] = useState<NoticeBoard>("university");
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  const handleSelectBoard = useCallback((board: NoticeBoard) => {
    void Haptics.selectionAsync().catch(() => {});
    setActiveBoard(board);
  }, []);

  const handleToggleSavedFilter = useCallback(() => {
    void Haptics.selectionAsync().catch(() => {});
    if (!savedOnly && savedIds.length === 0) {
      showToast("No saved notices yet");
      return;
    }
    setSavedOnly((prev) => !prev);
  }, [savedIds.length, savedOnly, showToast]);

  const handleToggleBookmark = useCallback(
    (id: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setSavedIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
        showToast(exists ? "Removed from saved" : "Notice saved");
        if (exists && next.length === 0) {
          setSavedOnly(false);
        }
        return next;
      });
    },
    [showToast],
  );

  const visibleNotices = useMemo(() => {
    return NOTICES.filter((notice) => {
      if (notice.board !== activeBoard) return false;
      if (savedOnly && !savedIds.includes(notice.id)) return false;
      return true;
    });
  }, [activeBoard, savedIds, savedOnly]);

  const isUniversity = activeBoard === "university";
  const boardHeading = isUniversity ? "UNIVERSITY BOARD" : "COLLEGE BOARD";
  const countBadgeBg = isUniversity ? colors.labelSky : colors.labelMint;
  const countText = `${visibleNotices.length} ${visibleNotices.length === 1 ? "notice" : "notices"}`;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      {/* Top App Header */}
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.headerTitle}>
          Notices
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Saved notices"
          onPress={handleToggleSavedFilter}
          style={({ pressed }) => [
            styles.iconButton,
            savedOnly ? styles.iconButtonActive : null,
            pressed ? styles.iconButtonPressed : null,
          ]}
        >
          <Ionicons
            name={savedOnly ? "bookmark" : "bookmark-outline"}
            size={20}
            color={savedOnly ? colors.onPrimary : colors.ink}
          />
        </Pressable>
      </View>

      {/* Centered Pill Switcher (University / College) */}
      <View style={styles.switcherWrap}>
        <View style={styles.switcherTrack} accessibilityRole="tablist">
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isUniversity }}
            onPress={() => handleSelectBoard("university")}
            style={[
              styles.switcherTab,
              isUniversity ? styles.switcherTabActive : null,
            ]}
          >
            <Text
              style={[
                styles.switcherTabText,
                isUniversity ? styles.switcherTabTextActive : null,
              ]}
            >
              UNIVERSITY
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: !isUniversity }}
            onPress={() => handleSelectBoard("college")}
            style={[
              styles.switcherTab,
              !isUniversity ? styles.switcherTabActive : null,
            ]}
          >
            <Text
              style={[
                styles.switcherTabText,
                !isUniversity ? styles.switcherTabTextActive : null,
              ]}
            >
              COLLEGE
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 16 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {savedOnly ? `SAVED · ${boardHeading}` : boardHeading}
          </Text>
          <View style={[styles.countPill, { backgroundColor: countBadgeBg }]}>
            <Text style={styles.countPillText}>{countText}</Text>
          </View>
        </View>

        {visibleNotices.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="bookmark-outline" size={24} color={colors.inkMuted} />
            <Text style={styles.emptyTitle}>No saved notices in this board</Text>
            <Text style={styles.emptySubtitle}>
              Bookmark a circular to keep it pinned here for quick access.
            </Text>
          </View>
        ) : (
          <View style={styles.cardsList}>
            {visibleNotices.map((notice) => {
              const isSaved = savedIds.includes(notice.id);
              return (
                <View key={notice.id} style={styles.noticeCard}>
                  <View style={styles.cardTopRow}>
                    <View
                      style={[
                        styles.categoryPill,
                        { backgroundColor: notice.categoryStyle.bg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryPillText,
                          { color: notice.categoryStyle.text },
                        ]}
                      >
                        {notice.category}
                      </Text>
                    </View>
                    <Text style={styles.dateText}>{notice.date}</Text>
                  </View>

                  <Text style={styles.cardTitle}>{notice.title}</Text>
                  <Text style={styles.cardSummary}>{notice.summary}</Text>

                  <View style={styles.cardFooter}>
                    <Text style={styles.issuerText}>{notice.issuer}</Text>
                    <View style={styles.cardActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          isSaved ? "Remove bookmark" : "Bookmark notice"
                        }
                        onPress={() => handleToggleBookmark(notice.id)}
                        hitSlop={8}
                        style={styles.bookmarkMiniBtn}
                      >
                        <Ionicons
                          name={isSaved ? "bookmark" : "bookmark-outline"}
                          size={16}
                          color={isSaved ? colors.primary : colors.inkMuted}
                        />
                      </Pressable>

                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          setSelectedNotice(notice);
                          showToast(`Opening: ${notice.title}`);
                        }}
                        style={({ pressed }) => [
                          styles.viewCircularBtn,
                          pressed ? styles.viewCircularBtnPressed : null,
                        ]}
                      >
                        <Text style={styles.viewCircularText}>View Circular</Text>
                        <Ionicons
                          name="arrow-forward"
                          size={16}
                          color={colors.ink}
                        />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Circular Detail Modal */}
      <Modal
        visible={selectedNotice !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedNotice(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSelectedNotice(null)}
          />
          {selectedNotice ? (
            <View style={styles.modalCard}>
              <View style={styles.cardTopRow}>
                <View
                  style={[
                    styles.categoryPill,
                    { backgroundColor: selectedNotice.categoryStyle.bg },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryPillText,
                      { color: selectedNotice.categoryStyle.text },
                    ]}
                  >
                    {selectedNotice.category}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close circular"
                  onPress={() => setSelectedNotice(null)}
                  style={styles.modalCloseBtn}
                >
                  <Ionicons name="close" size={18} color={colors.ink} />
                </Pressable>
              </View>

              <Text style={styles.modalTitle}>{selectedNotice.title}</Text>
              <Text style={styles.modalMeta}>
                {selectedNotice.issuer} · {selectedNotice.date} · Ref{" "}
                {selectedNotice.referenceNo}
              </Text>
              <Text style={styles.modalBody}>{selectedNotice.summary}</Text>

              <View style={styles.modalFooter}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleToggleBookmark(selectedNotice.id)}
                  style={styles.modalSecondaryBtn}
                >
                  <Ionicons
                    name={
                      savedIds.includes(selectedNotice.id)
                        ? "bookmark"
                        : "bookmark-outline"
                    }
                    size={16}
                    color={colors.ink}
                  />
                  <Text style={styles.modalSecondaryText}>
                    {savedIds.includes(selectedNotice.id) ? "Saved" : "Save"}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSelectedNotice(null)}
                  style={styles.modalPrimaryBtn}
                >
                  <Text style={styles.modalPrimaryText}>Done</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Inline feedback toast */}
      {toastMessage ? (
        <View
          pointerEvents="none"
          style={[
            styles.toast,
            { bottom: Math.max(insets.bottom, 12) + 12 },
          ]}
        >
          <Text style={styles.toastText} numberOfLines={1}>
            {toastMessage}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  flexOne: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerTitle: {
    fontFamily: "Newsreader_500Medium",
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  iconButtonPressed: {
    backgroundColor: colors.canvasSoft,
  },
  switcherWrap: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: "center",
  },
  switcherTrack: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.full,
    padding: 4,
    gap: 4,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  switcherTab: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: "transparent",
  },
  switcherTabActive: {
    backgroundColor: colors.primary,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  switcherTabText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.8,
    color: colors.inkMuted,
  },
  switcherTabTextActive: {
    color: colors.onPrimary,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 1.2,
    color: colors.inkMuted,
  },
  countPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  countPillText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    lineHeight: 14,
    color: colors.ink,
  },
  cardsList: {
    gap: 12,
  },
  noticeCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    gap: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  categoryPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  categoryPillText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.6,
  },
  dateText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    lineHeight: 14,
    color: colors.inkMuted,
  },
  cardTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    lineHeight: 24,
    color: colors.ink,
  },
  cardSummary: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkSoft,
  },
  cardFooter: {
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  issuerText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    lineHeight: 14,
    color: colors.inkMuted,
    flex: 1,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bookmarkMiniBtn: {
    padding: 2,
  },
  viewCircularBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  viewCircularBtnPressed: {
    opacity: 0.6,
  },
  viewCircularText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
  emptySubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSoft,
    textAlign: "center",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.36)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 20,
    gap: 12,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: colors.chipFill,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontFamily: "Newsreader_500Medium",
    fontSize: 22,
    lineHeight: 28,
    color: colors.ink,
  },
  modalMeta: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  modalBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 23,
    color: colors.inkSoft,
  },
  modalFooter: {
    marginTop: 6,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  modalSecondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: colors.chipFill,
  },
  modalSecondaryText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: colors.ink,
  },
  modalPrimaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
  },
  modalPrimaryText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: colors.onPrimary,
  },
  toast: {
    position: "absolute",
    alignSelf: "center",
    maxWidth: "86%",
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radii.full,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  toastText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    lineHeight: 18,
    color: colors.onPrimary,
  },
});
