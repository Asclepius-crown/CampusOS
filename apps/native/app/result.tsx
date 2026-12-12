import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
  type SelectedBeuExam,
  toRomanSemester,
  writeSavedRegNo,
} from "@/lib/beu-result";
import { buildResultHtml, saveResultPdfToDevice } from "@/utils/result-pdf";

function SubjectCard({ subject }: { subject: BeuSubjectResult }) {
  const grade = String(subject.grade ?? "").trim().toUpperCase();
  const isFail = grade === "F" || grade === "AB" || grade === "NA";

  return (
    <View style={styles.subjectRow}>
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
          <Text style={styles.metricValueBold}>{subject.total ?? "-"}</Text>
        </View>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Credit</Text>
          <Text style={styles.metricValue}>{subject.credit ?? "-"}</Text>
        </View>
      </View>
    </View>
  );
}

export default function ResultScreen() {
  const insets = useSafeAreaInsets();
  const turnstileRef = useRef<WebView<{}>>(null);

  const [selectedExam, setSelectedExam] = useState<SelectedBeuExam>(DEFAULT_BEU_EXAM);
  const [regNo, setRegNo] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] = useState<"loading" | "ready" | "verified" | "error">(
    "loading",
  );
  const [turnstileKey, setTurnstileKey] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultData, setResultData] = useState<BeuStudentResult | null>(null);
  const [searchExpanded, setSearchExpanded] = useState(true);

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
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2400);
  }, []);

  const turnstileHtml = useMemo(() => buildTurnstileHtml(), []);

  const handleResetCaptcha = useCallback(() => {
    setCaptchaToken(null);
    setCaptchaStatus("loading");
    setTurnstileKey((k) => k + 1);
  }, []);

  const handleTurnstileMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        token?: string;
      };
      if (msg.type === "ready") {
        setCaptchaStatus("ready");
      } else if (msg.type === "token" && msg.token) {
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
    } catch {
      // Ignore malformed bridge messages
    }
  }, []);

  const handleFetchResult = useCallback(async () => {
    Keyboard.dismiss();
    const trimmedReg = regNo.trim();
    if (!trimmedReg) {
      setErrorMsg("Please enter your Registration Number.");
      return;
    }
    if (!captchaToken) {
      setErrorMsg("Please complete the verification check above first.");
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
      setSearchExpanded(false);
      void writeSavedRegNo(trimmedReg);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not fetch result. Please try again.";
      setErrorMsg(message);
      // Reset Turnstile token since BEU tokens are single-use per verification
      setCaptchaToken(null);
      setCaptchaStatus("ready");
      turnstileRef.current?.injectJavaScript("window.resetTurnstile && window.resetTurnstile();true;");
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
      const outcome = await saveResultPdfToDevice(
        resultData,
        selectedExam.examName,
        semesterRoman,
      );
      if (outcome === "saved") {
        showToast("Result PDF saved");
      } else if (outcome === "shared") {
        showToast("Result PDF ready to save");
      }
    } catch {
      showToast("Unable to save PDF");
    } finally {
      setIsDownloadingPdf(false);
    }
  }, [isDownloadingPdf, resultData, selectedExam.examName, semesterRoman, showToast]);

  const courseTabs = useMemo(() => {
    const names = (examsQuery.data ?? []).map((c) => c.courseName);
    return ["All", ...names];
  }, [examsQuery.data]);

  const visibleExamGroups = useMemo(() => {
    const groups = examsQuery.data ?? [];
    if (courseFilter === "All") return groups;
    return groups.filter((g) => g.courseName === courseFilter);
  }, [courseFilter, examsQuery.data]);

  const sgpaLabels = useMemo(
    () => getSgpaLabels(selectedExam.examName),
    [selectedExam.examName],
  );

  const currentSemSgpa = useMemo(() => {
    if (!resultData?.sgpa) return "-";
    const idx = Math.max(0, selectedExam.semester - 1);
    return resultData.sgpa[idx] ?? "-";
  }, [resultData?.sgpa, selectedExam.semester]);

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

  return (
    <View style={styles.screen}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: Math.max(insets.left, insets.right, 16),
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom, 28) + 12,
          gap: 14,
          width: "100%",
          maxWidth: 560,
          alignSelf: "center",
        }}
      >
        {/* Search / Lookup Card */}
        <View style={styles.card}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (resultData) setSearchExpanded((v) => !v);
            }}
            style={styles.cardHeaderRow}
          >
            <View style={styles.headerBadge}>
              <Ionicons name="ribbon-outline" size={20} color={colors.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>BEU Examination Result</Text>
              <Text style={styles.cardSubtitle} numberOfLines={1}>
                {selectedExam.examName}
              </Text>
            </View>
            {resultData ? (
              <Ionicons
                name={searchExpanded ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.inkMuted}
              />
            ) : null}
          </Pressable>

          {searchExpanded ? (
            <View style={styles.formBody}>
              {/* Exam Selector */}
              <Text style={styles.fieldLabel}>Examination</Text>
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
                    Sem {semesterRoman} • {selectedExam.examHeld} • Session {selectedExam.session}
                  </Text>
                </View>
                <View style={styles.changePill}>
                  <Text style={styles.changePillText}>Change</Text>
                </View>
              </Pressable>

              {/* Registration Number Input */}
              <Text style={styles.fieldLabel}>Registration Number</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="id-card-outline" size={18} color={colors.inkMuted} />
                <TextInput
                  value={regNo}
                  onChangeText={setRegNo}
                  placeholder="Enter Registration No. (e.g. 23105110001)"
                  placeholderTextColor={colors.inkMuted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  keyboardType="default"
                  returnKeyType="done"
                  onSubmitEditing={() => void handleFetchResult()}
                  style={styles.textInput}
                />
                {regNo.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear registration number"
                    onPress={() => setRegNo("")}
                    hitSlop={8}
                  >
                    <Ionicons name="close-circle" size={18} color={colors.inkMuted} />
                  </Pressable>
                ) : null}
              </View>

              {/* Turnstile Verification */}
              {Platform.OS !== "web" ? (
                <View style={styles.captchaSection}>
                  <View style={styles.captchaHeaderRow}>
                    <Text style={styles.fieldLabel}>Verification</Text>
                    <View style={styles.captchaActions}>
                      {captchaStatus === "verified" ? (
                        <View style={styles.verifiedBadge}>
                          <Ionicons name="checkmark-circle" size={14} color={colors.success} />
                          <Text style={styles.verifiedText}>Verified</Text>
                        </View>
                      ) : null}
                      <Pressable
                        accessibilityRole="button"
                        onPress={handleResetCaptcha}
                        hitSlop={6}
                      >
                        <Text style={styles.reloadCaptchaText}>Reload</Text>
                      </Pressable>
                    </View>
                  </View>
                  <View style={styles.turnstileBox}>
                    <WebView
                      key={turnstileKey}
                      ref={turnstileRef}
                      source={{ html: turnstileHtml, baseUrl: `${BEU_BASE_URL}/` }}
                      originWhitelist={["*"]}
                      onMessage={handleTurnstileMessage}
                      javaScriptEnabled
                      domStorageEnabled
                      scrollEnabled={false}
                      style={styles.turnstileWebView}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.webNoticeBox}>
                  <Text style={styles.webNoticeText}>
                    BEU requires Cloudflare verification in a browser session. Use the button below
                    to open the official result page.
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
                  style={[styles.primaryBtn, isLoading && styles.primaryBtnDisabled]}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color={colors.onPrimary} />
                  ) : (
                    <Ionicons name="search-outline" size={18} color={colors.onPrimary} />
                  )}
                  <Text style={styles.primaryBtnText}>
                    {isLoading ? "Fetching Result..." : "Show Result"}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        {/* Result Display */}
        {resultData ? (
          <>
            {/* Action Buttons: See in PDF & Download PDF */}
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

            {/* Student Summary Hero */}
            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1 }}>
                  <Text selectable style={styles.studentName}>
                    {resultData.name}
                  </Text>
                  <Text selectable style={styles.regNoSub}>
                    Reg. No: {resultData.redg_no}
                  </Text>
                </View>
                <View style={[styles.statusBadge, isPass ? styles.statusPass : styles.statusFail]}>
                  <Text style={[styles.statusText, isPass ? styles.statusTextPass : styles.statusTextFail]}>
                    {remarksText}
                  </Text>
                </View>
              </View>

              <View style={styles.gpaHighlightRow}>
                <View style={styles.gpaBox}>
                  <Text style={styles.gpaBoxLabel}>Sem {semesterRoman} SGPA</Text>
                  <Text style={styles.gpaBoxValue}>{currentSemSgpa}</Text>
                </View>
                <View style={styles.gpaDivider} />
                <View style={styles.gpaBox}>
                  <Text style={styles.gpaBoxLabel}>Current CGPA</Text>
                  <Text style={styles.gpaBoxValue}>{resultData.cgpa ?? "-"}</Text>
                </View>
              </View>
            </View>

            {/* Student Details */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Student Details</Text>
              <View style={styles.detailGrid}>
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
                />
              </View>
            </View>

            {/* Theory Subjects */}
            <View style={styles.card}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Theory Subjects</Text>
                <Text style={styles.countBadge}>{resultData.theorySubjects?.length ?? 0}</Text>
              </View>
              <View style={{ gap: 10 }}>
                {(resultData.theorySubjects ?? []).map((subj, idx) => (
                  <SubjectCard key={`${subj.code}-${idx}`} subject={subj} />
                ))}
              </View>
            </View>

            {/* Practical Subjects */}
            {resultData.practicalSubjects && resultData.practicalSubjects.length > 0 ? (
              <View style={styles.card}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Practical Subjects</Text>
                  <Text style={styles.countBadge}>{resultData.practicalSubjects.length}</Text>
                </View>
                <View style={{ gap: 10 }}>
                  {resultData.practicalSubjects.map((subj, idx) => (
                    <SubjectCard key={`${subj.code}-${idx}`} subject={subj} />
                  ))}
                </View>
              </View>
            ) : null}

            {/* SGPA Progression */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Semester SGPA</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.sgpaStrip}
              >
                {sgpaLabels.map((lbl, idx) => {
                  const val = resultData.sgpa?.[idx];
                  const isCurrent = idx + 1 === selectedExam.semester;
                  return (
                    <View
                      key={lbl}
                      style={[styles.sgpaChip, isCurrent && styles.sgpaChipCurrent]}
                    >
                      <Text style={[styles.sgpaChipLabel, isCurrent && styles.sgpaChipLabelCurrent]}>
                        Sem {lbl}
                      </Text>
                      <Text style={[styles.sgpaChipVal, isCurrent && styles.sgpaChipValCurrent]}>
                        {val ?? "-"}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            {/* Disclaimer */}
            <Text style={styles.disclaimerText}>
              WEB COPY: The results published are provisional and subject to change after post
              publication scrutiny by Bihar Engineering University, Patna.
            </Text>
          </>
        ) : null}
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
        <View style={[styles.modalContainer, { paddingTop: insets.top + 8 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Examination</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setExamPickerVisible(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterRow}
          >
            {courseTabs.map((tab) => {
              const active = courseFilter === tab;
              return (
                <Pressable
                  key={tab}
                  onPress={() => setCourseFilter(tab)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {tab}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: Math.max(insets.bottom, 24),
              gap: 14,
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
              visibleExamGroups.map((group) => (
                <View key={group.courseid} style={{ gap: 8 }}>
                  <Text style={styles.groupHeading}>{group.courseName}</Text>
                  {group.exams.map((exam) => {
                    const isSelected =
                      exam.examId === selectedExam.examId && exam.semId === selectedExam.semester;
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
                        style={[styles.examOption, isSelected && styles.examOptionSelected]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.examOptionTitle}>{exam.examName}</Text>
                          <Text style={styles.examOptionMeta}>
                            Session {exam.session} • Held {exam.examHeld}
                          </Text>
                        </View>
                        {isSelected ? (
                          <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                        ) : null}
                      </Pressable>
                    );
                  })}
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
          <View style={styles.modalHeader}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPdfModalVisible(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
            <Text style={styles.modalTitle} numberOfLines={1}>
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
            style={{ flex: 1, backgroundColor: "#E9ECEF" }}
            scalesPageToFit
          />
        </View>
      </Modal>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerBadge: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.labelSky,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.ink,
  },
  cardSubtitle: {
    marginTop: 2,
    fontSize: 12.5,
    color: colors.inkMuted,
  },
  formBody: {
    gap: 10,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.inkSoft,
    marginTop: 4,
  },
  examSelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.md,
    padding: 12,
  },
  examSelectorTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.ink,
  },
  examSelectorMeta: {
    marginTop: 2,
    fontSize: 12,
    color: colors.inkMuted,
  },
  changePill: {
    backgroundColor: colors.chipFill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.full,
  },
  changePillText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    height: 48,
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: "600",
    color: colors.ink,
  },
  captchaSection: {
    gap: 6,
  },
  captchaHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  captchaActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  verifiedText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.success,
  },
  reloadCaptchaText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.inkMuted,
  },
  turnstileBox: {
    height: 76,
    borderRadius: radii.md,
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
    borderRadius: radii.md,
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
  primaryBtn: {
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  primaryBtnDisabled: {
    opacity: 0.65,
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontWeight: "700",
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
    fontWeight: "700",
    color: colors.ink,
  },
  pdfActionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  pdfActionBtn: {
    flex: 1,
    height: 46,
    borderRadius: radii.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  pdfPreviewBtn: {
    backgroundColor: colors.primary,
  },
  pdfPreviewBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onPrimary,
  },
  pdfDownloadBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  pdfDownloadBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
  },
  heroCard: {
    backgroundColor: colors.surfaceMidnight,
    borderRadius: radii.lg,
    padding: 16,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  studentName: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.white,
  },
  regNoSub: {
    marginTop: 3,
    fontSize: 13,
    color: "rgba(255,255,255,0.75)",
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  statusPass: {
    backgroundColor: colors.successSoft,
  },
  statusFail: {
    backgroundColor: colors.dangerSoft,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: "800",
  },
  statusTextPass: {
    color: colors.success,
  },
  statusTextFail: {
    color: colors.danger,
  },
  gpaHighlightRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: radii.md,
    paddingVertical: 12,
  },
  gpaBox: {
    flex: 1,
    alignItems: "center",
  },
  gpaDivider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  gpaBoxLabel: {
    fontSize: 11.5,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "600",
  },
  gpaBoxValue: {
    marginTop: 3,
    fontSize: 20,
    fontWeight: "800",
    color: colors.white,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.ink,
  },
  countBadge: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
    backgroundColor: colors.chipFill,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.full,
    overflow: "hidden",
  },
  detailGrid: {
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  detailLabel: {
    fontSize: 12.5,
    color: colors.inkMuted,
    fontWeight: "600",
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 12.5,
    color: colors.ink,
    fontWeight: "700",
  },
  subjectRow: {
    backgroundColor: colors.field,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 12,
    gap: 8,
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
    fontSize: 11.5,
    fontWeight: "800",
    color: colors.ink,
  },
  gradePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  gradePillPass: {
    backgroundColor: colors.successSoft,
  },
  gradePillFail: {
    backgroundColor: colors.dangerSoft,
  },
  gradeText: {
    fontSize: 11.5,
    fontWeight: "800",
  },
  gradeTextPass: {
    color: colors.success,
  },
  gradeTextFail: {
    color: colors.danger,
  },
  subjectName: {
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.ink,
  },
  subjectMetrics: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  metricItem: {
    alignItems: "center",
    flex: 1,
  },
  metricLabel: {
    fontSize: 10.5,
    color: colors.inkMuted,
    fontWeight: "600",
  },
  metricValue: {
    marginTop: 2,
    fontSize: 13,
    color: colors.ink,
    fontWeight: "600",
  },
  metricValueBold: {
    marginTop: 2,
    fontSize: 13,
    color: colors.ink,
    fontWeight: "800",
  },
  sgpaStrip: {
    gap: 8,
    paddingVertical: 2,
  },
  sgpaChip: {
    minWidth: 66,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: "center",
  },
  sgpaChipCurrent: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  sgpaChipLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.inkMuted,
  },
  sgpaChipLabelCurrent: {
    color: "rgba(255,255,255,0.75)",
  },
  sgpaChipVal: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: "800",
    color: colors.ink,
  },
  sgpaChipValCurrent: {
    color: colors.white,
  },
  disclaimerText: {
    fontSize: 11.5,
    color: colors.inkMuted,
    textAlign: "center",
    lineHeight: 16,
    paddingHorizontal: 8,
  },
  toast: {
    position: "absolute",
    alignSelf: "center",
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.full,
  },
  toastText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "700",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  modalHeader: {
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
  modalTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: colors.ink,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.chipFill,
    alignItems: "center",
    justifyContent: "center",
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
    fontWeight: "700",
  },
  filterScroll: {
    maxHeight: 52,
    flexGrow: 0,
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.ink,
  },
  filterChipTextActive: {
    color: colors.onPrimary,
  },
  groupHeading: {
    fontSize: 13.5,
    fontWeight: "800",
    color: colors.inkMuted,
    marginTop: 4,
  },
  examOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 12,
  },
  examOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.field,
  },
  examOptionTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.ink,
  },
  examOptionMeta: {
    marginTop: 2,
    fontSize: 12,
    color: colors.inkMuted,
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
    fontWeight: "700",
  },
});
