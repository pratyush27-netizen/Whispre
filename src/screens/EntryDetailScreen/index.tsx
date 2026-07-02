import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useDiaryStore } from "../../store/useDiaryStore";
import { colors } from "../../theme/colors";

export function EntryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { diaries } = useDiaryStore();
  const entry = diaries.find((e) => e.id === id);

  if (!entry) {
    return (
      <View style={styles.container}>
        <Text style={styles.missing}>Entry not found</Text>
      </View>
    );
  }

  const moodEmoji: Record<string, string> = {
    calm: "😌",
    happy: "😊",
    excited: "🎉",
    sad: "😢",
    reflective: "🤔",
    anxious: "😰",
    grateful: "🙏",
    loved: "💕",
    tired: "😴",
    angry: "😠",
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.date}>{entry.date}</Text>
      {entry.mood ? (
        <Text style={styles.mood}>
          {moodEmoji[entry.mood] || "📝"} {entry.mood}
        </Text>
      ) : null}

      {entry.transcription ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Transcription</Text>
          <Text style={styles.body}>{entry.transcription}</Text>
        </View>
      ) : null}

      {entry.translation ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Translation</Text>
          <Text style={styles.body}>{entry.translation}</Text>
        </View>
      ) : null}

      {entry.AI_summary ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI Summary</Text>
          <Text style={styles.body}>{entry.AI_summary}</Text>
        </View>
      ) : null}

      {entry.status === "processing" ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>⏳ Processing...</Text>
        </View>
      ) : null}
      {entry.status === "failed" ? (
        <View style={[styles.badge, styles.failedBadge]}>
          <Text style={styles.badgeText}>❌ {entry.errorMessage || "Failed"}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.secondary,
  },
  content: {
    padding: 24,
    paddingBottom: 48,
  },
  missing: {
    color: colors.muted,
    fontSize: 16,
    textAlign: "center",
    marginTop: 60,
  },
  date: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 4,
  },
  mood: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 24,
  },
  section: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  body: {
    color: colors.textDark,
    fontSize: 16,
    lineHeight: 24,
  },
  badge: {
    backgroundColor: "#F7C873",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignSelf: "flex-start",
    marginTop: 8,
  },
  failedBadge: {
    backgroundColor: "#B71C1C22",
  },
  badgeText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "600",
  },
});
