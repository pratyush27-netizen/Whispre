import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { AnimatedPressable } from "../../components/atoms/AnimatedPressable";
import { DiaryButton } from "../../components/atoms/DiaryButton";
import { MascotOwl } from "../../components/atoms/MascotOwl";
import { analyticsService, type AnalyticsSummary } from "../../services/AnalyticsService";
import { colors } from "../../theme/colors";
import { useAuthStore } from "../../store/useAuthStore";

export function AccountScreen() {
  const { token, user, login, register, logout, biometricLogin, biometricAvailable } =
    useAuthStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  useEffect(() => {
    if (token && user) {
      setAnalyticsLoading(true);
      analyticsService.getSummary().then(setAnalytics).catch(() => {}).finally(() => setAnalyticsLoading(false));
    }
  }, [token, user]);

  if (token && user) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <MascotOwl size={72} />
          <Text style={styles.title}>Account</Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user.display_name || user.email)[0].toUpperCase()}
            </Text>
          </View>
          <Text style={styles.profileName}>{user.display_name || "User"}</Text>
          <Text style={styles.profileEmail}>{user.email}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Logged in</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Analytics</Text>
        </View>

        {analyticsLoading ? (
          <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />
        ) : analytics ? (
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{analytics.total_entries}</Text>
              <Text style={styles.statLabel}>Total Entries</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{analytics.entries_this_week}</Text>
              <Text style={styles.statLabel}>This Week</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{analytics.total_searches}</Text>
              <Text style={styles.statLabel}>Searches</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{analytics.searches_this_week}</Text>
              <Text style={styles.statLabel}>Searches/Week</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, analytics.failed_searches > 0 && { color: colors.recording }]}>
                {analytics.failed_searches}
              </Text>
              <Text style={styles.statLabel}>Failed</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {analytics.avg_latency_ms != null ? `${analytics.avg_latency_ms}ms` : "—"}
              </Text>
              <Text style={styles.statLabel}>Avg Latency</Text>
            </View>
          </View>
        ) : null}

        <View style={{ marginTop: 32 }}>
          <DiaryButton
            label="Sign Out"
            onPress={logout}
            variant="ghost"
            style={styles.logoutButton}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.authInner}>
        <MascotOwl size={80} />
        <Text style={styles.authTitle}>
          {mode === "login" ? "Welcome back." : "Join MyDiary."}
        </Text>
        <Text style={styles.authSubtitle}>
          {mode === "login"
            ? "Sign in to see your entries."
            : "Create an account to save your diary."}
        </Text>

        {mode === "register" && (
          <TextInput
            style={styles.input}
            placeholder="Your name"
            placeholderTextColor={colors.muted}
            value={displayName}
            onChangeText={setDisplayName}
            autoCapitalize="words"
            autoCorrect={false}
          />
        )}
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.muted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={colors.muted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={mode === "login" ? "password" : "new-password"}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <AnimatedPressable
          style={[styles.primaryButton, loading && { opacity: 0.6 }]}
          onPress={async () => {
            setError("");
            if (!email.trim() || !password.trim()) {
              setError("Email and password are required");
              return;
            }
            if (mode === "register" && !displayName.trim()) {
              setError("Please enter your name");
              return;
            }
            setLoading(true);
            try {
              if (mode === "login") {
                await login(email.trim(), password);
              } else {
                await register(email.trim(), password, displayName.trim());
              }
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : "Something went wrong");
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? (
            <ActivityIndicator color={colors.card} />
          ) : (
            <Text style={styles.primaryButtonText}>
              {mode === "login" ? "Sign In" : "Create Account"}
            </Text>
          )}
        </AnimatedPressable>

        {biometricAvailable && mode === "login" ? (
          <DiaryButton
            label="Face ID"
            onPress={async () => {
              const ok = await biometricLogin();
              if (!ok) setError("Face ID verification failed");
            }}
            variant="ghost"
            style={styles.secondaryButton}
          />
        ) : null}

        <DiaryButton
          label={
            mode === "login"
              ? "Create an account"
              : "Already have an account? Sign in"
          }
          onPress={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
          }}
          variant="ghost"
          style={styles.secondaryButton}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.secondary,
    padding: 24,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 24,
  },
  title: {
    color: colors.primary,
    fontSize: 32,
    fontWeight: "900",
  },
  profileCard: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  avatarText: {
    color: colors.card,
    fontSize: 28,
    fontWeight: "800",
  },
  profileName: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
  },
  profileEmail: {
    color: colors.muted,
    fontSize: 14,
    marginBottom: 12,
  },
  badge: {
    backgroundColor: "#008FB222",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  badgeText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "700",
  },
  sectionHeader: {
    marginTop: 28,
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: "800",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  statCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    minWidth: "30%",
    flex: 1,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: "800",
  },
  statLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 4,
    textAlign: "center",
  },
  logoutButton: {
    width: "100%",
  },
  authInner: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  authTitle: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: "900",
    marginTop: 16,
  },
  authSubtitle: {
    color: colors.muted,
    fontSize: 15,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 28,
    lineHeight: 22,
  },
  input: {
    width: "100%",
    backgroundColor: colors.card,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.primary,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  error: {
    color: colors.recording,
    fontSize: 13,
    marginBottom: 12,
    textAlign: "center",
  },
  primaryButton: {
    width: "100%",
    borderRadius: 18,
    paddingVertical: 14,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryButtonText: {
    color: colors.card,
    fontWeight: "700",
    fontSize: 15,
  },
  secondaryButton: {
    width: "100%",
    marginTop: 8,
  },
});
