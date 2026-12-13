import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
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

import { colors, radii } from "@/constants/theme";
import type { BeuSubjectResult } from "@/lib/beu-result";
import { getStackedCardStyle } from "@/utils/stacked-card";

export function StackedSubjectCard({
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
    <View style={[styles.stackedCard, getStackedCardStyle(isFirst, isLast, radii.lg)]}>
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

export function SgpaAreaChart({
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

export function DetailRow({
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
  emptyChartBox: {
    paddingVertical: 28,
    alignItems: "center",
  },
  emptyChartText: {
    fontSize: 13,
    color: colors.inkMuted,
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
});
