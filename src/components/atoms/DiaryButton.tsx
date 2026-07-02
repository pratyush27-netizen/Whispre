import { ReactNode } from "react";
import { StyleSheet, Text, ViewStyle } from "react-native";
import { AnimatedPressable } from "./AnimatedPressable";
import { colors } from "../../theme/colors";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "ghost";
  icon?: ReactNode;
  style?: ViewStyle;
};

export function DiaryButton({
  label,
  onPress,
  variant = "primary",
  icon,
  style,
}: Props) {
  return (
    <AnimatedPressable
      style={[
        styles.button,
        variant === "ghost" ? styles.ghost : styles.primary,
        style,
      ]}
      onPress={onPress}
    >
      {icon}
      <Text style={[styles.label, variant === "ghost" && styles.ghostLabel]}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: colors.accent,
  },
  ghost: {
    backgroundColor: "#0A254012",
  },
  label: {
    color: colors.card,
    fontWeight: "700",
    fontSize: 15,
  },
  ghostLabel: {
    color: colors.primary,
  },
});
