import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";

type Props = {
  onFinished: () => void;
};

export function AnimatedLaunchScreen({ onFinished }: Props) {
  const coverOpen = useRef(new Animated.Value(0)).current;
  const contentFade = useRef(new Animated.Value(0)).current;
  const penMove = useRef(new Animated.Value(0)).current;
  const screenFade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(250),
      Animated.parallel([
        Animated.timing(coverOpen, {
          toValue: 1,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(contentFade, {
          toValue: 1,
          duration: 700,
          delay: 350,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(penMove, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.delay(350),
      Animated.timing(screenFade, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        onFinished();
      }
    });
  }, [contentFade, coverOpen, onFinished, penMove, screenFade]);

  const coverTransform = {
    transform: [
      { perspective: 900 },
      {
        rotateY: coverOpen.interpolate({
          inputRange: [0, 1],
          outputRange: ["0deg", "-68deg"],
        }),
      },
      {
        translateX: coverOpen.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -20],
        }),
      },
    ],
  };

  const penTransform = {
    transform: [
      {
        translateX: penMove.interpolate({
          inputRange: [0, 1],
          outputRange: [-36, 42],
        }),
      },
      {
        translateY: penMove.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [-6, 8, -2],
        }),
      },
      {
        rotate: penMove.interpolate({
          inputRange: [0, 1],
          outputRange: ["-18deg", "8deg"],
        }),
      },
    ],
  };

  return (
    <Animated.View style={[styles.container, { opacity: screenFade }]}>
      <View style={styles.diaryShadow} />
      <View style={styles.diary}>
        <View style={styles.page}>
          <Animated.View style={[styles.pageContent, { opacity: contentFade }]}>
            <View style={[styles.line, styles.shortLine]} />
            <View style={styles.line} />
            <View style={[styles.line, styles.mediumLine]} />
            <View style={styles.line} />
          </Animated.View>
        </View>

        <Animated.View style={[styles.cover, coverTransform]}>
          <View style={styles.coverBand} />
          <Text style={styles.coverText}>MyDiary</Text>
          <View style={styles.coverLock} />
        </Animated.View>

        <Animated.View style={[styles.pen, penTransform]}>
          <View style={styles.penBody} />
          <View style={styles.penTip} />
        </Animated.View>
      </View>

      <Animated.View style={[styles.copy, { opacity: contentFade }]}>
        <Text style={styles.title}>MyDiary</Text>
        <Text style={styles.subtitle}>Your thoughts, gently kept.</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    backgroundColor: colors.secondary,
    justifyContent: "center",
    zIndex: 20,
  },
  diaryShadow: {
    position: "absolute",
    width: 210,
    height: 28,
    borderRadius: 999,
    backgroundColor: "#00000018",
    transform: [{ translateY: 84 }],
  },
  diary: {
    width: 190,
    height: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  page: {
    position: "absolute",
    width: 142,
    height: 178,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: "#E4D7C8",
    paddingHorizontal: 22,
    paddingTop: 42,
  },
  pageContent: {
    gap: 13,
  },
  line: {
    height: 6,
    borderRadius: 999,
    backgroundColor: "#D7E7F2",
  },
  shortLine: {
    width: "58%",
  },
  mediumLine: {
    width: "76%",
  },
  cover: {
    position: "absolute",
    width: 150,
    height: 186,
    borderRadius: 20,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: "#0B5E96",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  coverBand: {
    position: "absolute",
    left: 16,
    top: 0,
    bottom: 0,
    width: 12,
    backgroundColor: "#00365C",
  },
  coverText: {
    color: colors.card,
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  coverLock: {
    position: "absolute",
    right: 18,
    width: 14,
    height: 24,
    borderRadius: 7,
    backgroundColor: colors.secondary,
  },
  pen: {
    position: "absolute",
    right: 22,
    bottom: 34,
    width: 92,
    height: 14,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  penBody: {
    width: 82,
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.accent,
  },
  penTip: {
    position: "absolute",
    right: -8,
    width: 0,
    height: 0,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderLeftWidth: 12,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: colors.textDark,
  },
  copy: {
    alignItems: "center",
    marginTop: 32,
  },
  title: {
    color: colors.primary,
    fontSize: 36,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: "600",
    marginTop: 8,
  },
});
