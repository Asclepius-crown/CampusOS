import React, { useEffect, useRef } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

const SVG_SIZE = 120;
const VIEWBOX_SIZE = 64;
const SCALE = SVG_SIZE / VIEWBOX_SIZE;

// Exact geometric lengths in 64x64 viewBox units for cross-platform dash animation
const ARCH_DASH_LENGTH = 50;
const CRADLE_DASH_LENGTH = 54;

// Pivot offsets relative to the 120x120 center (32, 32)
const ARCH_PIVOT_DY = (21 - 32) * SCALE;
const CRADLE_PIVOT_DY = (43 - 32) * SCALE;
const NODE_PIVOT_DY = (31.5 - 32) * SCALE;

const BRAND_COLORS = {
  greenPrimary: "#151515",
  greenDark: "#212123",
  textPrimary: "#212123",
  textSecondary: "#5C5C5C",
  white: "#F5F5F5",
} as const;

const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);
const EASE_OUT_CUBIC_DROP = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_SPRING_SNAP = Easing.bezier(0.34, 1.65, 0.64, 1);
const EASE_SPRING_LOCK = Easing.bezier(0.34, 1.56, 0.64, 1);
const EASE_IN_OUT = Easing.inOut(Easing.ease);

const RADIAL_TICKS = [
  { x1: 32, y1: 6, x2: 32, y2: 12 },
  { x1: 32, y1: 58, x2: 32, y2: 52 },
  { x1: 6, y1: 32, x2: 12, y2: 32 },
  { x1: 58, y1: 32, x2: 52, y2: 32 },
  { x1: 13, y1: 13, x2: 17, y2: 17 },
  { x1: 51, y1: 13, x2: 47, y2: 17 },
  { x1: 13, y1: 51, x2: 17, y2: 47 },
  { x1: 51, y1: 51, x2: 47, y2: 47 },
] as const;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedLine = Animated.createAnimatedComponent(Line);

type AnimatedSplashScreenProps = {
  onReady?: () => void;
  onFinish?: () => void;
  holdDurationMs?: number;
};

function RadialTick({
  x1,
  y1,
  x2,
  y2,
  dashOffset,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dashOffset: SharedValue<number>;
}) {
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: dashOffset.get(),
  }));

  return (
    <AnimatedLine
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={BRAND_COLORS.greenPrimary}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeDasharray={[8, 16]}
      animatedProps={animatedProps}
    />
  );
}

