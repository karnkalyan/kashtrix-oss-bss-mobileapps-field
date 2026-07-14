import React from 'react';
import { StyleSheet, Pressable, View, Animated, ViewStyle } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';

interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  style?: ViewStyle;
}

export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, style }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const switchAnim = React.useRef(new Animated.Value(checked ? 1 : 0)).current;

  React.useEffect(() => {
    Animated.timing(switchAnim, {
      toValue: checked ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [checked]);

  const toggleTranslateX = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 22],
  });

  const toggleBgColor = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.colors.surfaceContainerHighest, theme.colors.primary],
  });

  return (
    <Pressable onPress={() => onChange(!checked)} style={style}>
      <Animated.View style={[styles.track, { backgroundColor: toggleBgColor }]}>
        <Animated.View
          style={[
            styles.thumb,
            { transform: [{ translateX: toggleTranslateX }] },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  track: {
    width: 48,
    height: 28,
    borderRadius: theme.radius.full,
    paddingVertical: 2,
    justifyContent: 'center',
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.white,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
});
