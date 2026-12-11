import { colors, radii } from "@/constants/theme";

/** Container styling for a zero-gap vertical stack of cards with shared outer shadow. */
export function getStackedCardGroupStyle(radius: number = radii.lg) {
  return {
    borderRadius: radius,
    borderCurve: "continuous" as const,
    boxShadow: "0 0 4px rgba(0, 0, 0, 0.02), 0 4px 8px rgba(0, 0, 0, 0.06)",
  };
}

/** Per-card corner radii (top-only on first, none on middle, bottom-only on last) and hairline divider. */
export function getStackedCardStyle(
  isFirst: boolean,
  isLast: boolean,
  radius: number = radii.lg,
  dividerColor: string = colors.hairline,
) {
  const topRadius = isFirst ? radius : 0;
  const bottomRadius = isLast ? radius : 0;

  return {
    borderTopLeftRadius: topRadius,
    borderTopRightRadius: topRadius,
    borderBottomLeftRadius: bottomRadius,
    borderBottomRightRadius: bottomRadius,
    borderCurve: "continuous" as const,
    ...(isFirst ? null : { borderTopWidth: 1, borderTopColor: dividerColor }),
  };
}
