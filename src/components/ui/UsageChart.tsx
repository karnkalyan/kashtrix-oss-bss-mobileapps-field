import React from 'react';
import { StyleSheet, View, Text, ViewStyle, LayoutChangeEvent } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { theme } from '../../theme/theme';

interface UsageChartProps {
  data: number[];
  labels: string[];
  height?: number;
  style?: ViewStyle;
}

export const UsageChart: React.FC<UsageChartProps> = ({
  data,
  labels,
  height = 150,
  style,
}) => {
  const [width, setWidth] = React.useState(300);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width: layoutWidth } = event.nativeEvent.layout;
    if (layoutWidth > 0) {
      setWidth(layoutWidth);
    }
  };

  // Generate SVG Path
  const paddingX = 16;
  const paddingY = 20;
  const chartHeight = height - paddingY * 2;
  const chartWidth = width - paddingX * 2;

  const maxValue = Math.max(...data, 10);
  const stepX = data.length > 1 ? chartWidth / (data.length - 1) : chartWidth;

  const points = data.map((val, index) => {
    const x = paddingX + index * stepX;
    // Invert Y because SVG coordinates start from top-left
    const y = paddingY + chartHeight - (val / maxValue) * chartHeight;
    return { x, y };
  });

  // Build the line path
  let linePath = '';
  let areaPath = '';

  if (points.length > 0) {
    // Start of path
    linePath = `M ${points[0].x} ${points[0].y}`;

    // Generate smooth line using Bezier curve control points or straight lines
    for (let i = 1; i < points.length; i++) {
      linePath += ` L ${points[i].x} ${points[i].y}`;
    }

    // Build the closed area path
    areaPath = `${linePath} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;
  }

  // Highlight the peak point (highest value)
  const peakIndex = data.indexOf(Math.max(...data));
  const peakPoint = points[peakIndex];

  return (
    <View style={[styles.container, style]} onLayout={onLayout}>
      <View style={{ height }}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={theme.colors.primary} stopOpacity={0.25} />
              <Stop offset="100%" stopColor={theme.colors.primary} stopOpacity={0.0} />
            </LinearGradient>
          </Defs>

          {/* Area under the line */}
          {areaPath !== '' && <Path d={areaPath} fill="url(#areaGrad)" />}

          {/* Main Line */}
          {linePath !== '' && (
            <Path
              d={linePath}
              fill="none"
              stroke={theme.colors.primary}
              strokeWidth={3}
              strokeLinecap="round"
            />
          )}

          {/* Peak Indicator Dot */}
          {peakPoint && (
            <>
              <Circle
                cx={peakPoint.x}
                cy={peakPoint.y}
                r={10}
                fill={theme.colors.primary}
                fillOpacity={0.15}
              />
              <Circle
                cx={peakPoint.x}
                cy={peakPoint.y}
                r={5}
                fill={theme.colors.primary}
              />
            </>
          )}
        </Svg>
      </View>

      {/* X Axis Labels */}
      <View style={styles.labelsContainer}>
        {labels.map((label, index) => (
          <Text key={index} style={styles.labelText}>
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginTop: 8,
  },
  labelText: {
    ...theme.typography.labelCaps,
    fontSize: 9,
    color: theme.colors.outline,
  },
});
