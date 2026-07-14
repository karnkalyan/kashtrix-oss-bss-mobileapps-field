import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, ViewStyle } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../theme/ThemeProvider';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  showNotification?: boolean;
  hasNotificationBadge?: boolean;
  onNotificationPress?: () => void;
  showProfilePic?: boolean;
  profilePicUrl?: string;
  rightAction?: React.ReactNode;
  style?: ViewStyle;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  showNotification = false,
  hasNotificationBadge = false,
  onNotificationPress,
  showProfilePic = false,
  profilePicUrl,
  rightAction,
  style,
}) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 12) }, style]}>
      <View style={styles.content}>
        {showBack ? (
          <TouchableOpacity onPress={onBackPress} style={styles.backButton} activeOpacity={0.7}>
            <MaterialIcons name="arrow-back-ios" size={20} color={theme.colors.primary} />
          </TouchableOpacity>
        ) : showProfilePic ? (
          <View style={styles.profileWrapper}>
            {profilePicUrl ? (
              <Image source={{ uri: profilePicUrl }} style={styles.profilePic} />
            ) : (
              <View style={styles.profileFallback}>
                <MaterialIcons name="person" size={24} color={theme.colors.primary} />
              </View>
            )}
          </View>
        ) : null}

        <View style={styles.textContainer}>
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          <Text style={[styles.title, showBack && styles.titleWithBack]}>{title}</Text>
        </View>

        <View style={styles.rightContainer}>
          {rightAction ? (
            rightAction
          ) : showNotification ? (
            <TouchableOpacity
              onPress={onNotificationPress}
              style={styles.iconButton}
              activeOpacity={0.7}
            >
              <MaterialIcons name="notifications" size={26} color={theme.colors.primary} />
              {hasNotificationBadge && <View style={styles.badge} />}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    backgroundColor: theme.isDark ? 'rgba(26, 30, 34, 0.78)' : 'rgba(248, 249, 250, 0.78)',
    paddingHorizontal: theme.spacing.containerPadding,
    paddingBottom: 12,
    zIndex: 50,
    borderBottomWidth: 1,
    borderBottomColor: theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.35)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
  },
  profileWrapper: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(16, 185, 129, 0.2)',
    marginRight: 12,
  },
  profilePic: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  profileFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primaryContainer,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    ...theme.typography.titleMd,
    fontSize: 18,
    color: theme.colors.textPrimary,
  },
  titleWithBack: {
    fontWeight: '700',
  },
  subtitle: {
    ...theme.typography.bodySm,
    color: theme.colors.primary,
    fontWeight: '500',
    lineHeight: 16,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 40,
  },
  iconButton: {
    position: 'relative',
    padding: 6,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.error,
  },
});
