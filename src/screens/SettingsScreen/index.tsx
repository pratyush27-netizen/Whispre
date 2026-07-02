import { StyleSheet, Text, View } from "react-native";
import { DiaryButton } from "../../components/atoms/DiaryButton";
import { colors } from "../../theme/colors";
import { useAuthStore } from "../../store/useAuthStore";

export function SettingsScreen() {
  const { user, logout } = useAuthStore();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      {user ? (
        <View style={styles.profile}>
          <Text style={styles.profileName}>{user.display_name || "User"}</Text>
          <Text style={styles.profileEmail}>{user.email}</Text>
        </View>
      ) : null}

      <View style={styles.spacer} />

      <DiaryButton
        label="Sign Out"
        onPress={logout}
        variant="ghost"
        style={styles.logoutButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.secondary,
    padding: 24,
  },
  title: {
    color: colors.primary,
    fontSize: 30,
    fontWeight: "800",
    marginBottom: 24,
  },
  profile: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 20,
    marginBottom: 24,
  },
  profileName: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: "700",
  },
  profileEmail: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 4,
  },
  spacer: {
    flex: 1,
  },
  logoutButton: {
    width: "100%",
    marginBottom: 24,
  },
});
