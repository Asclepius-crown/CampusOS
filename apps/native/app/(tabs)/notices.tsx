import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  type LayoutChangeEvent,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { colors, radii } from "@/constants/theme";
import { NOTICES_PDF_VIEWER_HTML } from "@/utils/notices-pdf-webview";
import {
  ALLOWED_NOTICE_HOSTS,
  BEU_UNIVERSITY_SCRAPE_JS,
  BOARD_URLS,
  isPdfUrl,
  parseCollegeNotices,
  parseUniversityNoticeRows,
  PdfViewerBridgeMessageSchema,
  resolveNoticePdfUrl,
} from "@/utils/notices-scraper";
import {
  downloadNoticePdfBase64,
  type NoticeBoard,
  type NoticeItem,
  type NoticesCache,
  readNoticesCache,
  readSavedNoticeIds,
  saveNoticePdfToDevice,
  writeNoticesCache,
  writeSavedNoticeIds,
} from "@/utils/notices-storage";
import { fetchWithTimeout, normalizeSafeHttpUrl } from "@/utils/safe-url";

const SAVED_IDS_QUERY_KEY = ["notices", "saved-ids"] as const;
const CACHE_QUERY_KEY = ["notices", "cache"] as const;
const COLLEGE_QUERY_KEY = ["notices", "college"] as const;
const TAB_EASING = Easing.bezier(0.22, 1, 0.36, 1);
const UNIVERSITY_SCRAPE_TIMEOUT_MS = 15_000;

type ViewerMode =
  | { kind: "resolving" }
  | { kind: "pdf"; base64: string; url: string }
  | { kind: "web"; url: string }
  | { kind: "error"; url: string; message: string };

