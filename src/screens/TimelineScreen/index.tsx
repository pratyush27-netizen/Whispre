import { useRouter } from 'expo-router';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { AnimatedPressable } from "../../components/atoms/AnimatedPressable";
import { MascotOwl } from "../../components/atoms/MascotOwl";
import { DiaryTimelineList } from "../../components/organisms/DiaryTimelineList";
import { useDiaryStore } from "../../store/useDiaryStore";
import { colors } from "../../theme/colors";

export function TimelineScreen() {
  const router = useRouter();
  const { diaries, startRecording } = useDiaryStore();

  const handleRecordPress = () => {
    startRecording();
    router.push('/recording');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <MascotOwl size={72} />
        <View style={styles.headerCopy}>
          <Text style={styles.title}>My Diary</Text>
          <Text style={styles.subtitle}>
            A calm place to reflect, remember, and gently listen back.
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.searchBar}
        onPress={() => router.push('/search')}
        activeOpacity={0.7}
      >
        <Text style={styles.searchIcon}>🔍</Text>
        <Text style={styles.searchPlaceholder}>Search your memories...</Text>
      </TouchableOpacity>

      <DiaryTimelineList entries={diaries} />

      <AnimatedPressable style={styles.fab} onPress={handleRecordPress}>
        <Text style={styles.fabIcon}>🎤</Text>
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingTop: 56,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 16,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    color: colors.primary,
    fontSize: 32,
    fontWeight: "900",
    marginBottom: 8,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  searchPlaceholder: {
    color: colors.muted,
    fontSize: 15,
  },
  fab: {
    position: "absolute",
    bottom: 32,
    alignSelf: "center",
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.shadow,
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  fabIcon: {
    color: colors.card,
    fontSize: 28,
  },
});
