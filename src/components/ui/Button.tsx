import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ActivityIndicator, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppTheme } from '../../theme/ThemeProvider';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'tertiary';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
  textStyle,
}) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const isButtonDisabled = disabled || loading;

  if (variant === 'primary') {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={isButtonDisabled}
        style={[styles.container, isButtonDisabled && styles.disabled, style]}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[theme.colors.primary, theme.colors.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          <View style={styles.content}>
            {loading ? (
              <ActivityIndicator color={theme.colors.onPrimary} size="small" />
            ) : (
              <>
                {icon && <View style={styles.iconContainer}>{icon}</View>}
                <Text style={[styles.text, styles.primaryText, textStyle]}>{title}</Text>
              </>
            )}
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  if (variant === 'secondary') {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={isButtonDisabled}
        style={[
          styles.container,
          styles.secondaryContainer,
          isButtonDisabled && styles.disabled,
          style,
        ]}
        activeOpacity={0.8}
      >
        <View style={styles.content}>
          {loading ? (
            <ActivityIndicator color={theme.colors.primary} size="small" />
          ) : (
            <>
              {icon && <View style={styles.iconContainer}>{icon}</View>}
              <Text style={[styles.text, styles.secondaryText, textStyle]}>{title}</Text>
            </>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  // Tertiary button
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isButtonDisabled}
      style={[styles.tertiaryContainer, isButtonDisabled && styles.disabled, style]}
      activeOpacity={0.8}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={theme.colors.primary} size="small" />
        ) : (
          <>
            {icon && <View style={styles.iconContainer}>{icon}</View>}
            <Text style={[styles.text, styles.tertiaryText, textStyle]}>{title}</Text>
          </>
        )}
      </View>
    </TouchableOpacity>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    height: 56,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
    width: '100%',
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryContainer: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: theme.isDark ? 'rgba(52, 211, 153, 0.35)' : 'rgba(16, 185, 129, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tertiaryContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: theme.spacing.unit,
  },
  text: {
    ...theme.typography.bodyLg,
    fontWeight: '600',
  },
  primaryText: {
    color: theme.colors.onPrimary,
  },
  secondaryText: {
    color: theme.colors.primary,
  },
  tertiaryText: {
    color: theme.colors.primary,
    fontSize: 14,
  },
  disabled: {
    opacity: 0.6,
  },
});
