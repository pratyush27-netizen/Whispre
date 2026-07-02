import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { colors } from "../../theme/colors";

type Props = {
  mode?: "idle" | "recording";
  size?: number;
};

export function MascotOwl({ mode = "idle", size = 72 }: Props) {
  const blink = useSharedValue(1);
  const look = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    blink.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2600 }),
        withTiming(0.12, { duration: 90 }),
        withTiming(1, { duration: 120 }),
        withTiming(1, { duration: 2200 }),
      ),
      -1,
      false,
    );
    look.value = withRepeat(
      withSequence(
        withTiming(-1, { duration: 2200 }),
        withTiming(1, { duration: 2600 }),
        withTiming(0, { duration: 1800 }),
      ),
      -1,
      true,
    );
    breathe.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800 }),
        withTiming(0, { duration: 1800 }),
      ),
      -1,
      true,
    );
  }, [blink, breathe, look]);

  const eyeStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleY: mode === "recording" ? 0.18 : blink.value },
      { translateX: mode === "recording" ? 0 : look.value * 1.8 },
    ],
  }));

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(breathe.value, [0, 1], [0, -2]),
      },
      {
        scale: interpolate(breathe.value, [0, 1], [1, 1.025]),
      },
    ],
  }));

  const owlColor = mode === "recording" ? "#12324A" : colors.primary;
  const wingColor = mode === "recording" ? "#1E4A63" : colors.accent;

  return (
    <View style={[styles.frame, { width: size, height: size }]}>
      <Animated.View style={[styles.body, bodyStyle, { backgroundColor: owlColor }]}>
        <View style={[styles.ear, styles.leftEar, { borderBottomColor: owlColor }]} />
        <View style={[styles.ear, styles.rightEar, { borderBottomColor: owlColor }]} />
        <View style={styles.face}>
          <View style={styles.eyeSocket}>
            <Animated.View style={[styles.eye, eyeStyle]} />
          </View>
          <View style={styles.eyeSocket}>
            <Animated.View style={[styles.eye, eyeStyle]} />
          </View>
        </View>
        <View style={styles.beak} />
        <View style={[styles.wing, styles.leftWing, { backgroundColor: wingColor }]} />
        <View style={[styles.wing, styles.rightWing, { backgroundColor: wingColor }]} />
        {mode === "recording" ? <View style={styles.branch} /> : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    width: "82%",
    height: "86%",
    borderRadius: 24,
    alignItems: "center",
    paddingTop: 14,
    shadowColor: colors.shadow,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 2,
  },
  ear: {
    position: "absolute",
    top: -7,
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 18,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  leftEar: {
    left: 8,
    transform: [{ rotate: "-20deg" }],
  },
  rightEar: {
    right: 8,
    transform: [{ rotate: "20deg" }],
  },
  face: {
    flexDirection: "row",
    gap: 6,
  },
  eyeSocket: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  eye: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  beak: {
    width: 0,
    height: 0,
    marginTop: 4,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 9,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "#F7C873",
  },
  wing: {
    position: "absolute",
    bottom: 13,
    width: 17,
    height: 28,
    borderRadius: 12,
    opacity: 0.9,
  },
  leftWing: {
    left: 9,
    transform: [{ rotate: "16deg" }],
  },
  rightWing: {
    right: 9,
    transform: [{ rotate: "-16deg" }],
  },
  branch: {
    position: "absolute",
    bottom: -4,
    width: "72%",
    height: 5,
    borderRadius: 999,
    backgroundColor: "#7A5532",
  },
});
