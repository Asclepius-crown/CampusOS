import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { colors, radii } from "@/constants/theme";
import type { ClassSession } from "@/data/dashboard-data";
import { formatClassTime, type ClassStatus } from "@/utils/timetable";

const statusStyles: Record<ClassStatus, { label: string; color: string; backgroundColor: string }> =
  {
    upcoming: {
      label: "Upcoming",
      color: colors.ink,
      backgroundColor: colors.labelMint,
    },
    ongoing: {
      label: "Ongoing",
      color: colors.onPrimary,
      backgroundColor: colors.primary,
    },
    completed: {
      label: "Completed",
      color: colors.inkMuted,
      backgroundColor: colors.chipFill,
    },
  };

type Props = {
  classItem: ClassSession;
  status?: ClassStatus;
  isFirst?: boolean;
  isLast?: boolean;
  onSelect: (classItem: ClassSession) => void;
};

export function ClassCard({ classItem, status, isFirst = true, isLast = true, onSelect }: Props) {
  const { time, period } = formatClassTime(classItem.start);
  const statusStyle = status ? statusStyles[status] : null;
  const isCompleted = status === "completed";
  const topRadius = isFirst ? radii.lg : 0;
  const bottomRadius = isLast ? radii.lg : 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${classItem.name}, ${time} ${period}${statusStyle ? `, ${statusStyle.label}` : ""}. ${classItem.faculty}, ${classItem.location}`}
      onPress={() => onSelect(classItem)}
      className="flex-row items-center bg-white p-3.5"
      style={({ pressed }) => [
        {
          gap: 12,
          borderTopLeftRadius: topRadius,
          borderTopRightRadius: topRadius,
          borderBottomLeftRadius: bottomRadius,
          borderBottomRightRadius: bottomRadius,
          borderCurve: "continuous",
        },
        !isFirst && {
          borderTopWidth: 1,
          borderTopColor: colors.hairline,
        },
        isCompleted && { opacity: 0.72 },
        status === "ongoing" && { borderWidth: 1, borderColor: colors.primary },
        pressed && { backgroundColor: colors.canvasSoft },
      ]}
    >
      <View
        className="w-[62px] items-center rounded-[14px] py-3"
        style={{ backgroundColor: status === "ongoing" ? colors.labelPeach : colors.canvas }}
      >
        <Text className="text-[17px] font-bold text-[#171717]">{time}</Text>
        <Text
          className="mt-0.5 text-[10px] font-semibold text-[#858585]"
          style={{ letterSpacing: 0.8 }}
        >
          {period}
        </Text>
      </View>

      <View className="min-w-0 flex-1">
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <Text className="text-[10px] font-semibold text-[#858585]" style={{ letterSpacing: 1 }}>
            {classItem.code}
          </Text>
          {statusStyle ? (
            <View
              className="rounded-full px-2 py-0.5"
              style={{ backgroundColor: statusStyle.backgroundColor }}
            >
              <Text className="text-[10px] font-semibold" style={{ color: statusStyle.color }}>
                {statusStyle.label}
              </Text>
            </View>
          ) : null}
        </View>

        <Text className="mt-1 text-[15px] font-semibold text-[#171717]" numberOfLines={1}>
          {classItem.name}
        </Text>

        <View className="mt-1.5 flex-row items-center" style={{ gap: 6 }}>
          <Ionicons name="person-outline" size={12} color={colors.muted} />
          <Text className="flex-1 text-[11px] text-[#858585]" numberOfLines={1}>
            {classItem.faculty}
          </Text>
        </View>

        <View className="mt-0.5 flex-row items-center" style={{ gap: 6 }}>
          <Ionicons name="location-outline" size={12} color={colors.muted} />
          <Text className="flex-1 text-[11px] text-[#858585]" numberOfLines={1}>
            {classItem.location}
          </Text>
        </View>
      </View>

      <View className="h-8 w-8 items-center justify-center rounded-full bg-[#F6F7F9]">
        <Ionicons name="chevron-forward" size={16} color={colors.muted} />
      </View>
    </Pressable>
  );
}
