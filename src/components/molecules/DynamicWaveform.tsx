import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { colors } from "../../theme/colors";

type Props = {
  isActive: boolean;
  isPaused?: boolean;
};

function buildWavePath(width: number, height: number, phase: number, intensity: number) {
  const centerY = height / 2;
  const amplitude = height * intensity;
  const points = 48;
  const step = width / points;
  let path = `M 0 ${centerY}`;

  for (let index = 0; index <= points; index += 1) {
    const x = index * step;
    const progress = index / points;
    const y =
      centerY +
      Math.sin(progress * Math.PI * 2.4 + phase) * amplitude * 0.72 +
      Math.sin(progress * Math.PI * 5.2 + phase * 0.7) * amplitude * 0.22;
    path += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
  }

  return path;
}

export function DynamicWaveform({ isActive, isPaused = false }: Props) {
  const phaseAnimation = useRef(new Animated.Value(0)).current;
  const [phase, setPhase] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 150 });

  useEffect(() => {
    const listener = phaseAnimation.addListener(({ value }) => {
      setPhase(value * Math.PI * 2);
    });

    return () => phaseAnimation.removeListener(listener);
  }, [phaseAnimation]);

  useEffect(() => {
    if (!isActive || isPaused) {
      phaseAnimation.stopAnimation();
      return;
    }

    phaseAnimation.setValue(0);
    Animated.loop(
      Animated.timing(phaseAnimation, {
        toValue: 1,
        duration: 1800,
        useNativeDriver: false,
      }),
    ).start();
  }, [isActive, isPaused, phaseAnimation]);

  const primaryPath = useMemo(
    () => buildWavePath(size.width, size.height, phase, isActive ? 0.22 : 0.08),
    [isActive, phase, size.height, size.width],
  );
  const echoPath = useMemo(
    () => buildWavePath(size.width, size.height, phase + Math.PI / 2, isActive ? 0.14 : 0.05),
    [isActive, phase, size.height, size.width],
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <View style={styles.glow} />
      {size.width > 0 ? (
        <Svg width="100%" height="100%" viewBox={`0 0 ${size.width} ${size.height}`}>
          <Path
            d={echoPath}
            fill="none"
            stroke={colors.card}
            strokeOpacity={0.24}
            strokeWidth={8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d={primaryPath}
            fill="none"
            stroke={colors.card}
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : null}
      <Text style={styles.caption}>
        {isPaused ? "Paused" : isActive ? "Listening gently" : "Recording saved"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 150,
    overflow: "hidden",
    borderRadius: 34,
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: "#FFFFFF24",
    padding: 16,
    shadowColor: colors.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 2,
  },
  glow: {
    position: "absolute",
    top: 22,
    right: 30,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.accent,
    opacity: 0.2,
  },
  caption: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
    color: "#FFFFFFCC",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
});
