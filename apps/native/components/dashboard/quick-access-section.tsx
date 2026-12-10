import { ScrollView, View } from "react-native";

import { QuickAccessCard, type QuickAccessItem } from "@/components/dashboard/quick-access-card";
import { SectionHeading } from "@/components/dashboard/section-heading";

type Props = {
  items: readonly QuickAccessItem[];
  onSelect: (item: QuickAccessItem) => void;
};

/** Horizontal quick-access shortcut carousel matching the CourseSection layout. */
export function QuickAccessSection({ items, onSelect }: Props) {
  return (
    <View>
      <View className="px-5">
        <SectionHeading title="Quick Access" caption={`${items.length} shortcuts`} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={166}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 2, gap: 12 }}
      >
        {items.map((item) => (
          <QuickAccessCard key={item.id} item={item} onSelect={onSelect} />
        ))}
      </ScrollView>
    </View>
  );
}
