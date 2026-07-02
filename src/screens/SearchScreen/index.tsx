import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { colors } from "../../theme/colors";
import { configService } from "../../services/ConfigService";
import { searchService, type SearchResultEntry } from "../../services/SearchService";

export function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [entries, setEntries] = useState<SearchResultEntry[]>([]);
  const [error, setError] = useState("");
  const [context, setContext] = useState("");
  const [prompt, setPrompt] = useState("");
  const [showDebug, setShowDebug] = useState(false);
  const [debugEnabled, setDebugEnabled] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const glowOpacity = useSharedValue(0);

  useEffect(() => {
    configService.get().then((cfg) => setDebugEnabled(cfg.debug_search));
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (loading) {
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(0.5, { duration: 600, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.1, { duration: 600, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      );
    } else {
      cancelAnimation(glowOpacity);
      glowOpacity.value = withTiming(0, { duration: 300 });
    }
  }, [loading]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) return;
    Keyboard.dismiss();
    setLoading(true);
    setError("");
    setAnswer(null);
    setEntries([]);
    setContext("");
    setPrompt("");

    try {
      const result = await searchService.search(q);
      setAnswer(result.answer);
      setEntries(result.entries);
      setContext(result.context);
      setPrompt(result.prompt);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const navigateToEntry = (id: string) => {
    router.push(`/entry/${id}`);
  };

  const renderEntry = ({ item }: { item: SearchResultEntry }) => (
    <TouchableOpacity
      style={styles.entryCard}
      onPress={() => navigateToEntry(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.entryHeader}>
        <Text style={styles.entryDate}>{item.entry_date}</Text>
        <View style={styles.entryRight}>
          {item.relevance_score != null ? (
            <Text style={styles.entryScore}>{item.relevance_score.toFixed(3)}</Text>
          ) : null}
          {item.mood ? (
            <Text style={styles.entryMood}>{item.mood}</Text>
          ) : null}
        </View>
      </View>
      <Text style={styles.entrySnippet} numberOfLines={2}>
        {item.transcription || "No transcription"}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>{"< Back"}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Search</Text>
      </View>

      <View style={styles.inputRow}>
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder="Search your memories..."
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          autoCorrect={false}
        />
        <TouchableOpacity
          style={[styles.sendButton, !query.trim() && styles.sendDisabled]}
          onPress={handleSearch}
          disabled={!query.trim() || loading}
        >
          <Text style={styles.sendIcon}>→</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Animated.View style={[styles.edgeGlow, glowStyle]} pointerEvents="none" />
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Searching your memories...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : answer === null ? (
        <View style={styles.center}>
          <Text style={styles.placeholder}>
            Ask about your entries — dates, events, moods, or anything you've written about.
          </Text>
        </View>
      ) : entries.length === 0 && answer ? (
        <View style={styles.center}>
          <Text style={styles.answerCard}>{answer}</Text>
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          renderItem={renderEntry}
          contentContainerStyle={styles.results}
          ListHeaderComponent={
            answer ? (
              <View style={styles.answerCard}>
                <Text style={styles.answerText}>{answer}</Text>
              </View>
            ) : null
          }
        />
      )}

      {answer !== null && debugEnabled ? (
        <TouchableOpacity
          style={styles.debugFab}
          onPress={() => setShowDebug(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.debugFabText}>DBG</Text>
        </TouchableOpacity>
      ) : null}

      <Modal visible={showDebug} transparent animationType="slide">
        <View style={styles.debugOverlay}>
          <View style={styles.debugContainer}>
            <View style={styles.debugHeader}>
              <Text style={styles.debugTitle}>Debug</Text>
              <TouchableOpacity onPress={() => setShowDebug(false)}>
                <Text style={styles.debugClose}>Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.debugScroll}>
              <Text style={styles.debugLabel}>Pinecone relevance scores</Text>
              {entries.map((e, i) => (
                <View key={e.id} style={styles.scoreRow}>
                  <Text style={styles.scoreIndex}>#{i + 1}</Text>
                  <View style={styles.scoreBarOuter}>
                    <View
                      style={[
                        styles.scoreBarInner,
                        { width: `${Math.round((e.relevance_score ?? 0) * 100)}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.scoreValue}>
                    {e.relevance_score != null ? e.relevance_score.toFixed(3) : "—"}
                  </Text>
                  <Text style={styles.scoreMood}>{e.mood || ""}</Text>
                </View>
              ))}

              {context ? (
                <>
                  <View style={styles.debugDivider} />
                  <Text style={styles.debugLabel}>Context sent to LLM ({entries.length} entries passed threshold):</Text>
                  <Text style={styles.debugContent}>{context}</Text>
                </>
              ) : null}
              {prompt ? (
                <>
                  <View style={styles.debugDivider} />
                  <Text style={styles.debugLabel}>Full LLM prompt:</Text>
                  <Text style={styles.debugContent}>{prompt}</Text>
                </>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.secondary,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
  },
  backButton: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: "600",
    marginRight: 12,
  },
  title: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: "900",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 16,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.primary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  sendDisabled: {
    opacity: 0.4,
  },
  sendIcon: {
    color: colors.card,
    fontSize: 20,
    fontWeight: "700",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  edgeGlow: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 4,
    borderColor: colors.accent,
    borderRadius: 0,
  },
  loadingText: {
    color: colors.muted,
    fontSize: 15,
    marginTop: 16,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  placeholder: {
    color: colors.muted,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  errorText: {
    color: colors.recording,
    fontSize: 15,
    textAlign: "center",
  },
  results: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  answerCard: {
    backgroundColor: "#0A2540",
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
  },
  answerText: {
    color: "#FFFDF8",
    fontSize: 16,
    lineHeight: 24,
  },
  entryCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  entryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  entryDate: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  entryMood: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "600",
  },
  entryRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  entryScore: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  entrySnippet: {
    color: colors.textDark,
    fontSize: 14,
    lineHeight: 20,
  },
  debugFab: {
    position: "absolute",
    bottom: 24,
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#1A1A2E",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.accent,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  debugFabText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "900",
  },
  debugOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  debugContainer: {
    backgroundColor: "#0D0D1A",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "70%",
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  debugHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  debugTitle: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: "800",
  },
  debugClose: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: "600",
  },
  debugScroll: {
    flexGrow: 0,
  },
  debugLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
  },
  debugContent: {
    color: "#D4D4D8",
    fontSize: 13,
    fontFamily: "monospace",
    lineHeight: 20,
  },
  debugDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 16,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  scoreIndex: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "700",
    width: 22,
  },
  scoreBarOuter: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#1E1E3A",
    overflow: "hidden",
  },
  scoreBarInner: {
    height: "100%",
    borderRadius: 5,
    backgroundColor: colors.accent,
  },
  scoreValue: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "700",
    width: 44,
    textAlign: "right",
  },
  scoreMood: {
    color: colors.muted,
    fontSize: 11,
    width: 60,
  },
});
