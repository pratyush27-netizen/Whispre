import { useEffect, useMemo, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { colors } from "../../theme/colors";

type Props = {
  isActive: boolean;
};

export function WaveformDisplay({ isActive }: Props) {
  const [animation] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!isActive) {
      animation.stopAnimation();
      animation.setValue(0);
      return;
    }

    Animated.loop(
      Animated.sequence([
        Animated.timing(animation, {
          toValue: 1,
          duration: 700,
          useNativeDriver: false,
        }),
        Animated.timing(animation, {
          toValue: 0,
          duration: 700,
          useNativeDriver: false,
        }),
      ]),
    ).start();
  }, [animation, isActive]);

  const bars = useMemo(
    () =>
      [0.4, 0.75, 0.55, 0.9, 0.35].map((value, index) => ({
        value,
        key: index,
      })),
    [],
  );

  return (
    <View style={styles.container}>
      {bars.map((bar) => {
        const height = animation.interpolate({
          inputRange: [0, 1],
          outputRange: [bar.value * 40, bar.value * 90],
        });
        return <Animated.View key={bar.key} style={[styles.bar, { height }]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    width: "100%",
    height: 120,
    paddingHorizontal: 16,
    backgroundColor: "#043a65",
    borderRadius: 28,
  },
  bar: {
    width: 12,
    borderRadius: 8,
    backgroundColor: colors.secondary,
  },
});
