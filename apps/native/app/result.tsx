import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { colors, radii } from "@/constants/theme";
import {
  BEU_BASE_URL,
  type BeuStudentResult,
  type BeuSubjectResult,
  buildTurnstileHtml,
  DEFAULT_BEU_EXAM,
  fetchBeuResultExams,
  fetchBeuStudentResult,
  getSgpaLabels,
  readSavedRegNo,
  readSavedRegistrations,
  type SavedRegistration,
  type SelectedBeuExam,
  toRomanSemester,
  TurnstileBridgeMessageSchema,
  upsertSavedRegistration,
  writeSavedRegNo,
} from "@/lib/beu-result";
import { buildResultHtml, saveResultPdfToDevice } from "@/utils/result-pdf";
import { normalizeSafeHttpUrl } from "@/utils/safe-url";

const TURNSTILE_ALLOWED_HOSTS = ["beu-bih.ac.in", "challenges.cloudflare.com"] as const;

type ScorecardTab = "overview" | "theory" | "practical";

function formatShortDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function StackedSubjectCard({
  subject,
  isFirst,
  isLast,
}: {
  subject: BeuSubjectResult;
  isFirst: boolean;
  isLast: boolean;
}) {
  const grade = String(subject.grade ?? "")
    .trim()
    .toUpperCase();
  const isFail = grade === "F" || grade === "AB" || grade === "NA";

  return (
    <View
      style={[
        styles.stackedCard,
        isFirst && styles.stackedFirst,
        isLast && styles.stackedLast,
        !isFirst && styles.stackedOverlap,
      ]}
    >
      <View style={styles.subjectTop}>
        <View style={styles.subjectCodePill}>
          <Text style={styles.subjectCodeText}>{subject.code}</Text>
        </View>
        <View style={[styles.gradePill, isFail ? styles.gradePillFail : styles.gradePillPass]}>
          <Text style={[styles.gradeText, isFail ? styles.gradeTextFail : styles.gradeTextPass]}>
            {subject.grade || "-"}
          </Text>
        </View>
      </View>

      <Text selectable style={styles.subjectName}>
        {subject.name}
      </Text>

      <View style={styles.subjectMetrics}>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>ESE</Text>
          <Text style={styles.metricValue}>{subject.ese ?? "-"}</Text>
        </View>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>IA</Text>
          <Text style={styles.metricValue}>{subject.ia ?? "-"}</Text>
        </View>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Total</Text>
          <Text style={styles.metricValue}>{subject.total ?? "-"}</Text>
        </View>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Credit</Text>
          <Text style={styles.metricValue}>{subject.credit ?? "-"}</Text>
        </View>
      </View>
    </View>
  );
}

