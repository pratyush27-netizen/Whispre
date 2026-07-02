import { StyleSheet, Text, TextProps } from "react-native";
import { colors } from "../../theme/colors";

type Props = TextProps & {
  variant?: "title" | "body" | "label";
};

export function DiaryText({ variant = "body", style, ...props }: Props) {
  const variantStyles = {
    title: styles.title,
    body: styles.body,
    label: styles.label,
  };

  return (
    <Text style={[styles.base, variantStyles[variant], style]} {...props} />
  );
}

const styles = StyleSheet.create({
  base: {
    color: colors.textDark,
    fontFamily: "System",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.primary,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
