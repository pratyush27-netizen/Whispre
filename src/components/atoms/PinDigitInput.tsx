import { StyleSheet, TextInput, View } from "react-native";
import { colors } from "../../theme/colors";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
};

export function PinDigitInput({ value, onChangeText, placeholder }: Props) {
  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        maxLength={6}
        placeholder={placeholder}
        placeholderTextColor="rgba(51, 51, 51, 0.4)"
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  input: {
    fontSize: 20,
    letterSpacing: 8,
    color: colors.textDark,
  },
});