function SgpaAreaChart({
  labels,
  values,
  currentSem,
}: {
  labels: string[];
  values: (string | number | null | undefined)[];
  currentSem: number;
}) {
  const points = useMemo(() => {
    const parsed: { label: string; value: number; semIndex: number }[] = [];
    labels.forEach((label, idx) => {
      const raw = values[idx];
      const num = typeof raw === "number" ? raw : Number.parseFloat(String(raw ?? ""));
      if (!Number.isNaN(num) && num > 0) {
        parsed.push({ label: `Sem ${label}`, value: num, semIndex: idx + 1 });
      }
    });
    return parsed;
  }, [labels, values]);

  if (points.length === 0) {
    return (
      <View style={styles.emptyChartBox}>
        <Text style={styles.emptyChartText}>No SGPA history available</Text>
      </View>
    );
  }

  const width = 320;
  const baselineY = 100;
  const topY = 24;
  const padX = 28;
  const minVal = Math.max(0, Math.min(...points.map((p) => p.value)) - 0.6);
  const maxVal = Math.min(10, Math.max(...points.map((p) => p.value)) + 0.4);
  const span = Math.max(0.5, maxVal - minVal);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1 ? width / 2 : padX + (idx * (width - padX * 2)) / (points.length - 1);
    const y = baselineY - ((p.value - minVal) / span) * (baselineY - topY);
    return { ...p, x, y };
  });

  let linePath = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    linePath += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }

  const areaPath =
    coords.length === 1
      ? `M ${coords[0].x - 24} ${baselineY} L ${coords[0].x - 24} ${coords[0].y} L ${coords[0].x + 24} ${coords[0].y} L ${coords[0].x + 24} ${baselineY} Z`
      : `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`;

  return (
    <View style={{ width: "100%", paddingTop: 4 }}>
      <Svg viewBox="0 0 320 124" width="100%" height={132}>
        <Defs>
          <LinearGradient id="sgpaAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.labelMint} stopOpacity="0.75" />
            <Stop offset="100%" stopColor={colors.labelMint} stopOpacity="0.04" />
          </LinearGradient>
        </Defs>
        <Line
          x1="20"
          y1="24"
          x2="300"
          y2="24"
          stroke={colors.hairline}
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <Line
          x1="20"
          y1="62"
          x2="300"
          y2="62"
          stroke={colors.hairline}
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <Line x1="20" y1="100" x2="300" y2="100" stroke={colors.hairline} strokeWidth="1" />

        <Path d={areaPath} fill="url(#sgpaAreaGrad)" />
        {coords.length > 1 ? (
          <Path
            d={linePath}
            fill="none"
            stroke={colors.primary}
            strokeWidth="2.25"
            strokeLinecap="round"
          />
        ) : null}

        {coords.map((pt, idx) => {
          const isHighlight =
            pt.semIndex === currentSem || (idx === coords.length - 1 && currentSem > coords.length);
          return (
            <G key={pt.label}>
              {isHighlight ? (
                <Circle cx={pt.x} cy={pt.y} r="8" fill={colors.labelMint} fillOpacity="0.75" />
              ) : null}
              <Circle
                cx={pt.x}
                cy={pt.y}
                r={isHighlight ? "4.5" : "4"}
                fill={isHighlight ? colors.primary : colors.surface}
                stroke={colors.primary}
                strokeWidth="2"
              />
              <SvgText
                x={pt.x}
                y={Math.max(12, pt.y - 11)}
                textAnchor="middle"
                fill={isHighlight ? colors.primary : colors.inkSoft}
                fontSize={isHighlight ? "11.5" : "11"}
                fontWeight={isHighlight ? "700" : "600"}
              >
                {pt.value.toFixed(2)}
              </SvgText>
            </G>
          );
        })}
      </Svg>

      <View style={styles.chartLabelsRow}>
        {coords.map((pt, idx) => {
          const isHighlight =
            pt.semIndex === currentSem || (idx === coords.length - 1 && currentSem > coords.length);
          return (
            <Text
              key={pt.label}
              style={[styles.chartAxisLabel, isHighlight && styles.chartAxisLabelActive]}
            >
              {pt.label}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

export default function ResultScreen() {
  const insets = useSafeAreaInsets();
  const turnstileRef = useRef<WebView<{}>>(null);

  const [selectedExam, setSelectedExam] = useState<SelectedBeuExam>(DEFAULT_BEU_EXAM);
  const [regNo, setRegNo] = useState("");
  const [savedRegs, setSavedRegs] = useState<SavedRegistration[]>([]);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] = useState<"loading" | "ready" | "verified" | "error">(
    "loading",
  );
  const [turnstileKey, setTurnstileKey] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultData, setResultData] = useState<BeuStudentResult | null>(null);
  const [activeTab, setActiveTab] = useState<ScorecardTab>("overview");

  const [examPickerVisible, setExamPickerVisible] = useState(false);
  const [courseFilter, setCourseFilter] = useState<string>("All");
  const [pdfModalVisible, setPdfModalVisible] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const examsQuery = useQuery({
    queryKey: ["beu", "result-exams"],
    queryFn: fetchBeuResultExams,
    staleTime: 1000 * 60 * 30,
  });

  useEffect(() => {
    void readSavedRegNo().then((saved) => {
      if (saved) setRegNo(saved);
    });
    void readSavedRegistrations().then((list) => {
      setSavedRegs(list);
    });
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2200);
  }, []);

  const turnstileHtml = useMemo(() => buildTurnstileHtml(), []);

  const handleResetCaptcha = useCallback(() => {
    setCaptchaToken(null);
    setCaptchaStatus("loading");
    setTurnstileKey((k) => k + 1);
  }, []);

  const handleTurnstileMessage = useCallback((event: WebViewMessageEvent) => {
    let raw: unknown;
    try {
      raw = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    const parsed = TurnstileBridgeMessageSchema.safeParse(raw);
    if (!parsed.success) return;

    const msg = parsed.data;
    if (msg.type === "ready") {
      setCaptchaStatus("ready");
    } else if (msg.type === "token") {
      setCaptchaToken(msg.token);
      setCaptchaStatus("verified");
      setErrorMsg(null);
    } else if (msg.type === "expired") {
      setCaptchaToken(null);
      setCaptchaStatus("ready");
    } else if (msg.type === "error") {
      setCaptchaToken(null);
      setCaptchaStatus("error");
    }
  }, []);

  const handleFetchResult = useCallback(async () => {
    Keyboard.dismiss();
    const trimmedReg = regNo.trim();
    if (!trimmedReg) {
      setErrorMsg("Enter a valid BEU registration number.");
      return;
    }
    if (!captchaToken) {
      setErrorMsg("Complete the security check above first.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    try {
      const data = await fetchBeuStudentResult({
        exam: selectedExam,
        regNo: trimmedReg,
        captchaToken,
      });
      setResultData(data);
      setActiveTab("overview");
      void writeSavedRegNo(trimmedReg);
      const updated = await upsertSavedRegistration({
        regNo: trimmedReg,
        name: data.name || "Student",
        course: data.course || "B.Tech",
      });
      setSavedRegs(updated);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not fetch result. Please try again.";
      setErrorMsg(message);
      setCaptchaToken(null);
      setCaptchaStatus("ready");
      turnstileRef.current?.injectJavaScript(
        "window.resetTurnstile && window.resetTurnstile();true;",
      );
    } finally {
      setIsLoading(false);
    }
  }, [captchaToken, regNo, selectedExam]);

  const semesterRoman = toRomanSemester(selectedExam.semester);

  const resultHtml = useMemo(() => {
    if (!resultData) return "";
    return buildResultHtml(resultData, selectedExam.examName, semesterRoman);
  }, [resultData, selectedExam.examName, semesterRoman]);

  const handleDownloadPdf = useCallback(async () => {
    if (!resultData || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      const outcome = await saveResultPdfToDevice(resultData, selectedExam.examName, semesterRoman);
      if (outcome === "saved") {
        showToast("Result PDF saved");
      } else if (outcome === "shared") {
        showToast("Result PDF ready to save");
      }
    } catch (error) {
      console.error("Download PDF error:", error);
      showToast("Unable to save PDF");
    } finally {
      setIsDownloadingPdf(false);
    }
  }, [isDownloadingPdf, resultData, selectedExam.examName, semesterRoman, showToast]);

  const handleShareScorecard = useCallback(async () => {
    if (!resultData) return;
    const semSgpa = resultData.sgpa?.[Math.max(0, selectedExam.semester - 1)] ?? "-";
    const message = `${resultData.name} (${resultData.redg_no})\n${selectedExam.examName}\nSem ${semesterRoman} SGPA: ${semSgpa} | CGPA: ${resultData.cgpa ?? "-"}\nRemarks: ${resultData.fail_any?.trim() || "PASS"}`;
    try {
      await Share.share({ message });
    } catch {
      // Ignore cancelled share
    }
  }, [resultData, selectedExam.examName, selectedExam.semester, semesterRoman]);

  const courseTabs = useMemo(() => {
    const names = (examsQuery.data ?? []).map((c) => c.courseName);
    return ["All", ...names];
  }, [examsQuery.data]);

  const visibleExamGroups = useMemo(() => {
    const groups = examsQuery.data ?? [];
    if (courseFilter === "All") return groups;
    return groups.filter((g) => g.courseName === courseFilter);
  }, [courseFilter, examsQuery.data]);

  const sgpaLabels = useMemo(() => getSgpaLabels(selectedExam.examName), [selectedExam.examName]);

  const currentSemSgpa = useMemo(() => {
    if (!resultData?.sgpa) return "-";
    const idx = Math.max(0, selectedExam.semester - 1);
    return resultData.sgpa[idx] ?? "-";
  }, [resultData?.sgpa, selectedExam.semester]);

  const sgpaDeltaLabel = useMemo(() => {
    if (!resultData?.sgpa) return `Sem ${semesterRoman}`;
    const nums = resultData.sgpa
      .map((v) => (typeof v === "number" ? v : Number.parseFloat(String(v ?? ""))))
      .filter((n) => !Number.isNaN(n) && n > 0);
    if (nums.length < 2) return `Sem ${semesterRoman}`;
    const diff = nums[nums.length - 1] - nums[0];
    const sign = diff >= 0 ? "+" : "";
    return `${sign}${diff.toFixed(2)} overall`;
  }, [resultData?.sgpa, semesterRoman]);

  const remarksText = resultData?.fail_any?.trim() || "PASS";
  const isPass = remarksText.toUpperCase() === "PASS";

  const openOfficialPortal = useCallback(() => {
    const payload = {
      semester: selectedExam.semester,
      session: selectedExam.batchYear,
      exam_held: selectedExam.examHeld,
      exam_id: selectedExam.examId,
    };
    const encoded = typeof btoa === "function" ? btoa(JSON.stringify(payload)) : "";
    const url = `${BEU_BASE_URL}/result-two/${encodeURIComponent(selectedExam.examName)}?d=${encodeURIComponent(encoded)}`;
    void Linking.openURL(url);
  }, [selectedExam]);

  const handleHeaderBack = useCallback(() => {
    if (resultData) {
      setResultData(null);
      handleResetCaptcha();
    } else {
      router.back();
    }
  }, [handleResetCaptcha, resultData]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Custom App Header */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={resultData ? "Back to Result Lookup" : "Go back"}
            onPress={handleHeaderBack}
            style={styles.iconBtn}
          >
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </Pressable>
          <Text style={styles.headerTitle}>{resultData ? "Scorecard" : "BEU Results"}</Text>
        </View>

        {resultData ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share scorecard"
            onPress={() => void handleShareScorecard()}
            style={styles.iconBtn}
          >
            <Ionicons name="share-outline" size={20} color={colors.ink} />
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open official BEU portal"
            onPress={openOfficialPortal}
            style={styles.iconBtn}
          >
            <Ionicons name="open-outline" size={20} color={colors.ink} />
          </Pressable>
        )}
      </View>

      <ScrollView
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: Math.max(insets.left, insets.right, 16),
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 28) + 12,
          gap: 20,
          width: "100%",
          maxWidth: 460,
          alignSelf: "center",
        }}
      >
        {!resultData ? (
          <>
            {/* Lookup Form Card */}
            <View style={styles.lookupCard}>
              <View style={styles.lookupTopRow}>
                <View style={styles.lookupBrand}>
                  <View style={styles.brandIconBadge}>
                    <Ionicons name="ribbon-outline" size={18} color={colors.ink} />
                  </View>
                  <Text style={styles.brandCaption}>Bihar Engineering University</Text>
                </View>
                <View style={styles.livePill}>
                  <Text style={styles.livePillText}>Live</Text>
                </View>
              </View>

              {/* Step 1: Examination Selector */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>EXAMINATION</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setExamPickerVisible(true)}
                  style={styles.examSelector}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.examSelectorTitle} numberOfLines={2}>
                      {selectedExam.examName}
                    </Text>
                    <Text style={styles.examSelectorMeta}>
                      Sem {semesterRoman} · {selectedExam.examHeld} · Session {selectedExam.session}
                    </Text>
                  </View>
                  <View style={styles.changePill}>
                    <Text style={styles.changePillText}>Change</Text>
                  </View>
                </Pressable>
              </View>

              {/* Step 2: Registration Number */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>REGISTRATION NUMBER</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="card-outline" size={20} color={colors.inkMuted} />
                  <TextInput
                    value={regNo}
                    onChangeText={(text) => {
                      setRegNo(text);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="11-digit registration no."
                    placeholderTextColor={colors.inkMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="number-pad"
                    maxLength={15}
                    returnKeyType="done"
                    onSubmitEditing={() => void handleFetchResult()}
                    style={styles.textInput}
                  />
                  {regNo.length > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Clear registration number"
                      onPress={() => {
                        setRegNo("");
                        setErrorMsg(null);
                      }}
                      hitSlop={8}
                    >
                      <Ionicons name="close-circle" size={18} color={colors.inkMuted} />
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {/* Compact Security Check Strip + Turnstile WebView */}
              {Platform.OS !== "web" ? (
                <View style={styles.captchaWrap}>
                  <View style={styles.captchaStrip}>
                    <View style={styles.captchaStatusRow}>
                      <Ionicons
                        name={
                          captchaStatus === "verified"
                            ? "checkmark-circle"
                            : captchaStatus === "error"
                              ? "alert-circle"
                              : "shield-checkmark-outline"
                        }
                        size={16}
                        color={captchaStatus === "verified" ? colors.success : colors.ink}
                      />
                      <Text style={styles.captchaStatusText}>
                        {captchaStatus === "verified"
                          ? "Security check verified"
                          : captchaStatus === "loading"
                            ? "Loading security check..."
                            : captchaStatus === "error"
                              ? "Security check failed"
                              : "Complete security check below"}
                      </Text>
                    </View>
                    <Pressable accessibilityRole="button" onPress={handleResetCaptcha} hitSlop={8}>
                      <Text style={styles.refreshLink}>Refresh</Text>
                    </Pressable>
                  </View>

                  <View style={styles.turnstileBox}>
                    <WebView
                      key={turnstileKey}
                      ref={turnstileRef}
                      source={{ html: turnstileHtml, baseUrl: `${BEU_BASE_URL}/` }}
                      originWhitelist={["*"]}
                      onMessage={handleTurnstileMessage}
                      onError={() => {
                        setCaptchaToken(null);
                        setCaptchaStatus("error");
                      }}
                      onHttpError={() => {
                        setCaptchaToken(null);
                        setCaptchaStatus("error");
                      }}
                      onShouldStartLoadWithRequest={(request) =>
                        request.url === "about:blank" ||
                        normalizeSafeHttpUrl(request.url, undefined, TURNSTILE_ALLOWED_HOSTS) !==
                          null
                      }
                      javaScriptEnabled
                      javaScriptCanOpenWindowsAutomatically={false}
                      setSupportMultipleWindows={false}
                      domStorageEnabled
                      scrollEnabled={false}
                      style={styles.turnstileWebView}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.webNoticeBox}>
                  <Text style={styles.webNoticeText}>
                    BEU requires Cloudflare verification in a browser session. Open the official
                    portal below.
                  </Text>
                  <Pressable onPress={openOfficialPortal} style={styles.secondaryBtn}>
                    <Ionicons name="open-outline" size={16} color={colors.ink} />
                    <Text style={styles.secondaryBtnText}>Open Official BEU Portal</Text>
                  </Pressable>
                </View>
              )}

              {errorMsg ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={16} color={colors.danger} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              {Platform.OS !== "web" ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={isLoading}
                  onPress={() => void handleFetchResult()}
                  style={[styles.primaryCta, isLoading && styles.primaryCtaDisabled]}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color={colors.onPrimary} />
                  ) : (
                    <Ionicons name="search" size={18} color={colors.onPrimary} />
                  )}
                  <Text style={styles.primaryCtaText}>
                    {isLoading ? "Fetching Result..." : "Show Result"}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Saved Registrations */}
            {savedRegs.length > 0 ? (
              <View style={styles.savedSection}>
                <View style={styles.savedHeaderRow}>
                  <Text style={styles.savedHeading}>SAVED REGISTRATIONS</Text>
                  <Text style={styles.savedHint}>Tap to fill</Text>
                </View>

                <View>
                  {savedRegs.map((item, idx) => {
                    const isSelected = item.regNo === regNo.trim();
                    const isFirst = idx === 0;
                    const isLast = idx === savedRegs.length - 1;
                    return (
                      <Pressable
                        key={item.regNo}
                        accessibilityRole="button"
                        onPress={() => {
                          setRegNo(item.regNo);
                          setErrorMsg(null);
                          showToast(`Filled ${item.regNo}`);
                        }}
                        style={[
                          styles.savedItem,
                          isFirst && styles.stackedFirst,
                          isLast && styles.stackedLast,
                          !isFirst && styles.stackedOverlap,
                          isSelected && styles.savedItemSelected,
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.savedRegNo}>{item.regNo}</Text>
                          <Text style={styles.savedMeta} numberOfLines={1}>
                            {item.name} · {item.course}
                          </Text>
                        </View>
                        <Ionicons
                          name={isSelected ? "checkmark-circle" : "arrow-undo-outline"}
                          size={isSelected ? 20 : 18}
                          color={isSelected ? colors.primary : colors.inkMuted}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </>
        ) : (
          /* Scorecard View (Unified Student Dossier Sheet) */
          <>
            <View style={styles.dossierSheet}>
              {/* Midnight Hero Top */}
              <View style={styles.dossierMidnight}>
                <View style={styles.heroTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text selectable style={styles.studentName}>
                      {resultData.name}
                    </Text>
                    <Text selectable style={styles.regNoSub}>
                      Reg. No: {resultData.redg_no}
                    </Text>
                  </View>
                  <View
                    style={[styles.statusBadge, isPass ? styles.statusPass : styles.statusFail]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        isPass ? styles.statusTextPass : styles.statusTextFail,
                      ]}
                    >
                      {remarksText}
                    </Text>
                  </View>
                </View>

                <View style={styles.gpaHighlightRow}>
                  <View style={[styles.gpaBox, styles.gpaBoxLeft]}>
                    <Text style={styles.gpaBoxLabel}>Sem {semesterRoman} SGPA</Text>
                    <Text style={styles.gpaBoxValue}>{currentSemSgpa}</Text>
                  </View>
                  <View style={styles.gpaBox}>
                    <Text style={styles.gpaBoxLabel}>Current CGPA</Text>
                    <Text style={styles.gpaBoxValue}>{resultData.cgpa ?? "-"}</Text>
                  </View>
                </View>
              </View>

              {/* Connected White Student Details */}
              <View style={styles.dossierDetails}>
                <Text style={styles.dossierDetailsTitle}>Student Details</Text>
                <DetailRow label="Semester" value={`${semesterRoman} (${resultData.exam_held})`} />
                <DetailRow label="Father's Name" value={resultData.father_name} />
                <DetailRow label="Mother's Name" value={resultData.mother_name} />
                <DetailRow
                  label="College"
                  value={`${resultData.college_code} - ${resultData.college_name}`}
                />
                <DetailRow
                  label="Course"
                  value={`${resultData.course_code} - ${resultData.course}`}
                  isLast
                />
              </View>
            </View>

            {/* Centered Pill Switcher (Overview / Theory / Practical) */}
            <View style={styles.pillSwitcherWrap}>
              <View style={styles.pillSwitcher}>
                {(
                  [
                    { id: "overview", label: "Overview" },
                    { id: "theory", label: "Theory" },
                    { id: "practical", label: "Practical" },
                  ] as const
                ).map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <Pressable
                      key={tab.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => setActiveTab(tab.id)}
                      style={[styles.pillTab, active && styles.pillTabActive]}
                    >
                      <Text style={[styles.pillTabText, active && styles.pillTabTextActive]}>
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Tab Panels */}
            {activeTab === "overview" ? (
              <View style={styles.panelGap}>
                {/* SGPA Area Graph */}
                <View style={styles.chartCard}>
                  <View style={styles.chartHeaderRow}>
                    <Text style={styles.chartTitle}>Semester SGPA</Text>
                    <View style={styles.deltaPill}>
                      <Text style={styles.deltaPillText}>{sgpaDeltaLabel}</Text>
                    </View>
                  </View>
                  <SgpaAreaChart
                    labels={sgpaLabels}
                    values={resultData.sgpa ?? []}
                    currentSem={selectedExam.semester}
                  />
                </View>

                {/* Bottom PDF Action Row */}
                <View style={styles.pdfActionsRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPdfModalVisible(true)}
                    style={[styles.pdfActionBtn, styles.pdfPreviewBtn]}
                  >
                    <Ionicons name="document-text-outline" size={18} color={colors.onPrimary} />
                    <Text style={styles.pdfPreviewBtnText}>See in PDF</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    disabled={isDownloadingPdf}
                    onPress={() => void handleDownloadPdf()}
                    style={[styles.pdfActionBtn, styles.pdfDownloadBtn]}
                  >
                    {isDownloadingPdf ? (
                      <ActivityIndicator size="small" color={colors.ink} />
                    ) : (
                      <Ionicons name="download-outline" size={18} color={colors.ink} />
                    )}
                    <Text style={styles.pdfDownloadBtnText}>
                      {isDownloadingPdf ? "Saving..." : "Download PDF"}
                    </Text>
                  </Pressable>
                </View>

                <Text style={styles.disclaimerText}>
                  WEB COPY: Results published are provisional and subject to post-publication
                  scrutiny by Bihar Engineering University, Patna.
                </Text>
              </View>
            ) : activeTab === "theory" ? (
              <View>
                {(resultData.theorySubjects ?? []).map((subj, idx, arr) => (
                  <StackedSubjectCard
                    key={`${subj.code}-${idx}`}
                    subject={subj}
                    isFirst={idx === 0}
                    isLast={idx === arr.length - 1}
                  />
                ))}
              </View>
            ) : resultData.practicalSubjects && resultData.practicalSubjects.length > 0 ? (
              <View>
                {resultData.practicalSubjects.map((subj, idx, arr) => (
                  <StackedSubjectCard
                    key={`${subj.code}-${idx}`}
                    subject={subj}
                    isFirst={idx === 0}
                    isLast={idx === arr.length - 1}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.emptyPanelCard}>
                <Ionicons name="flask-outline" size={24} color={colors.inkMuted} />
                <Text style={styles.emptyPanelText}>No practical subjects in this result.</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Toast */}
      {toastMessage ? (
        <View style={[styles.toast, { bottom: Math.max(insets.bottom, 20) + 12 }]}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      ) : null}

      {/* Exam Picker Modal */}
      <Modal
        visible={examPickerVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setExamPickerVisible(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top + 6 }]}>
          <View style={styles.modalTopHeader}>
            <View style={styles.headerLeft}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close Exam Picker"
                onPress={() => setExamPickerVisible(false)}
                style={styles.iconBtn}
              >
                <Ionicons name="arrow-back" size={20} color={colors.ink} />
              </Pressable>
              <Text style={styles.headerTitle}>Select Examination</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh published exams"
              onPress={() => {
                void examsQuery.refetch();
                showToast("Refreshing BEU exams");
              }}
              style={styles.iconBtn}
            >
              <Ionicons name="refresh" size={20} color={colors.ink} />
            </Pressable>
          </View>

          {/* Course Filter Pill Bar */}
          <View style={styles.pickerFilterWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pickerFilterPillBar}
            >
              {courseTabs.map((tab) => {
                const active = courseFilter === tab;
                return (
                  <Pressable
                    key={tab}
                    onPress={() => setCourseFilter(tab)}
                    style={[styles.pickerFilterTab, active && styles.pickerFilterTabActive]}
                  >
                    <Text
                      style={[
                        styles.pickerFilterTabText,
                        active && styles.pickerFilterTabTextActive,
                      ]}
                    >
                      {tab}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: Math.max(insets.bottom, 24) + 12,
              gap: 20,
            }}
          >
            {examsQuery.isPending ? (
              <View style={styles.centeredState}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.stateText}>Loading published BEU exams...</Text>
              </View>
            ) : examsQuery.isError ? (
              <View style={styles.centeredState}>
                <Text style={styles.stateText}>Could not load exam list from BEU.</Text>
                <Pressable onPress={() => void examsQuery.refetch()} style={styles.retryBtn}>
                  <Text style={styles.retryBtnText}>Retry</Text>
                </Pressable>
              </View>
            ) : (
              visibleExamGroups.map((group, groupIdx) => (
                <View key={group.courseid} style={{ gap: 10 }}>
                  <View style={styles.groupHeaderRow}>
                    <Text style={styles.groupHeading}>{group.courseName.toUpperCase()}</Text>
                    <View
                      style={[
                        styles.groupCountPill,
                        {
                          backgroundColor: groupIdx % 2 === 0 ? colors.labelSky : colors.labelPeach,
                        },
                      ]}
                    >
                      <Text style={styles.groupCountText}>
                        {group.exams.length} {group.exams.length === 1 ? "exam" : "exams"}
                      </Text>
                    </View>
                  </View>

                  <View>
                    {group.exams.map((exam, idx, arr) => {
                      const isSelected =
                        exam.examId === selectedExam.examId && exam.semId === selectedExam.semester;
                      const isFirst = idx === 0;
                      const isLast = idx === arr.length - 1;
                      const pubDate = formatShortDate(exam.publishDate);
                      return (
                        <Pressable
                          key={exam.id}
                          onPress={() => {
                            setSelectedExam({
                              examName: exam.examName,
                              semester: exam.semId,
                              batchYear: exam.batchYear,
                              session: exam.session,
                              examHeld: exam.examHeld,
                              examId: exam.examId,
                              publishDate: exam.publishDate,
                            });
                            setExamPickerVisible(false);
                          }}
                          style={[
                            styles.examOption,
                            isFirst && styles.stackedFirst,
                            isLast && styles.stackedLast,
                            !isFirst && styles.stackedOverlap,
                            isSelected && styles.examOptionSelected,
                          ]}
                        >
                          <View style={{ flex: 1 }}>
                            <View style={styles.examBadgesRow}>
                              <View
                                style={[
                                  styles.semBadge,
                                  isSelected && { backgroundColor: colors.labelMint },
                                ]}
                              >
                                <Text style={styles.semBadgeText}>
                                  Sem {toRomanSemester(exam.semId)}
                                </Text>
                              </View>
                              {pubDate ? (
                                <Text style={styles.pubDateText}>Published {pubDate}</Text>
                              ) : null}
                            </View>
                            <Text style={styles.examOptionTitle}>{exam.examName}</Text>
                            <Text style={styles.examOptionMeta}>
                              Session {exam.session} · Held {exam.examHeld}
                            </Text>
                          </View>
                          {isSelected ? (
                            <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* PDF Preview Modal ("See in PDF") */}
      <Modal
        visible={pdfModalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setPdfModalVisible(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top }]}>
          <View style={styles.pdfModalHeader}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPdfModalVisible(false)}
              style={styles.iconBtn}
            >
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
            <Text style={styles.pdfModalTitle} numberOfLines={1}>
              Result PDF Preview
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={isDownloadingPdf}
              onPress={() => void handleDownloadPdf()}
              style={styles.modalDownloadBtn}
            >
              {isDownloadingPdf ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <>
                  <Ionicons name="download-outline" size={16} color={colors.onPrimary} />
                  <Text style={styles.modalDownloadText}>Save PDF</Text>
                </>
              )}
            </Pressable>
          </View>

          <WebView
            originWhitelist={["*"]}
            source={{ html: resultHtml }}
            javaScriptEnabled={false}
            allowFileAccess={false}
            javaScriptCanOpenWindowsAutomatically={false}
            setSupportMultipleWindows={false}
            onShouldStartLoadWithRequest={(request) => request.url === "about:blank"}
            style={{ flex: 1, backgroundColor: "#E9ECEF" }}
            scalesPageToFit
          />

          {toastMessage ? (
            <View style={[styles.toast, { bottom: Math.max(insets.bottom, 20) + 12 }]}>
              <Text style={styles.toastText}>{toastMessage}</Text>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

function DetailRow({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !isLast && styles.detailRowBorder]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text selectable style={styles.detailValue}>
        {value || "-"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  topHeader: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: "Newsreader_500Medium",
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  lookupCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    gap: 16,
  },
  lookupTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  lookupBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandIconBadge: {
    width: 32,
    height: 32,
    borderRadius: radii.md,
    backgroundColor: colors.labelSky,
    alignItems: "center",
    justifyContent: "center",
  },
  brandCaption: {
    fontSize: 14,
    color: colors.inkSoft,
    fontWeight: "500",
  },
  livePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.labelMint,
  },
  livePillText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: "600",
    letterSpacing: 0.7,
    color: colors.inkSoft,
  },
  examSelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.field,
    padding: 12,
  },
  examSelectorTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  examSelectorMeta: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  changePill: {
    backgroundColor: colors.chipFill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  changePillText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.field,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: "600",
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  captchaWrap: {
    gap: 8,
  },
  captchaStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.field,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  captchaStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  captchaStatusText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.inkSoft,
  },
  refreshLink: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  turnstileBox: {
    height: 74,
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    overflow: "hidden",
  },
  turnstileWebView: {
    flex: 1,
    backgroundColor: "transparent",
  },
  webNoticeBox: {
    backgroundColor: colors.field,
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 12,
    gap: 10,
  },
  webNoticeText: {
    fontSize: 12.5,
    color: colors.inkMuted,
    lineHeight: 18,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    padding: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.danger,
  },
  primaryCta: {
    minHeight: 48,
    borderRadius: radii.xl,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  primaryCtaDisabled: {
    opacity: 0.65,
  },
  primaryCtaText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.onPrimary,
  },
  secondaryBtn: {
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.ink,
  },
  savedSection: {
    gap: 10,
  },
  savedHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  savedHeading: {
    fontSize: 11.5,
    fontWeight: "600",
    letterSpacing: 1.1,
    color: colors.inkMuted,
  },
  savedHint: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  savedItem: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  savedItemSelected: {
    zIndex: 10,
    backgroundColor: colors.field,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  savedRegNo: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  savedMeta: {
    marginTop: 2,
    fontSize: 13.5,
    color: colors.inkMuted,
  },
  stackedFirst: {
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
  },
  stackedLast: {
    borderBottomLeftRadius: radii.lg,
    borderBottomRightRadius: radii.lg,
  },
  stackedOverlap: {
    marginTop: -1,
  },
  dossierSheet: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    overflow: "hidden",
  },
  dossierMidnight: {
    backgroundColor: colors.surfaceMidnight,
    padding: 20,
    gap: 16,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  studentName: {
    fontFamily: "Newsreader_500Medium",
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
    color: colors.onPrimary,
  },
  regNoSub: {
    marginTop: 4,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.labelSky,
    fontVariant: ["tabular-nums"],
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  statusPass: {
    backgroundColor: colors.labelMint,
  },
  statusFail: {
    backgroundColor: colors.dangerSoft,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  statusTextPass: {
    color: colors.ink,
  },
  statusTextFail: {
    color: colors.danger,
  },
  gpaHighlightRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: radii.field,
    paddingVertical: 12,
  },
  gpaBox: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 10,
  },
  gpaBoxLeft: {
    borderRightWidth: 1,
    borderRightColor: "rgba(255,255,255,0.16)",
  },
  gpaBoxLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.labelSky,
  },
  gpaBoxValue: {
    marginTop: 4,
    fontFamily: "Newsreader_500Medium",
    fontSize: 24,
    lineHeight: 28,
    color: colors.onPrimary,
    fontVariant: ["tabular-nums"],
  },
  dossierDetails: {
    padding: 16,
    gap: 4,
  },
  dossierDetailsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 8,
  },
  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  detailLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.ink,
  },
  pillSwitcherWrap: {
    alignItems: "center",
  },
  pillSwitcher: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.full,
    padding: 4,
    gap: 4,
  },
  pillTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radii.full,
  },
  pillTabActive: {
    backgroundColor: colors.primary,
  },
  pillTabText: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: colors.inkMuted,
  },
  pillTabTextActive: {
    color: colors.onPrimary,
  },
  panelGap: {
    gap: 16,
  },
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    gap: 10,
  },
  chartHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  chartTitle: {
    fontSize: 16.5,
    fontWeight: "600",
    color: colors.ink,
  },
  deltaPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.labelMint,
  },
  deltaPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  chartLabelsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 4,
  },
  chartAxisLabel: {
    fontSize: 11.5,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  chartAxisLabelActive: {
    color: colors.ink,
  },
  emptyChartBox: {
    paddingVertical: 28,
    alignItems: "center",
  },
  emptyChartText: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  pdfActionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  pdfActionBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  pdfPreviewBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.xl,
  },
  pdfPreviewBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onPrimary,
  },
  pdfDownloadBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.xl,
  },
  pdfDownloadBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.surfaceBlack,
  },
  disclaimerText: {
    fontSize: 12.5,
    color: colors.inkMuted,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  stackedCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    gap: 10,
  },
  subjectTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  subjectCodePill: {
    backgroundColor: colors.labelSky,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.xs,
  },
  subjectCodeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  gradePill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  gradePillPass: {
    backgroundColor: colors.labelMint,
  },
  gradePillFail: {
    backgroundColor: colors.dangerSoft,
  },
  gradeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  gradeTextPass: {
    color: colors.ink,
  },
  gradeTextFail: {
    color: colors.danger,
  },
  subjectName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  subjectMetrics: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  metricItem: {
    alignItems: "center",
    flex: 1,
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  metricValue: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  emptyPanelCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    paddingVertical: 32,
    alignItems: "center",
    gap: 8,
  },
  emptyPanelText: {
    fontSize: 13.5,
    color: colors.inkMuted,
  },
  toast: {
    position: "absolute",
    alignSelf: "center",
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radii.full,
  },
  toastText: {
    color: colors.onPrimary,
    fontSize: 13.5,
    fontWeight: "600",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  modalTopHeader: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pickerFilterWrap: {
    alignItems: "center",
    paddingVertical: 8,
  },
  pickerFilterPillBar: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.full,
    padding: 4,
    gap: 4,
  },
  pickerFilterTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.full,
  },
  pickerFilterTabActive: {
    backgroundColor: colors.primary,
  },
  pickerFilterTabText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  pickerFilterTabTextActive: {
    color: colors.onPrimary,
  },
  groupHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  groupHeading: {
    fontSize: 11.5,
    fontWeight: "600",
    letterSpacing: 1.1,
    color: colors.inkMuted,
  },
  groupCountPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  groupCountText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  examOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
  },
  examOptionSelected: {
    zIndex: 10,
    backgroundColor: colors.field,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  examBadgesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  semBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.xs,
    backgroundColor: colors.chipFill,
  },
  semBadgeText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: colors.ink,
  },
  pubDateText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: colors.inkMuted,
    fontVariant: ["tabular-nums"],
  },
  examOptionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  examOptionMeta: {
    marginTop: 2,
    fontSize: 13.5,
    color: colors.inkMuted,
    fontVariant: ["tabular-nums"],
  },
  centeredState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    gap: 10,
  },
  stateText: {
    fontSize: 13.5,
    color: colors.inkMuted,
  },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: radii.full,
  },
  retryBtnText: {
    color: colors.onPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  pdfModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    gap: 10,
  },
  pdfModalTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: colors.ink,
  },
  modalDownloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.full,
  },
  modalDownloadText: {
    color: colors.onPrimary,
    fontSize: 12.5,
    fontWeight: "600",
  },
});
