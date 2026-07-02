import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { DiaryEntry } from "../../store/useDiaryStore";
import { colors } from "../../theme/colors";

type Props = {
  entry: DiaryEntry;
};

export function DiaryCard({ entry }: Props) {
  const shimmer = useRef(new Animated.Value(0)).current;
  const isProcessing = entry.status === "processing";
  const isFailed = entry.status === "failed";
  const languageLabel = entry.languageName
    ? `Spoken in ${entry.languageName}`
    : null;

  useEffect(() => {
    if (!isProcessing) {
      shimmer.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
    );

    animation.start();
    return () => animation.stop();
  }, [isProcessing, shimmer]);

  const shimmerStyle = {
    transform: [
      {
        translateX: shimmer.interpolate({
          inputRange: [0, 1],
          outputRange: [-180, 180],
        }),
      },
    ],
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.date}>{entry.date}</Text>
        <Text style={styles.meta}>
          {isProcessing
            ? "TRANSCRIBING"
            : entry.languageName?.toUpperCase() || entry.mood.toUpperCase()}
        </Text>
      </View>
      {languageLabel && !isProcessing ? (
        <Text style={styles.languageLabel}>{languageLabel}</Text>
      ) : null}
      <Text style={styles.summaryLabel}>AI Reflection</Text>
      <Text style={styles.summary}>{entry.AI_summary}</Text>
      {isProcessing ? (
        <View style={styles.skeletonGroup}>
          <View style={styles.skeletonLine}>
            <Animated.View style={[styles.shimmer, shimmerStyle]} />
          </View>
          <View style={[styles.skeletonLine, styles.skeletonMedium]}>
            <Animated.View style={[styles.shimmer, shimmerStyle]} />
          </View>
          <Text style={styles.processingText}>Listening back...</Text>
        </View>
      ) : (
        <Text style={[styles.transcription, isFailed && styles.failedText]}>
          {isFailed
            ? entry.errorMessage || "Could not transcribe this recording."
            : entry.transcription}
        </Text>
      )}
      {entry.translation ? (
        <>
          <Text style={styles.translationLabel}>Translation</Text>
          <Text style={styles.transcription}>{entry.translation}</Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 9 },
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  date: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "700",
  },
  meta: {
    color: colors.accent,
    fontSize: 12,
    letterSpacing: 1,
  },
  summaryLabel: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  languageLabel: {
    alignSelf: "flex-start",
    borderRadius: 999,
    backgroundColor: "#E7F1F8",
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 12,
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  summary: {
    color: colors.textDark,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  transcription: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
  },
  failedText: {
    color: "#B94A48",
    fontWeight: "600",
  },
  skeletonGroup: {
    gap: 10,
  },
  skeletonLine: {
    height: 14,
    overflow: "hidden",
    borderRadius: 999,
    backgroundColor: "#E6EDF1",
  },
  skeletonMedium: {
    width: "72%",
  },
  shimmer: {
    width: 120,
    height: "100%",
    backgroundColor: "#FFFFFFCC",
  },
  processingText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  translationLabel: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 6,
  },
});
