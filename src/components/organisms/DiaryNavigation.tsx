import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";

export function DiaryNavigation() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>MyDiary</Text>
      <Text style={styles.subtitle}>
        Reflect, capture, and witness your voice notes with calm clarity.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingVertical: 28,
    backgroundColor: colors.secondary,
  },
  title: {
    color: colors.primary,
    fontSize: 32,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textDark,
    fontSize: 15,
    marginTop: 8,
    lineHeight: 22,
  },
});