export default function NoticesScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const universityWebViewRef = useRef<WebView<{}>>(null);
  const pdfWebViewRef = useRef<WebView<{}>>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const universityRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [activeBoard, setActiveBoard] = useState<NoticeBoard>("university");
  const [savedOnly, setSavedOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Independent University board state (loaded via hidden WebView)
  const [universityNotices, setUniversityNotices] = useState<NoticeItem[]>([]);
  const [universityLoading, setUniversityLoading] = useState(true);
  const [universityRefreshing, setUniversityRefreshing] = useState(false);
  const [universityError, setUniversityError] = useState(false);

  // In-app PDF / Circular viewer state
  const [viewingNotice, setViewingNotice] = useState<NoticeItem | null>(null);
  const [viewerMode, setViewerMode] = useState<ViewerMode>({ kind: "resolving" });
  const [viewerLoading, setViewerLoading] = useState(true);
  const [pdfEngineReady, setPdfEngineReady] = useState(false);
  const [viewerReloadKey, setViewerReloadKey] = useState(0);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Sliding pill tab indicator & panel enter animations
  const [tabLayouts, setTabLayouts] = useState<
    Partial<Record<NoticeBoard, { x: number; width: number }>>
  >({});
  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(0);
  const panelOpacity = useSharedValue(1);
  const panelTranslateY = useSharedValue(0);

  const handleTabLayout = useCallback(
    (board: NoticeBoard) => (event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      setTabLayouts((prev) => {
        if (prev[board]?.x === x && prev[board]?.width === width) return prev;
        return { ...prev, [board]: { x, width } };
      });
    },
    [],
  );

  useEffect(() => {
    const target = tabLayouts[activeBoard];
    if (!target) return;
    if (indicatorW.value === 0) {
      indicatorX.value = target.x;
      indicatorW.value = target.width;
      return;
    }
    indicatorX.value = withTiming(target.x, { duration: 240, easing: TAB_EASING });
    indicatorW.value = withTiming(target.width, { duration: 240, easing: TAB_EASING });
  }, [activeBoard, indicatorW, indicatorX, tabLayouts]);

  const indicatorAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    width: indicatorW.value,
    opacity: indicatorW.value > 0 ? 1 : 0,
  }));

  const panelAnimatedStyle = useAnimatedStyle(() => ({
    opacity: panelOpacity.value,
    transform: [{ translateY: panelTranslateY.value }],
  }));

  const cacheQuery = useQuery({
    queryKey: CACHE_QUERY_KEY,
    queryFn: readNoticesCache,
    staleTime: Infinity,
  });

  const savedIdsQuery = useQuery({
    queryKey: SAVED_IDS_QUERY_KEY,
    queryFn: readSavedNoticeIds,
    staleTime: Infinity,
  });
  const savedIds = savedIdsQuery.data ?? [];

  // Hydrate university notices from local cache on first load
  useEffect(() => {
    const cachedUni = cacheQuery.data?.university;
    if (cachedUni && cachedUni.length > 0) {
      setUniversityNotices((prev) => (prev.length > 0 ? prev : cachedUni));
      setUniversityLoading(false);
    }
  }, [cacheQuery.data?.university]);

  const persistNoticesCache = useCallback(
    (patch: Partial<Pick<NoticesCache, "university" | "college">>) => {
      const current = queryClient.getQueryData<NoticesCache | null>(CACHE_QUERY_KEY);
      const next: NoticesCache = {
        university: patch.university ?? current?.university ?? [],
        college: patch.college ?? current?.college ?? [],
        updatedAt: Date.now(),
      };
      queryClient.setQueryData(CACHE_QUERY_KEY, next);
      void writeNoticesCache(next);
    },
    [queryClient],
  );

  // Independent College board query (React Query + local cache)
  const collegeQuery = useQuery({
    queryKey: COLLEGE_QUERY_KEY,
    queryFn: async () => {
      const response = await fetchWithTimeout(BOARD_URLS.college);
      if (!response.ok) throw new Error("Could not load college notices");
      const parsed = parseCollegeNotices(await response.text(), {
        bg: colors.labelSky,
        text: colors.ink,
      });
      if (parsed.length === 0) {
        throw new Error("Could not parse college notices from the page");
      }
      persistNoticesCache({ college: parsed });
      return parsed;
    },
    placeholderData: () => cacheQuery.data?.college,
  });

  const collegeNotices = collegeQuery.data ?? cacheQuery.data?.college ?? [];

  // Resolve and download PDF locally when opening a circular
  useEffect(() => {
    if (!viewingNotice) {
      setViewerMode({ kind: "resolving" });
      setPdfEngineReady(false);
      return;
    }

    let active = true;
    setViewerMode({ kind: "resolving" });
    setViewerLoading(true);
    setPdfEngineReady(false);

    (async () => {
      const initialUrl = normalizeSafeHttpUrl(viewingNotice.url);
      if (!initialUrl) {
        if (!active) return;
        setViewerMode({
          kind: "error",
          url: "",
          message: "This notice link is invalid or uses an unsupported protocol.",
        });
        setViewerLoading(false);
        return;
      }

      const resolvedPdfUrl = isPdfUrl(initialUrl)
        ? initialUrl
        : await resolveNoticePdfUrl(initialUrl);
      const targetUrl = resolvedPdfUrl ?? initialUrl;

      if (!active) return;

      if (isPdfUrl(targetUrl) && Platform.OS !== "web") {
        try {
          const base64 = await downloadNoticePdfBase64(targetUrl);
          if (!active) return;
          setViewerMode({ kind: "pdf", base64, url: targetUrl });
          return;
        } catch {
          if (!active) return;
          setViewerMode({
            kind: "error",
            url: targetUrl,
            message: "Could not download the PDF for offline viewing.",
          });
          setViewerLoading(false);
          return;
        }
      }

      setViewerMode({ kind: "web", url: targetUrl });
    })();

    return () => {
      active = false;
    };
  }, [viewingNotice, viewerReloadKey]);

  // Inject downloaded PDF base64 once PDF.js HTML reports ready
  useEffect(() => {
    if (viewerMode.kind !== "pdf" || !pdfEngineReady) return;
    const script = `window.renderPdfBase64(${JSON.stringify(viewerMode.base64)});true;`;
    pdfWebViewRef.current?.injectJavaScript(script);
  }, [pdfEngineReady, viewerMode]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (universityRefreshTimerRef.current) {
        clearTimeout(universityRefreshTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  const scheduleUniversityTimeout = useCallback(() => {
    if (universityRefreshTimerRef.current) {
      clearTimeout(universityRefreshTimerRef.current);
    }
    universityRefreshTimerRef.current = setTimeout(() => {
      setUniversityError(true);
      setUniversityLoading(false);
      setUniversityRefreshing(false);
    }, UNIVERSITY_SCRAPE_TIMEOUT_MS);
  }, []);

  useEffect(() => {
    scheduleUniversityTimeout();
  }, [scheduleUniversityTimeout]);

  const openExternalNoticeUrl = useCallback(
    (rawUrl?: string) => {
      if (!rawUrl) return;
      const safeUrl = normalizeSafeHttpUrl(rawUrl);
      if (!safeUrl) {
        showToast("Invalid notice URL");
        return;
      }
      void Linking.openURL(safeUrl).catch(() => {
        showToast("Unable to open notice link");
      });
    },
    [showToast],
  );

  const handleSelectBoard = useCallback(
    (board: NoticeBoard) => {
      if (board === activeBoard) return;
      void Haptics.selectionAsync().catch(() => {});
      setActiveBoard(board);
      setPage(0);
      panelOpacity.value = 0;
      panelTranslateY.value = 8;
      panelOpacity.value = withTiming(1, { duration: 240, easing: TAB_EASING });
      panelTranslateY.value = withTiming(0, { duration: 240, easing: TAB_EASING });
    },
    [activeBoard, panelOpacity, panelTranslateY],
  );

  const handleToggleSavedFilter = useCallback(() => {
    void Haptics.selectionAsync().catch(() => {});
    if (!savedOnly && savedIds.length === 0) {
      showToast("No saved notices yet");
      return;
    }
    setSavedOnly((prev) => !prev);
    setPage(0);
  }, [savedIds.length, savedOnly, showToast]);

  const handleToggleBookmark = useCallback(
    (id: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      const current = queryClient.getQueryData<string[]>(SAVED_IDS_QUERY_KEY) ?? [];
      const exists = current.includes(id);
      const next = exists ? current.filter((item) => item !== id) : [...current, id];
      queryClient.setQueryData(SAVED_IDS_QUERY_KEY, next);
      void writeSavedNoticeIds(next);
      showToast(exists ? "Removed from saved" : "Notice saved");
      if (exists && next.length === 0) {
        setSavedOnly(false);
      }
    },
    [queryClient, showToast],
  );

  const handleDownloadPdf = useCallback(
    async (notice: NoticeItem, knownUrl?: string) => {
      if (downloadingId) return;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setDownloadingId(notice.id);
      try {
        const candidateUrl = knownUrl ?? notice.url;
        const pdfUrl = isPdfUrl(candidateUrl)
          ? candidateUrl
          : await resolveNoticePdfUrl(candidateUrl);

        if (!pdfUrl) {
          showToast("No PDF found for this notice");
          return;
        }

        const outcome = await saveNoticePdfToDevice(pdfUrl, notice.title);
        if (outcome === "saved") {
          showToast("PDF saved to device");
        } else if (outcome === "shared") {
          showToast("PDF ready to save");
        }
      } catch {
        showToast("Unable to download PDF");
      } finally {
        setDownloadingId(null);
      }
    },
    [downloadingId, showToast],
  );

  const handleRefresh = useCallback(() => {
    if (activeBoard === "college") {
      void collegeQuery.refetch();
      return;
    }
    setUniversityRefreshing(true);
    setUniversityError(false);
    universityWebViewRef.current?.reload();
    scheduleUniversityTimeout();
  }, [activeBoard, collegeQuery, scheduleUniversityTimeout]);

  const handleUniversityMessage = useCallback(
    (event: WebViewMessageEvent) => {
      if (universityRefreshTimerRef.current) {
        clearTimeout(universityRefreshTimerRef.current);
      }
      try {
        const result = parseUniversityNoticeRows(event.nativeEvent.data, {
          bg: colors.labelSky,
          text: colors.ink,
        });
        if (!result.ok || result.items.length === 0) {
          setUniversityError(true);
          if (universityNotices.length > 0) {
            showToast("Could not refresh university notices");
          }
          return;
        }
        setUniversityNotices(result.items);
        setUniversityError(false);
        persistNoticesCache({ university: result.items });
      } finally {
        setUniversityLoading(false);
        setUniversityRefreshing(false);
      }
    },
    [persistNoticesCache, showToast, universityNotices.length],
  );

  const handlePdfMessage = useCallback(
    (event: WebViewMessageEvent) => {
      let raw: unknown;
      try {
        raw = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }
      const parsed = PdfViewerBridgeMessageSchema.safeParse(raw);
      if (!parsed.success) return;

      if (parsed.data.type === "ready") {
        setPdfEngineReady(true);
      } else if (parsed.data.type === "loaded") {
        setViewerLoading(false);
      } else if (parsed.data.type === "error") {
        setViewerLoading(false);
        setViewerMode((prev) => ({
          kind: "error",
          url: "url" in prev ? prev.url : (viewingNotice?.url ?? ""),
          message:
            parsed.data.type === "error" && parsed.data.message
              ? parsed.data.message
              : "Unable to render PDF.",
        }));
      }
    },
    [viewingNotice?.url],
  );

  const isUniversity = activeBoard === "university";
  const activeBoardNotices = isUniversity ? universityNotices : collegeNotices;
  const isBoardLoading = isUniversity
    ? universityLoading && universityNotices.length === 0
    : collegeQuery.isLoading && collegeNotices.length === 0;
  const isBoardError = isUniversity
    ? universityError && universityNotices.length === 0
    : collegeQuery.isError && collegeNotices.length === 0;
  const isRefreshing = isUniversity ? universityRefreshing : collegeQuery.isRefetching;

  const visibleNotices = useMemo(() => {
    if (!savedOnly) return activeBoardNotices;
    return activeBoardNotices.filter((notice) => savedIds.includes(notice.id));
  }, [activeBoardNotices, savedIds, savedOnly]);

  const pageNotices = visibleNotices.slice(page * 10, page * 10 + 10);

  const boardHeading = isUniversity ? "UNIVERSITY BOARD" : "COLLEGE BOARD";
  const countBadgeBg = isUniversity ? colors.labelSky : colors.labelMint;
  const countText = `${visibleNotices.length} ${visibleNotices.length === 1 ? "notice" : "notices"}`;

  const externalViewerUrl =
    viewerMode.kind === "pdf" || viewerMode.kind === "web" || viewerMode.kind === "error"
      ? viewerMode.url
      : viewingNotice?.url;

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
          <View style={styles.switcherTrackInner}>
            <Animated.View
              pointerEvents="none"
              style={[styles.tabIndicator, indicatorAnimatedStyle]}
            />
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: isUniversity }}
              onLayout={handleTabLayout("university")}
              onPress={() => handleSelectBoard("university")}
              style={styles.switcherTab}
            >
              <Text
                style={[styles.switcherTabText, isUniversity ? styles.switcherTabTextActive : null]}
              >
                UNIVERSITY
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: !isUniversity }}
              onLayout={handleTabLayout("college")}
              onPress={() => handleSelectBoard("college")}
              style={styles.switcherTab}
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
      </View>

      {/* Main Content */}
      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 16 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Animated.View style={[styles.panelSection, panelAnimatedStyle]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {savedOnly ? `SAVED · ${boardHeading}` : boardHeading}
            </Text>
            <View style={[styles.countPill, { backgroundColor: countBadgeBg }]}>
              <Text style={styles.countPillText}>{countText}</Text>
            </View>
          </View>

          {isBoardLoading ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.emptyTitle}>Loading official notices…</Text>
            </View>
          ) : isBoardError ? (
            <View style={styles.emptyCard}>
              <Ionicons name="cloud-offline-outline" size={24} color={colors.inkMuted} />
              <Text style={styles.emptyTitle}>Could not load notices</Text>
              <Text style={styles.emptySubtitle}>
                Pull down to retry when your connection is back.
              </Text>
            </View>
          ) : visibleNotices.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="bookmark-outline" size={24} color={colors.inkMuted} />
              <Text style={styles.emptyTitle}>
                {savedOnly ? "No saved notices in this board" : "No notices found"}
              </Text>
              <Text style={styles.emptySubtitle}>
                {savedOnly
                  ? "Bookmark a circular to keep it pinned here for quick access."
                  : "Pull down to check for new circulars."}
              </Text>
            </View>
          ) : (
            <View style={styles.cardsStack}>
              {pageNotices.map((notice, index) => {
                const isSaved = savedIds.includes(notice.id);
                const isFirst = index === 0;
                const isLast = index === pageNotices.length - 1;
                return (
                  <View
                    key={notice.id}
                    style={[
                      styles.noticeCard,
                      !isFirst ? styles.noticeCardOverlap : null,
                      isFirst ? styles.noticeCardFirst : null,
                      isLast ? styles.noticeCardLast : null,
                    ]}
                  >
                    <View style={styles.cardTopRow}>
                      <View
                        style={[styles.categoryPill, { backgroundColor: notice.categoryStyle.bg }]}
                      >
                        <Text
                          style={[styles.categoryPillText, { color: notice.categoryStyle.text }]}
                        >
                          {notice.category}
                        </Text>
                      </View>
                      {notice.date ? <Text style={styles.dateText}>{notice.date}</Text> : null}
                    </View>

                    <Text style={styles.cardTitle}>{notice.title}</Text>
                    <Text style={styles.cardSummary}>{notice.summary}</Text>

                    <View style={styles.cardFooter}>
                      <Text style={styles.issuerText}>{notice.issuer}</Text>
                      <View style={styles.cardActions}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Download PDF"
                          disabled={downloadingId === notice.id}
                          onPress={() => void handleDownloadPdf(notice)}
                          hitSlop={8}
                          style={styles.bookmarkMiniBtn}
                        >
                          {downloadingId === notice.id ? (
                            <ActivityIndicator size={15} color={colors.primary} />
                          ) : (
                            <Ionicons name="download-outline" size={17} color={colors.inkMuted} />
                          )}
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={isSaved ? "Remove bookmark" : "Bookmark notice"}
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
                            setViewerLoading(true);
                            setViewingNotice(notice);
                          }}
                          style={({ pressed }) => [
                            styles.viewCircularBtn,
                            pressed ? styles.viewCircularBtnPressed : null,
                          ]}
                        >
                          <Text style={styles.viewCircularText}>View Circular</Text>
                          <Ionicons name="arrow-forward" size={16} color={colors.ink} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </Animated.View>

        {visibleNotices.length > 10 ? (
          <View style={styles.pagination}>
            <Pressable
              accessibilityRole="button"
              disabled={page === 0}
              onPress={() => setPage((current) => current - 1)}
            >
              <Text style={[styles.paginationText, page === 0 ? styles.paginationDisabled : null]}>
                Previous
              </Text>
            </Pressable>
            <Text style={styles.paginationText}>
              {page + 1} / {Math.ceil(visibleNotices.length / 10)}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={(page + 1) * 10 >= visibleNotices.length}
              onPress={() => setPage((current) => current + 1)}
            >
              <Text
                style={[
                  styles.paginationText,
                  (page + 1) * 10 >= visibleNotices.length ? styles.paginationDisabled : null,
                ]}
              >
                Next
              </Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      {/* Hidden WebView for BEU University Notices */}
      <View style={styles.hiddenWebView} pointerEvents="none">
        <WebView<{}>
          ref={universityWebViewRef}
          source={{ uri: BOARD_URLS.university }}
          originWhitelist={["*"]}
          containerStyle={styles.hiddenWebViewContainer}
          injectedJavaScript={BEU_UNIVERSITY_SCRAPE_JS}
          javaScriptCanOpenWindowsAutomatically={false}
          setSupportMultipleWindows={false}
          onShouldStartLoadWithRequest={(request) =>
            normalizeSafeHttpUrl(request.url, undefined, ALLOWED_NOTICE_HOSTS.university) !== null
          }
          onMessage={handleUniversityMessage}
          onHttpError={() => {
            if (universityRefreshTimerRef.current) {
              clearTimeout(universityRefreshTimerRef.current);
            }
            setUniversityError(true);
            setUniversityLoading(false);
            setUniversityRefreshing(false);
          }}
          onError={() => {
            if (universityRefreshTimerRef.current) {
              clearTimeout(universityRefreshTimerRef.current);
            }
            setUniversityError(true);
            setUniversityLoading(false);
            setUniversityRefreshing(false);
          }}
        />
      </View>

      {/* In-App Circular / PDF.js Viewer Modal */}
      <Modal
        visible={viewingNotice !== null}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setViewingNotice(null)}
      >
        <View style={[styles.viewerScreen, { paddingTop: insets.top }]}>
          <View style={styles.viewerHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close circular"
              onPress={() => setViewingNotice(null)}
              style={styles.iconButton}
            >
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>

            <View style={styles.viewerTitleWrap}>
              <Text style={styles.viewerTitle} numberOfLines={1}>
                {viewingNotice?.title ?? "Circular"}
              </Text>
              {viewingNotice ? (
                <Text style={styles.viewerSubtitle} numberOfLines={1}>
                  {viewingNotice.issuer}
                  {viewingNotice.date ? ` · ${viewingNotice.date}` : ""}
                </Text>
              ) : null}
            </View>

            {viewingNotice ? (
              <View style={styles.viewerHeaderActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    savedIds.includes(viewingNotice.id) ? "Remove bookmark" : "Bookmark notice"
                  }
                  onPress={() => handleToggleBookmark(viewingNotice.id)}
                  style={styles.iconButton}
                >
                  <Ionicons
                    name={savedIds.includes(viewingNotice.id) ? "bookmark" : "bookmark-outline"}
                    size={18}
                    color={savedIds.includes(viewingNotice.id) ? colors.primary : colors.ink}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Download PDF"
                  disabled={downloadingId === viewingNotice.id}
                  onPress={() => void handleDownloadPdf(viewingNotice, externalViewerUrl)}
                  style={styles.iconButton}
                >
                  {downloadingId === viewingNotice.id ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons name="download-outline" size={18} color={colors.ink} />
                  )}
                </Pressable>
                {externalViewerUrl ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open in browser"
                    onPress={() => openExternalNoticeUrl(externalViewerUrl)}
                    style={styles.iconButton}
                  >
                    <Ionicons name="open-outline" size={18} color={colors.ink} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>

          <View style={styles.viewerBody}>
            {viewerMode.kind === "pdf" ? (
              <WebView<{}>
                key={`pdf-${viewerReloadKey}-${viewerMode.url}`}
                ref={pdfWebViewRef}
                originWhitelist={["*"]}
                source={{ html: NOTICES_PDF_VIEWER_HTML }}
                style={styles.flexOne}
                javaScriptCanOpenWindowsAutomatically={false}
                setSupportMultipleWindows={false}
                onShouldStartLoadWithRequest={(request) => request.url === "about:blank"}
                onMessage={handlePdfMessage}
                onError={() => {
                  setViewerLoading(false);
                  setViewerMode((prev) => ({
                    kind: "error",
                    url: "url" in prev ? prev.url : (viewingNotice?.url ?? ""),
                    message: "Unable to render PDF.",
                  }));
                }}
                scalesPageToFit
              />
            ) : viewerMode.kind === "web" ? (
              <WebView
                key={`web-${viewerReloadKey}-${viewerMode.url}`}
                originWhitelist={["*"]}
                source={{ uri: viewerMode.url }}
                style={styles.flexOne}
                javaScriptCanOpenWindowsAutomatically={false}
                setSupportMultipleWindows={false}
                onShouldStartLoadWithRequest={(request) =>
                  normalizeSafeHttpUrl(request.url) !== null
                }
                onLoadStart={() => setViewerLoading(true)}
                onLoadEnd={() => setViewerLoading(false)}
                onError={() => {
                  setViewerLoading(false);
                  setViewerMode((prev) => ({
                    kind: "error",
                    url: "url" in prev ? prev.url : (viewingNotice?.url ?? ""),
                    message: "Unable to load circular page.",
                  }));
                }}
                allowsInlineMediaPlayback
                scalesPageToFit
              />
            ) : viewerMode.kind === "error" ? (
              <View style={styles.viewerErrorWrap}>
                <Ionicons name="document-text-outline" size={28} color={colors.inkMuted} />
                <Text style={styles.emptyTitle}>{viewerMode.message}</Text>
                <View style={styles.viewerErrorActions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setViewerReloadKey((k) => k + 1)}
                    style={styles.retryBtn}
                  >
                    <Text style={styles.retryBtnText}>Retry</Text>
                  </Pressable>
                  {normalizeSafeHttpUrl(viewerMode.url) ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => openExternalNoticeUrl(viewerMode.url)}
                      style={styles.browserFallbackBtn}
                    >
                      <Text style={styles.browserFallbackText}>Open in Browser</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {viewerLoading && viewerMode.kind !== "error" ? (
              <View style={styles.viewerLoader} pointerEvents="none">
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.viewerLoaderText}>
                  {viewerMode.kind === "resolving" ? "Fetching circular PDF…" : "Rendering PDF…"}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Inline feedback toast */}
      {toastMessage ? (
        <View
          pointerEvents="none"
          style={[styles.toast, { bottom: Math.max(insets.bottom, 12) + 12 }]}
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.full,
    padding: 4,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  switcherTrackInner: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tabIndicator: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  switcherTab: {
    zIndex: 1,
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: "transparent",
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
  panelSection: {
    gap: 16,
  },
  cardsStack: {
    borderRadius: radii.lg,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  paginationText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: colors.ink,
    padding: 8,
  },
  paginationDisabled: {
    color: colors.inkMuted,
    opacity: 0.5,
  },
  hiddenWebView: {
    position: "absolute",
    width: 1,
    height: 1,
    top: -10,
    left: -10,
    opacity: 0,
    overflow: "hidden",
  },
  hiddenWebViewContainer: {
    flex: 0,
    width: 1,
    height: 1,
  },
  noticeCard: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    gap: 8,
  },
  noticeCardOverlap: {
    marginTop: -1,
  },
  noticeCardFirst: {
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
  },
  noticeCardLast: {
    borderBottomLeftRadius: radii.lg,
    borderBottomRightRadius: radii.lg,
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
    flexShrink: 1,
    textAlign: "right",
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    lineHeight: 14,
    color: colors.inkMuted,
  },
  cardTitle: {
    width: "100%",
    flexShrink: 1,
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    lineHeight: 24,
    color: colors.ink,
  },
  cardSummary: {
    width: "100%",
    flexShrink: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkSoft,
  },
  cardFooter: {
    paddingTop: 8,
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
    textAlign: "center",
  },
  emptySubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSoft,
    textAlign: "center",
  },
  viewerScreen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  viewerHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    backgroundColor: colors.canvas,
  },
  viewerTitleWrap: {
    flex: 1,
    gap: 2,
  },
  viewerTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    lineHeight: 20,
    color: colors.ink,
  },
  viewerSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  viewerHeaderActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  viewerBody: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  viewerLoader: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.surface,
  },
  viewerLoaderText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: colors.inkMuted,
  },
  viewerErrorWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  viewerErrorActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  retryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
  },
  retryBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: colors.onPrimary,
  },
  browserFallbackBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: colors.chipFill,
  },
  browserFallbackText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: colors.ink,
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
