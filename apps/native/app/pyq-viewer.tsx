import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import { colors } from "@/constants/theme";
import { getPyqPaperById } from "@/lib/beu-pyq";
import { sanitizeStaticHtml } from "@/utils/safe-url";

type ViewMode = "structured" | "html";

const OPTION_LABELS = ["a", "b", "c", "d", "e", "f"];

function buildStyledHtmlDocument(rawHtml: string): string {
  const safeHtml = sanitizeStaticHtml(rawHtml);
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'none'; style-src 'unsafe-inline'; img-src data:;"
/>
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root { --accent: #14532d; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    margin: 0;
    padding: 16px;
    color: #1c1917;
    background: #fafaf9;
    font-size: 14px;
    line-height: 1.55;
  }
  .paper-header {
    background: #ffffff;
    border: 1px solid #e7e5e4;
    border-radius: 12px;
    padding: 14px;
    margin-bottom: 14px;
    text-align: center;
  }
  .paper-university { font-weight: 800; font-size: 15px; }
  .paper-exam-title { font-size: 13px; color: #57534e; margin-top: 4px; }
  .paper-details {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin-top: 10px;
    font-size: 12px;
    font-weight: 600;
    color: #44403c;
  }
  .paper-instructions {
    background: #f5f5f4;
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 14px;
  }
  .paper-instructions h4 { margin: 0 0 6px; font-size: 13px; }
  .paper-instructions ol { margin: 0; padding-left: 18px; }
  .question-block {
    background: #ffffff;
    border: 1px solid #e7e5e4;
    border-radius: 12px;
    padding: 14px;
    margin-bottom: 12px;
  }
  .question-title {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-weight: 700;
    margin-bottom: 8px;
  }
  .marks { color: #14532d; white-space: nowrap; }
  .question-body { margin: 0; padding-left: 18px; }
  .sub-question { margin-bottom: 8px; }
  .options-list { list-style-type: lower-alpha; padding-left: 20px; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 12px; }
  th, td { border: 1px solid #d6d3d1; padding: 6px 8px; text-align: left; }
  pre { background: #f5f5f4; padding: 10px; border-radius: 8px; overflow-x: auto; }
  img { max-width: 100%; height: auto; }
</style>
</head>
<body>${safeHtml}</body>
</html>`;
}

export default function PyqViewerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { paperId } = useLocalSearchParams<{ paperId?: string }>();
  const resolved = useMemo(() => (paperId ? getPyqPaperById(paperId) : null), [paperId]);
  const [viewMode, setViewMode] = useState<ViewMode>("structured");

  if (!resolved) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.canvas,
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: "700", color: colors.ink }}>
          Question paper not found
        </Text>
      </View>
    );
  }

  const { subject, paper } = resolved;
  const { header, instructions, questions, hasRichHtml } = paper.structured;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      {/* Top mode switcher */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: Math.max(insets.left, insets.right, 16),
          paddingTop: insets.top + 10,
          paddingBottom: 10,
          borderBottomWidth: 1,
          borderBottomColor: colors.hairline,
          backgroundColor: colors.white,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            marginRight: 8,
            backgroundColor: colors.surface,
          }}
        >
          <Ionicons name="arrow-back" size={18} color={colors.ink} />
        </Pressable>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: "800", color: colors.ink }}>
            {subject.name}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 11.5, color: colors.inkMuted }}>
            {paper.examTitle}
          </Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            borderRadius: 999,
            backgroundColor: colors.surface,
            padding: 3,
          }}
        >
          {(["structured", "html"] as const).map((mode) => {
            const active = viewMode === mode;
            return (
              <Pressable
                key={mode}
                accessibilityRole="button"
                onPress={() => setViewMode(mode)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: active ? colors.primary : "transparent",
                }}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: "700",
                    color: active ? colors.white : colors.ink,
                  }}
                >
                  {mode === "structured" ? "Structured" : "HTML"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {viewMode === "html" ? (
        Platform.OS === "web" ? (
          <View style={{ flex: 1, backgroundColor: colors.canvas }}>
            <iframe
              title={paper.examTitle}
              srcDoc={buildStyledHtmlDocument(paper.html)}
              sandbox=""
              style={{ flex: 1, width: "100%", height: "100%", border: "none" }}
            />
          </View>
        ) : (
          <WebView
            originWhitelist={["*"]}
            source={{ html: buildStyledHtmlDocument(paper.html) }}
            javaScriptEnabled={false}
            allowFileAccess={false}
            javaScriptCanOpenWindowsAutomatically={false}
            setSupportMultipleWindows={false}
            onShouldStartLoadWithRequest={(request) => request.url === "about:blank"}
            style={{ flex: 1, backgroundColor: colors.canvas }}
          />
        )
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: Math.max(insets.left, insets.right, 16),
            paddingTop: 14,
            paddingBottom: Math.max(insets.bottom, 24) + 12,
            gap: 12,
            width: "100%",
            maxWidth: 640,
            alignSelf: "center",
          }}
        >
          {/* Paper Header Card */}
          <View
            style={{
              padding: 16,
              borderRadius: 16,
              backgroundColor: colors.white,
              borderWidth: 1,
              borderColor: colors.hairline,
              gap: 6,
            }}
          >
            {header.university && (
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.inkMuted }}>
                {header.university}
              </Text>
            )}
            <Text selectable style={{ fontSize: 17, fontWeight: "800", color: colors.ink }}>
              {header.subjectTitle || subject.name}
            </Text>
            <Text selectable style={{ fontSize: 13, color: colors.inkMuted }}>
              {header.examTitle || paper.examTitle}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
              {paper.paperCode && (
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: colors.surface,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: "700", color: colors.ink }}>
                    Code: {paper.paperCode}
                  </Text>
                </View>
              )}
              {paper.time && (
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: colors.surface,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: "700", color: colors.ink }}>
                    Time: {paper.time}
                  </Text>
                </View>
              )}
              {paper.fullMarks && (
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: colors.labelMint,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: "700", color: colors.ink }}>
                    Full Marks: {paper.fullMarks}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {hasRichHtml && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setViewMode("html")}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                padding: 12,
                borderRadius: 12,
                backgroundColor: colors.labelSky,
              }}
            >
              <Ionicons name="information-circle-outline" size={18} color={colors.ink} />
              <Text style={{ flex: 1, fontSize: 12, fontWeight: "600", color: colors.ink }}>
                This paper contains tables or diagrams. Tap to switch to HTML view.
              </Text>
            </Pressable>
          )}

          {/* Instructions */}
          {instructions.length > 0 && (
            <View
              style={{
                padding: 14,
                borderRadius: 14,
                backgroundColor: colors.surface,
                gap: 6,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "800", color: colors.ink }}>
                Instructions
              </Text>
              {instructions.map((instr, idx) => (
                <Text
                  key={idx}
                  selectable
                  style={{ fontSize: 12.5, lineHeight: 18, color: colors.inkMuted }}
                >
                  {idx + 1}. {instr}
                </Text>
              ))}
            </View>
          )}

          {/* Questions */}
          {questions.map((block, bIdx) => (
            <View
              key={bIdx}
              style={{
                padding: 15,
                borderRadius: 16,
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.hairline,
                gap: 10,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 10,
                }}
              >
                <Text
                  selectable
                  style={{ flex: 1, fontSize: 14, fontWeight: "800", color: colors.ink }}
                >
                  {block.title}
                </Text>
                {block.marks && (
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: "800",
                      color: colors.primary,
                    }}
                  >
                    {block.marks}
                  </Text>
                )}
              </View>

              {block.items.map((item, iIdx) => (
                <View
                  key={iIdx}
                  style={{
                    paddingTop: iIdx === 0 ? 0 : 8,
                    borderTopWidth: iIdx === 0 ? 0 : 1,
                    borderTopColor: colors.hairline,
                    gap: 6,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 8,
                    }}
                  >
                    <Text
                      selectable
                      style={{
                        flex: 1,
                        fontSize: 13.5,
                        lineHeight: 20,
                        color: colors.ink,
                      }}
                    >
                      ({OPTION_LABELS[iIdx] ?? iIdx + 1}) {item.text}
                    </Text>
                    {item.marks && (
                      <Text style={{ fontSize: 12, fontWeight: "700", color: colors.inkMuted }}>
                        {item.marks}
                      </Text>
                    )}
                  </View>

                  {item.options && item.options.length > 0 && (
                    <View style={{ paddingLeft: 14, gap: 4 }}>
                      {item.options.map((opt, oIdx) => (
                        <Text
                          key={oIdx}
                          selectable
                          style={{
                            fontSize: 13,
                            lineHeight: 18,
                            color: colors.inkMuted,
                          }}
                        >
                          {OPTION_LABELS[oIdx] ?? oIdx + 1}. {opt}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
