import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text, Animated } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { theme } from '../../theme/theme';

interface SpeedArcProps {
  value: number;
  maxValue?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const SpeedArc: React.FC<SpeedArcProps> = ({
  value,
  maxValue = 500,
  size = 176,
  strokeWidth = 12,
  label = 'Mbps',
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: value,
      duration: 1500,
      useNativeDriver: true, // Animating properties of SVG elements is fine
    }).start();
  }, [value]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Map progress to dashoffset
  const strokeDashoffset = animatedValue.interpolate({
    inputRange: [0, maxValue],
    outputRange: [circumference, 0],
    extrapolate: 'clamp',
  });

  const center = size / 2;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={styles.svg}
      >
        <Defs>
          <LinearGradient id="speedGradient" x1="0%" y1="100%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={theme.colors.primary} />
            <Stop offset="100%" stopColor={theme.colors.secondary} />
          </LinearGradient>
        </Defs>

        {/* Track Circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke={theme.colors.surfaceContainerHigh}
          strokeWidth={strokeWidth}
        />

        {/* Animated Progress Circle */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke="url(#speedGradient)"
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </Svg>

      {/* Speedometer Info overlay */}
      <View style={styles.textOverlay}>
        <Text style={styles.speedText}>{value.toFixed(0)}</Text>
        <Text style={styles.labelText}>{label}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  svg: {
    transform: [{ rotate: '-90deg' }],
  },
  textOverlay: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  speedText: {
    ...theme.typography.displayLg,
    fontSize: 40,
    color: theme.colors.textPrimary,
    lineHeight: 48,
    fontWeight: '700',
  },
  labelText: {
    ...theme.typography.labelCaps,
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
    fontWeight: '700',
  },
});
