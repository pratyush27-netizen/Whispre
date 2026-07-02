import { FlatList, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInUp, LinearTransition } from "react-native-reanimated";
import { DiaryCard } from "../molecules/DiaryCard";
import { DiaryEntry } from "../../store/useDiaryStore";
import { colors } from "../../theme/colors";

type Props = {
  entries: DiaryEntry[];
};

export function DiaryTimelineList({ entries }: Props) {
  const renderItem = ({ item, index }: { item: DiaryEntry; index: number }) => (
    <Animated.View
      entering={FadeInUp.delay(Math.min(index, 6) * 70).duration(420)}
      layout={LinearTransition.springify().damping(18).stiffness(180)}
    >
      <DiaryCard entry={item} />
    </Animated.View>
  );

  return (
    <FlatList
      data={entries}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      renderItem={renderItem}
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Your journal timeline begins here.</Text>
          <Text style={styles.emptyText}>
            Tap the microphone when you are ready to speak.
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 120,
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 18,
    padding: 24,
  },
  emptyTitle: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    textAlign: "center",
  },
});
