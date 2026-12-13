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
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import {
  DetailRow,
  SgpaAreaChart,
  StackedSubjectCard,
} from "@/components/result/scorecard-widgets";
import { ToastBanner } from "@/components/ui/toast-banner";
import { colors, radii } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import {
  BEU_BASE_URL,
  type BeuStudentResult,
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
import { getStackedCardStyle } from "@/utils/stacked-card";
import { useToastMessage } from "@/utils/use-toast-message";

const TURNSTILE_ALLOWED_HOSTS = ["beu-bih.ac.in", "challenges.cloudflare.com"] as const;

type ScorecardTab = "overview" | "theory" | "practical";

function formatShortDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function ResultScreen() {
  const insets = useSafeAreaInsets();
  const { data: session } = authClient.useSession();
  const ownerKey = session?.user?.id ?? "guest";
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
  const { toastMessage, showToast } = useToastMessage(2200);

  const examsQuery = useQuery({
    queryKey: ["beu", "result-exams"],
    queryFn: fetchBeuResultExams,
    staleTime: 1000 * 60 * 30,
  });

  useEffect(() => {
    let active = true;
    setRegNo("");
    setSavedRegs([]);
    void readSavedRegNo(ownerKey).then((saved) => {
      if (active && saved) setRegNo(saved);
    });
    void readSavedRegistrations(ownerKey).then((list) => {
      if (active) setSavedRegs(list);
    });
    return () => {
      active = false;
    };
  }, [ownerKey]);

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
      void writeSavedRegNo(trimmedReg, ownerKey);
      const updated = await upsertSavedRegistration(
        {
          regNo: trimmedReg,
          name: data.name || "Student",
          course: data.course || "B.Tech",
        },
        ownerKey,
      );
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
  }, [captchaToken, ownerKey, regNo, selectedExam]);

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
                          getStackedCardStyle(isFirst, isLast, radii.lg),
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
      <ToastBanner message={toastMessage} bottomOffset={Math.max(insets.bottom, 20) + 12} />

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
                            getStackedCardStyle(isFirst, isLast, radii.lg),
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

          <ToastBanner message={toastMessage} bottomOffset={Math.max(insets.bottom, 20) + 12} />
        </View>
      </Modal>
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
