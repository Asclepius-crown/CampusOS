import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { FacultyNavigationBar } from "@/faculty/components/faculty-navigation-bar";

const categories = ["All", "University", "College", "Department", "Examination"] as const;
type NoticeCategory = (typeof categories)[number];

type Notice = {
  category: Exclude<NoticeCategory, "All">;
  date: string;
  title: string;
  description: string;
};

const notices: readonly Notice[] = [
  {
    category: "Examination",
    date: "20 Dec 2026",
    title: "BEU Odd Semester Mid-Term Exam Schedule",
    description:
      "Faculty members are requested to submit internal assessment marks and 75% attendance eligibility lists by 28 Dec 2026.",
  },
  {
    category: "University",
    date: "18 Dec 2026",
    title: "Bihar Engineering University Academic Calendar",
    description:
      "Updated practical examination window for B.Tech Semesters 3, 5, and 7 has been published on the university portal.",
  },
  {
    category: "Department",
    date: "17 Dec 2026",
    title: "CSE Lab Viva & Project Review",
    description:
      "Departmental review meeting for Sem 7 major projects is scheduled for Friday at 03:00 PM in Seminar Hall 1.",
  },
  {
    category: "College",
    date: "15 Dec 2026",
    title: "GEC Buxar Winter Workshop on AI Systems",
    description:
      "All CSE faculty coordinators are invited to nominate 10 students per section for the 3-day hands-on workshop.",
  },
];

const categoryColors: Record<Notice["category"], string> = {
  Examination: "#FCE5EA",
  University: colors.labelSky,
  College: "#F7E5C6",
  Department: colors.labelMint,
};

export default function FacultyNoticesScreen() {
  const insets = useSafeAreaInsets();
  const [selectedCategory, setSelectedCategory] = useState<NoticeCategory>("All");

  const filteredNotices =
    selectedCategory === "All"
      ? notices
      : notices.filter((notice) => notice.category === selectedCategory);

  return (
    <View style={styles.root}>
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/(faculty)/dashboard" as never);
          }}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
        </Pressable>
      </View>

      <View style={styles.titleHeader}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Notices</Text>
          <Text style={styles.subtitle}>University, College &amp; Dept Updates</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(faculty)/publish-notice" as never)}
          style={({ pressed }) => [styles.publishButton, pressed ? styles.pressed : null]}
        >
          <Ionicons name="add" size={16} color={colors.onPrimary} />
          <Text style={styles.publishText}>Publish</Text>
        </Pressable>
      </View>

      <View style={styles.categoryBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map((category) => {
            const active = category === selectedCategory;
            return (
              <Pressable
                key={category}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedCategory(category)}
                style={[styles.categoryChip, active ? styles.categoryChipActive : null]}
              >
                <Text style={[styles.categoryText, active ? styles.categoryTextActive : null]}>
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.noticeList,
          {
            paddingBottom: Math.max(insets.bottom, 20) + 76,
          },
        ]}
      >
        {filteredNotices.length ? (
          filteredNotices.map((notice) => (
            <View key={notice.title} style={styles.noticeCard}>
              <View style={styles.noticeMetaRow}>
                <View
                  style={[
                    styles.noticeCategory,
                    { backgroundColor: categoryColors[notice.category] },
                  ]}
                >
                  <Text style={styles.noticeCategoryText}>{notice.category}</Text>
                </View>
                <Text style={styles.noticeDate}>{notice.date}</Text>
              </View>
              <Text style={styles.noticeTitle}>{notice.title}</Text>
              <Text style={styles.noticeDescription}>{notice.description}</Text>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={26} color={colors.inkMuted} />
            <Text style={styles.emptyTitle}>No notices in this category</Text>
            <Text style={styles.emptyDescription}>
              Choose another category to see more updates.
            </Text>
          </View>
        )}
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
  header: {
    minHeight: 54,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  titleHeader: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 9,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 21,
    lineHeight: 26,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.inkMuted,
  },
  publishButton: {
    minHeight: 38,
    borderRadius: 20,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    gap: 2,
  },
  publishText: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.75,
  },
  categoryBar: {
    minHeight: 43,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  categoryList: {
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 6,
  },
  categoryChip: {
    minHeight: 26,
    borderRadius: 14,
    backgroundColor: colors.field,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 11,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
  },
  categoryText: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.ink,
  },
  categoryTextActive: {
    fontWeight: "700",
    color: colors.onPrimary,
  },
  noticeList: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 10,
  },
  noticeCard: {
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingTop: 13,
    paddingBottom: 14,
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.06)",
  },
  noticeMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  noticeCategory: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  noticeCategoryText: {
    fontSize: 9,
    lineHeight: 12,
    color: colors.ink,
  },
  noticeDate: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.inkMuted,
  },
  noticeTitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.ink,
  },
  noticeDescription: {
    marginTop: 7,
    fontSize: 12,
    lineHeight: 18,
    color: colors.inkSoft,
  },
  emptyState: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: colors.surface,
    padding: 22,
  },
  emptyTitle: {
    marginTop: 10,
    fontFamily: fonts.serif,
    fontSize: 17,
    lineHeight: 22,
    color: colors.ink,
  },
  emptyDescription: {
    marginTop: 4,
    textAlign: "center",
    fontSize: 12,
    lineHeight: 17,
    color: colors.inkMuted,
  },
});
