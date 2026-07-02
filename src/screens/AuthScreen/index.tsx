import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { DiaryButton } from "../../components/atoms/DiaryButton";
import { MascotOwl } from "../../components/atoms/MascotOwl";
import { colors } from "../../theme/colors";
import { useAuthStore } from "../../store/useAuthStore";

export function AuthScreen() {
  const { login, register, biometricLogin, biometricAvailable } = useAuthStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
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
  };

  const handleBiometric = async () => {
    const ok = await biometricLogin();
    if (!ok) setError("Face ID verification failed");
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.inner}>
        <MascotOwl size={88} />
        <Text style={styles.title}>
          {mode === "login" ? "Welcome back." : "Join MyDiary."}
        </Text>
        <Text style={styles.subtitle}>
          {mode === "login"
            ? "Sign in to your diary."
            : "Create an account to start journaling."}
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

        <DiaryButton
          label={loading ? "" : (mode === "login" ? "Sign In" : "Create Account")}
          onPress={handleSubmit}
          style={styles.submitButton}
          icon={loading ? <ActivityIndicator color={colors.card} /> : undefined}
        />

        {biometricAvailable && mode === "login" ? (
          <DiaryButton
            label="Face ID"
            onPress={handleBiometric}
            variant="ghost"
            style={styles.biometricButton}
          />
        ) : null}

        <DiaryButton
          label={mode === "login" ? "Create an account" : "Already have an account? Sign in"}
          onPress={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
          }}
          variant="ghost"
          style={styles.switchButton}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.secondary,
  },
  inner: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  title: {
    color: colors.primary,
    fontSize: 32,
    fontWeight: "900",
    marginTop: 20,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 32,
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
  submitButton: {
    width: "100%",
    marginTop: 4,
  },
  biometricButton: {
    width: "100%",
    marginTop: 8,
  },
  switchButton: {
    width: "100%",
    marginTop: 8,
  },
});