export function AnimatedSplashScreen({
  onReady,
  onFinish,
  holdDurationMs = 1750,
}: AnimatedSplashScreenProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const hasSignaledReady = useRef(false);

  // Overlay fade-out
  const overlayOpacity = useSharedValue(1);

  // Whole symbol lock + living float
  const symbolScale = useSharedValue(1);
  const symbolRotate = useSharedValue(0);
  const symbolTranslateY = useSharedValue(0);

  // Node dot
  const nodeOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const nodeTranslateY = useSharedValue(reducedMotion ? 0 : -38 * SCALE);
  const nodeScaleX = useSharedValue(reducedMotion ? 1 : 0.75);
  const nodeScaleY = useSharedValue(reducedMotion ? 1 : 1.3);
  const nodeHeartbeat = useSharedValue(1);
  const nodeDarkOpacity = useSharedValue(reducedMotion ? 1 : 0);

  // Pulse ring
  const pulseOpacity = useSharedValue(0);
  const pulseScale = useSharedValue(0.2);
  const pulseRotate = useSharedValue(0);
  const pulseStrokeWidth = useSharedValue(3.5);

  // Orbit ring
  const orbitOpacity = useSharedValue(0);
  const orbitScale = useSharedValue(0.35);
  const orbitRotate = useSharedValue(0);

  // Arch path
  const archOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const archDash = useSharedValue(reducedMotion ? 0 : ARCH_DASH_LENGTH);
  const archTranslateY = useSharedValue(reducedMotion ? 0 : -18 * SCALE);
  const archScale = useSharedValue(reducedMotion ? 1 : 0.65);
  const archRotate = useSharedValue(reducedMotion ? 0 : -10);

  // Cradle path
  const cradleOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const cradleDash = useSharedValue(reducedMotion ? 0 : CRADLE_DASH_LENGTH);
  const cradleTranslateY = useSharedValue(reducedMotion ? 0 : 18 * SCALE);
  const cradleScaleX = useSharedValue(reducedMotion ? 1 : 0.55);
  const cradleScaleY = useSharedValue(reducedMotion ? 1 : 1.25);

  // Radial burst
  const burstOpacity = useSharedValue(0);
  const burstScale = useSharedValue(0.75);
  const tickDash = useSharedValue(8);

  useEffect(() => {
    if (reducedMotion) {
      nodeOpacity.set(1);
      nodeTranslateY.set(0);
      nodeScaleX.set(1);
      nodeScaleY.set(1);
      nodeDarkOpacity.set(1);
      archOpacity.set(1);
      archDash.set(0);
      archTranslateY.set(0);
      archScale.set(1);
      archRotate.set(0);
      cradleOpacity.set(1);
      cradleDash.set(0);
      cradleTranslateY.set(0);
      cradleScaleX.set(1);
      cradleScaleY.set(1);
    } else {
      // 1. Node drop bounce (0ms -> 420ms), settle (#159B5B at 540ms), heartbeat (950ms+)
      nodeOpacity.set(withTiming(1, { duration: 189, easing: EASE_OUT_CUBIC_DROP }));
      nodeTranslateY.set(
        withSequence(
          withTiming(4 * SCALE, { duration: 189, easing: EASE_OUT_CUBIC_DROP }),
          withTiming(-4 * SCALE, { duration: 113, easing: EASE_OUT_CUBIC_DROP }),
          withTiming(0, { duration: 118, easing: EASE_OUT_CUBIC_DROP }),
        ),
      );
      nodeScaleX.set(
        withSequence(
          withTiming(1.35, { duration: 189, easing: EASE_OUT_CUBIC_DROP }),
          withTiming(0.92, { duration: 113, easing: EASE_OUT_CUBIC_DROP }),
          withTiming(1, { duration: 118, easing: EASE_OUT_CUBIC_DROP }),
        ),
      );
      nodeScaleY.set(
        withSequence(
          withTiming(0.7, { duration: 189, easing: EASE_OUT_CUBIC_DROP }),
          withTiming(1.12, { duration: 113, easing: EASE_OUT_CUBIC_DROP }),
          withTiming(1, { duration: 118, easing: EASE_OUT_CUBIC_DROP }),
        ),
      );
      nodeDarkOpacity.set(withDelay(540, withTiming(1, { duration: 200, easing: Easing.ease })));
      nodeHeartbeat.set(
        withDelay(
          950,
          withRepeat(
            withSequence(
              withTiming(1.14, { duration: 700, easing: EASE_IN_OUT }),
              withTiming(1, { duration: 700, easing: EASE_IN_OUT }),
            ),
            -1,
            false,
          ),
        ),
      );

      // 2. Pulse ring (140ms -> 660ms)
      pulseOpacity.set(
        withDelay(
          140,
          withSequence(
            withTiming(0.9, { duration: 16 }),
            withTiming(0, { duration: 504, easing: EASE_OUT_EXPO }),
          ),
        ),
      );
      pulseScale.set(withDelay(140, withTiming(1.32, { duration: 520, easing: EASE_OUT_EXPO })));
      pulseRotate.set(withDelay(140, withTiming(90, { duration: 520, easing: EASE_OUT_EXPO })));
      pulseStrokeWidth.set(
        withDelay(140, withTiming(0.5, { duration: 520, easing: EASE_OUT_EXPO })),
      );

      // 3. Orbit ring (180ms -> 800ms)
      orbitOpacity.set(
        withDelay(
          180,
          withSequence(
            withTiming(0.85, { duration: 16 }),
            withTiming(0, { duration: 604, easing: EASE_OUT_EXPO }),
          ),
        ),
      );
      orbitScale.set(withDelay(180, withTiming(1.42, { duration: 620, easing: EASE_OUT_EXPO })));
      orbitRotate.set(withDelay(180, withTiming(180, { duration: 620, easing: EASE_OUT_EXPO })));

      // 4. Arch snap (180ms -> 540ms)
      archOpacity.set(withDelay(180, withTiming(1, { duration: 234, easing: EASE_SPRING_SNAP })));
      archDash.set(withDelay(180, withTiming(0, { duration: 234, easing: EASE_SPRING_SNAP })));
      archTranslateY.set(
        withDelay(
          180,
          withSequence(
            withTiming(3 * SCALE, { duration: 234, easing: EASE_SPRING_SNAP }),
            withTiming(0, { duration: 126, easing: EASE_OUT_CUBIC_DROP }),
          ),
        ),
      );
      archScale.set(
        withDelay(
          180,
          withSequence(
            withTiming(1.06, { duration: 234, easing: EASE_SPRING_SNAP }),
            withTiming(1, { duration: 126, easing: EASE_OUT_CUBIC_DROP }),
          ),
        ),
      );
      archRotate.set(
        withDelay(
          180,
          withSequence(
            withTiming(3, { duration: 234, easing: EASE_SPRING_SNAP }),
            withTiming(0, { duration: 126, easing: EASE_OUT_CUBIC_DROP }),
          ),
        ),
      );

      // 5. Cradle snap (220ms -> 580ms)
      cradleOpacity.set(withDelay(220, withTiming(1, { duration: 234, easing: EASE_SPRING_SNAP })));
      cradleDash.set(withDelay(220, withTiming(0, { duration: 234, easing: EASE_SPRING_SNAP })));
      cradleTranslateY.set(
        withDelay(
          220,
          withSequence(
            withTiming(-3 * SCALE, { duration: 234, easing: EASE_SPRING_SNAP }),
            withTiming(0, { duration: 126, easing: EASE_OUT_CUBIC_DROP }),
          ),
        ),
      );
      cradleScaleX.set(
        withDelay(
          220,
          withSequence(
            withTiming(1.08, { duration: 234, easing: EASE_SPRING_SNAP }),
            withTiming(1, { duration: 126, easing: EASE_OUT_CUBIC_DROP }),
          ),
        ),
      );
      cradleScaleY.set(
        withDelay(
          220,
          withSequence(
            withTiming(0.94, { duration: 234, easing: EASE_SPRING_SNAP }),
            withTiming(1, { duration: 126, easing: EASE_OUT_CUBIC_DROP }),
          ),
        ),
      );

      // 6. Radial burst (420ms -> 840ms)
      burstOpacity.set(
        withDelay(
          420,
          withSequence(
            withTiming(1, { duration: 126, easing: EASE_OUT_EXPO }),
            withTiming(0, { duration: 294, easing: EASE_OUT_EXPO }),
          ),
        ),
      );
      burstScale.set(withDelay(420, withTiming(1.3, { duration: 420, easing: EASE_OUT_EXPO })));
      tickDash.set(withDelay(420, withTiming(-10, { duration: 420, easing: EASE_OUT_EXPO })));

      // 7. Kinetic lock (520ms -> 900ms) + Living float (950ms+)
      symbolScale.set(
        withSequence(
          withDelay(520, withTiming(1.12, { duration: 133, easing: EASE_SPRING_LOCK })),
          withTiming(0.96, { duration: 133, easing: EASE_SPRING_LOCK }),
          withTiming(1, { duration: 114, easing: EASE_SPRING_LOCK }),
          withDelay(
            50,
            withRepeat(
              withSequence(
                withTiming(1.02, { duration: 1200, easing: EASE_IN_OUT }),
                withTiming(1, { duration: 1200, easing: EASE_IN_OUT }),
              ),
              -1,
              false,
            ),
          ),
        ),
      );
      symbolRotate.set(
        withDelay(
          520,
          withSequence(
            withTiming(-4, { duration: 133, easing: EASE_SPRING_LOCK }),
            withTiming(2, { duration: 133, easing: EASE_SPRING_LOCK }),
            withTiming(0, { duration: 114, easing: EASE_SPRING_LOCK }),
          ),
        ),
      );
      symbolTranslateY.set(
        withDelay(
          950,
          withRepeat(
            withSequence(
              withTiming(-4 * SCALE, { duration: 1200, easing: EASE_IN_OUT }),
              withTiming(0, { duration: 1200, easing: EASE_IN_OUT }),
            ),
            -1,
            false,
          ),
        ),
      );
    }

    // Smoothly dismiss splash overlay after holdDurationMs
    const effectiveHold = reducedMotion ? Math.min(holdDurationMs, 900) : holdDurationMs;
    overlayOpacity.set(
      withDelay(
        effectiveHold,
        withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished && onFinish) {
            scheduleOnRN(onFinish);
          }
        }),
      ),
    );

    return () => {
      cancelAnimation(overlayOpacity);
      cancelAnimation(symbolScale);
      cancelAnimation(symbolRotate);
      cancelAnimation(symbolTranslateY);
      cancelAnimation(nodeOpacity);
      cancelAnimation(nodeTranslateY);
      cancelAnimation(nodeScaleX);
      cancelAnimation(nodeScaleY);
      cancelAnimation(nodeHeartbeat);
      cancelAnimation(nodeDarkOpacity);
      cancelAnimation(pulseOpacity);
      cancelAnimation(pulseScale);
      cancelAnimation(pulseRotate);
      cancelAnimation(pulseStrokeWidth);
      cancelAnimation(orbitOpacity);
      cancelAnimation(orbitScale);
      cancelAnimation(orbitRotate);
      cancelAnimation(archOpacity);
      cancelAnimation(archDash);
      cancelAnimation(archTranslateY);
      cancelAnimation(archScale);
      cancelAnimation(archRotate);
      cancelAnimation(cradleOpacity);
      cancelAnimation(cradleDash);
      cancelAnimation(cradleTranslateY);
      cancelAnimation(cradleScaleX);
      cancelAnimation(cradleScaleY);
      cancelAnimation(burstOpacity);
      cancelAnimation(burstScale);
      cancelAnimation(tickDash);
    };
  }, [
    archDash,
    archOpacity,
    archRotate,
    archScale,
    archTranslateY,
    burstOpacity,
    burstScale,
    cradleDash,
    cradleOpacity,
    cradleScaleX,
    cradleScaleY,
    cradleTranslateY,
    holdDurationMs,
    nodeDarkOpacity,
    nodeHeartbeat,
    nodeOpacity,
    nodeScaleX,
    nodeScaleY,
    nodeTranslateY,
    onFinish,
    orbitOpacity,
    orbitRotate,
    orbitScale,
    overlayOpacity,
    pulseOpacity,
    pulseRotate,
    pulseScale,
    pulseStrokeWidth,
    reducedMotion,
    symbolRotate,
    symbolScale,
    symbolTranslateY,
    tickDash,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.get(),
  }));

  const symbolContainerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: symbolTranslateY.get() },
      { scale: symbolScale.get() },
      { rotate: `${symbolRotate.get()}deg` },
    ],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.get(),
    transform: [
      { scale: pulseScale.get() },
      { rotate: `${pulseRotate.get()}deg` },
    ],
  }));

  const pulseRectProps = useAnimatedProps(() => ({
    strokeWidth: pulseStrokeWidth.get(),
  }));

  const orbitStyle = useAnimatedStyle(() => ({
    opacity: orbitOpacity.get(),
    transform: [
      { scale: orbitScale.get() },
      { rotate: `${orbitRotate.get()}deg` },
    ],
  }));

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burstOpacity.get(),
    transform: [{ scale: burstScale.get() }],
  }));

  const archStyle = useAnimatedStyle(() => ({
    opacity: archOpacity.get(),
    transform: [
      { translateY: archTranslateY.get() },
      { translateY: ARCH_PIVOT_DY },
      { scale: archScale.get() },
      { rotate: `${archRotate.get()}deg` },
      { translateY: -ARCH_PIVOT_DY },
    ],
  }));

  const archProps = useAnimatedProps(() => ({
    strokeDashoffset: archDash.get(),
  }));

  const cradleStyle = useAnimatedStyle(() => ({
    opacity: cradleOpacity.get(),
    transform: [
      { translateY: cradleTranslateY.get() },
      { translateY: CRADLE_PIVOT_DY },
      { scaleX: cradleScaleX.get() },
      { scaleY: cradleScaleY.get() },
      { translateY: -CRADLE_PIVOT_DY },
    ],
  }));

  const cradleProps = useAnimatedProps(() => ({
    strokeDashoffset: cradleDash.get(),
  }));

  const nodeStyle = useAnimatedStyle(() => ({
    opacity: nodeOpacity.get(),
    transform: [
      { translateY: nodeTranslateY.get() },
      { translateY: NODE_PIVOT_DY },
      { scaleX: nodeScaleX.get() * nodeHeartbeat.get() },
      { scaleY: nodeScaleY.get() * nodeHeartbeat.get() },
      { translateY: -NODE_PIVOT_DY },
    ],
  }));

  const nodeDarkStyle = useAnimatedStyle(() => ({
    opacity: nodeDarkOpacity.get(),
  }));

  const handleLayout = (_event: LayoutChangeEvent) => {
    if (!hasSignaledReady.current) {
      hasSignaledReady.current = true;
      onReady?.();
    }
  };

  return (
    <Animated.View
      onLayout={handleLayout}
      pointerEvents="auto"
      style={[styles.screen, overlayStyle]}
      accessibilityLabel="CampusOS splash screen"
    >
      <View style={styles.symbolWrap}>
        <Animated.View style={[styles.symbolStage, symbolContainerStyle]}>
          {!reducedMotion ? (
            <>
              <Animated.View style={[styles.layer, pulseStyle]}>
                <Svg width={SVG_SIZE} height={SVG_SIZE} viewBox="0 0 64 64" fill="none">
                  <AnimatedRect
                    x={12}
                    y={12}
                    width={40}
                    height={40}
                    rx={12}
                    stroke={BRAND_COLORS.greenPrimary}
                    fill="none"
                    animatedProps={pulseRectProps}
                  />
                </Svg>
              </Animated.View>

              <Animated.View style={[styles.layer, orbitStyle]}>
                <Svg width={SVG_SIZE} height={SVG_SIZE} viewBox="0 0 64 64" fill="none">
                  <Circle
                    cx={32}
                    cy={32}
                    r={26}
                    stroke={BRAND_COLORS.greenDark}
                    strokeWidth={2}
                    strokeDasharray={[10, 8]}
                    strokeLinecap="round"
                    fill="none"
                  />
                </Svg>
              </Animated.View>

              <Animated.View style={[styles.layer, burstStyle]}>
                <Svg width={SVG_SIZE} height={SVG_SIZE} viewBox="0 0 64 64" fill="none">
                  {RADIAL_TICKS.map((tick, index) => (
                    <RadialTick
                      key={index}
                      x1={tick.x1}
                      y1={tick.y1}
                      x2={tick.x2}
                      y2={tick.y2}
                      dashOffset={tickDash}
                    />
                  ))}
                </Svg>
              </Animated.View>
            </>
          ) : null}

          <Animated.View style={[styles.layer, archStyle]}>
            <Svg width={SVG_SIZE} height={SVG_SIZE} viewBox="0 0 64 64" fill="none">
              <AnimatedPath
                d="M13 28.5L32 14.5L51 28.5"
                stroke={BRAND_COLORS.greenPrimary}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={[ARCH_DASH_LENGTH, ARCH_DASH_LENGTH]}
                animatedProps={archProps}
              />
            </Svg>
          </Animated.View>

          <Animated.View style={[styles.layer, cradleStyle]}>
            <Svg width={SVG_SIZE} height={SVG_SIZE} viewBox="0 0 64 64" fill="none">
              <AnimatedPath
                d="M18 35.5V43C18 46.866 21.134 50 25 50H39C42.866 50 46 46.866 46 43V35.5"
                stroke={BRAND_COLORS.greenPrimary}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={[CRADLE_DASH_LENGTH, CRADLE_DASH_LENGTH]}
                animatedProps={cradleProps}
              />
            </Svg>
          </Animated.View>

          <Animated.View style={[styles.layer, nodeStyle]}>
            <Svg width={SVG_SIZE} height={SVG_SIZE} viewBox="0 0 64 64" fill="none">
              <Circle cx={32} cy={31.5} r={5.5} fill={BRAND_COLORS.greenPrimary} />
            </Svg>
            <Animated.View style={[styles.layer, nodeDarkStyle]}>
              <Svg width={SVG_SIZE} height={SVG_SIZE} viewBox="0 0 64 64" fill="none">
                <Circle cx={32} cy={31.5} r={5.5} fill={BRAND_COLORS.greenDark} />
              </Svg>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </View>

      <View
        style={[
          styles.bottomBrand,
          { bottom: Math.max(insets.bottom + 24, 52) },
        ]}
      >
        <Text style={styles.wordmark}>CampusOS</Text>
        <Text style={styles.tagline}>Your Campus, Connected.</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    backgroundColor: BRAND_COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  symbolWrap: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
  },
  symbolStage: {
    width: SVG_SIZE,
    height: SVG_SIZE,
    position: "relative",
  },
  layer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBrand: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  wordmark: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.78,
    color: BRAND_COLORS.textPrimary,
    lineHeight: 29,
  },
  tagline: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "500",
    color: BRAND_COLORS.textSecondary,
    letterSpacing: -0.13,
  },
});
