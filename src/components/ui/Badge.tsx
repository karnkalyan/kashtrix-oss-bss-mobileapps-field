import React from 'react';
import { StyleSheet, Text, View, ViewStyle, TextStyle } from 'react-native';
import { theme } from '../../theme/theme';

export type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'primary' | 'outline';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  style,
  textStyle,
}) => {
  const getBadgeStyles = () => {
    switch (variant) {
      case 'success':
        return {
          container: styles.successContainer,
          text: styles.successText,
        };
      case 'warning':
        return {
          container: styles.warningContainer,
          text: styles.warningText,
        };
      case 'error':
        return {
          container: styles.errorContainer,
          text: styles.errorText,
        };
      case 'info':
        return {
          container: styles.infoContainer,
          text: styles.infoText,
        };
      case 'outline':
        return {
          container: styles.outlineContainer,
          text: styles.outlineText,
        };
      case 'primary':
      default:
        return {
          container: styles.primaryContainer,
          text: styles.primaryText,
        };
    }
  };

  const currentStyles = getBadgeStyles();

  return (
    <View style={[styles.container, currentStyles.container, style]}>
      <Text style={[styles.text, currentStyles.text, textStyle]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    ...theme.typography.labelCaps,
    fontSize: 10,
    fontWeight: '700',
  },
  primaryContainer: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  primaryText: {
    color: theme.colors.primary,
  },
  successContainer: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  successText: {
    color: theme.colors.primary,
  },
  warningContainer: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)', // Amber 500
  },
  warningText: {
    color: '#D97706', // Amber 600
  },
  errorContainer: {
    backgroundColor: '#FEE2E2', // Red 100
  },
  errorText: {
    color: theme.colors.error,
  },
  infoContainer: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)', // Blue 100
  },
  infoText: {
    color: '#2563EB', // Blue 600
  },
  outlineContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  outlineText: {
    color: theme.colors.white,
  },
});
