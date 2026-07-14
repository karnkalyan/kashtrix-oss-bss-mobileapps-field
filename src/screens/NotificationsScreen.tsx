import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, View, FlatList, TouchableOpacity } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { MaterialIcons } from '@expo/vector-icons';
import { useAlert } from '../components/ui/AlertProvider';
import { apiRequest } from '../api/client';

interface NotificationsScreenProps {
  navigation: StackNavigationProp<HomeStackParamList, 'Notifications'>;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();
  const { showAlert } = useAlert();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const unreadPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    apiRequest<any[]>('/notifications')
      .then((items) => setNotifications(Array.isArray(items) ? items : []))
      .catch((error) => showAlert('Notifications Error', error instanceof Error ? error.message : 'Unable to load notifications.'))
      .finally(() => setLoading(false));

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(unreadPulse, { toValue: 1, duration: 900, useNativeDriver: false }),
        Animated.timing(unreadPulse, { toValue: 0, duration: 900, useNativeDriver: false }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [unreadPulse]);

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PUT' });
    } catch (error) {
      showAlert('Update Failed', error instanceof Error ? error.message : 'Unable to mark notifications read.');
      return;
    }
    setNotifications(notifications.map((item) => ({ ...item, read: true })));
    showAlert('Success', 'All notifications marked as read.');
  };

  const handleNotificationPress = async (id: string) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PUT' });
    } catch {
      // Keep the local read affordance responsive even if the backend already marked it.
    }
    setNotifications(
      notifications.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'payment':
        return { name: 'payments', color: '#10B981', bg: 'rgba(16, 185, 129, 0.1)' };
      case 'system':
        return { name: 'settings', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.1)' };
      case 'speed':
        return { name: 'speed', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)' };
      case 'support':
        return { name: 'support-agent', color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.1)' };
      default:
        return { name: 'notifications', color: '#6C797C', bg: 'rgba(108, 121, 124, 0.1)' };
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const iconConfig = getCategoryIcon(item.category);

    return (
      <Animated.View
        style={[
          styles.itemCard,
          !(item.read || item.isRead) && {
            borderColor: unreadPulse.interpolate({
              inputRange: [0, 1],
              outputRange: ['rgba(16, 185, 129, 0.22)', 'rgba(16, 185, 129, 0.8)'],
            }),
            shadowOpacity: unreadPulse.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.22] }),
            shadowRadius: unreadPulse.interpolate({ inputRange: [0, 1], outputRange: [8, 18] }),
          },
        ]}
      >
      <TouchableOpacity
        style={styles.itemPressable}
        activeOpacity={0.7}
        onPress={() => handleNotificationPress(item.id)}
      >
        <View style={[styles.iconWrapper, { backgroundColor: iconConfig.bg }]}>
          <MaterialIcons name={iconConfig.name as any} size={22} color={iconConfig.color} />
        </View>

        <View style={styles.textWrapper}>
          <View style={styles.itemHeader}>
            <Text style={[styles.itemTitle, !item.read && styles.itemTitleUnread]}>
              {item.title}
            </Text>
          </View>
          <Text style={styles.itemDescription}>{item.message || item.description}</Text>
          <Text style={styles.itemTime}>{item.createdAt ? new Date(item.createdAt).toLocaleString() : item.time}</Text>
        </View>
      </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <Header
        title="Notifications"
        showBack={true}
        onBackPress={() => navigation.goBack()}
        rightAction={
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={styles.markReadText}>Mark All Read</Text>
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialIcons name="notifications-none" size={64} color={theme.colors.outlineVariant} />
          <Text style={styles.emptyTitle}>No Notifications</Text>
          <Text style={styles.emptySubtitle}>We will notify you when something important happens.</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  markReadText: {
    ...theme.typography.bodySm,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: theme.spacing.containerPadding,
    paddingTop: 12,
    paddingBottom: 140,
    gap: 12,
  },
  itemCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.isDark ? theme.colors.outlineVariant : 'rgba(255, 255, 255, 0.4)',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 1,
  },
  itemPressable: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrapper: {
    flex: 1,
    gap: 4,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    ...theme.typography.bodyLg,
    fontSize: 14,
    color: theme.colors.textPrimary,
    fontWeight: '500',
  },
  itemTitleUnread: {
    fontWeight: '700',
  },
  itemDescription: {
    ...theme.typography.bodySm,
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  itemTime: {
    ...theme.typography.labelCaps,
    fontSize: 9,
    color: theme.colors.outline,
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    ...theme.typography.titleMd,
    color: theme.colors.textPrimary,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});
