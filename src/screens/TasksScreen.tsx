import React, { useState, useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, FlatList, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { CompositeNavigationProp, useFocusEffect } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList, AppTabParamList, TasksStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { apiRequest, formatDate } from '../api/client';

type TasksScreenNavigationProp = CompositeNavigationProp<
  StackNavigationProp<TasksStackParamList, 'TasksScreen'>,
  CompositeNavigationProp<
    BottomTabNavigationProp<AppTabParamList>,
    StackNavigationProp<RootStackParamList>
  >
>;

interface TasksScreenProps {
  navigation: TasksScreenNavigationProp;
}

export const TasksScreen: React.FC<TasksScreenProps> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();

  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'open' | 'completed' | 'timeline'>('open');

  const fetchTasks = useCallback(async () => {
    try {
      const response = await apiRequest<any[]>('/tasks');
      setTasks(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error('Failed to load tasks', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchTasks();
    }, [fetchTasks])
  );

  const filteredTasks = tasks.filter((task) => {
    // Filter by tab status
    if (activeTab === 'timeline') return true; // timeline has its own scheduler logic
    const isOpen = ['PENDING', 'IN_PROGRESS'].includes(task.status);
    const isCompleted = task.status === 'COMPLETED';
    const matchesTab = activeTab === 'open' ? isOpen : isCompleted;

    // Filter by search query
    const titleMatch = String(task.title || '').toLowerCase().includes(search.toLowerCase());
    const ticketMatch = String(task.ticket?.ticketNumber || '').toLowerCase().includes(search.toLowerCase());
    const customerMatch = String(task.customer?.customerUniqueId || '').toLowerCase().includes(search.toLowerCase());
    const leadNameMatch = `${task.customer?.lead?.firstName || ''} ${task.customer?.lead?.lastName || ''}`.toLowerCase().includes(search.toLowerCase());

    return matchesTab && (titleMatch || ticketMatch || customerMatch || leadNameMatch);
  });

  // Resolve client info from the task data chain
  const resolveClient = (t: any) => {
    if (!t) return { name: 'N/A', phone: null, address: null, customerId: null };
    if (t?.customer?.lead) {
      return {
        name: `${t.customer.lead.firstName || ''} ${t.customer.lead.lastName || ''}`.trim(),
        phone: t.customer.lead.phoneNumber,
        address: t.customer.lead.address || t.customer.lead.street,
        customerId: t.customer.customerUniqueId,
      };
    }
    if (t?.ticket?.customer?.lead) {
      return {
        name: `${t.ticket.customer.lead.firstName || ''} ${t.ticket.customer.lead.lastName || ''}`.trim(),
        phone: t.ticket.customer.lead.phoneNumber,
        address: t.ticket.customer.lead.address || t.ticket.customer.lead.street,
        customerId: t.ticket.customer.customerUniqueId,
      };
    }
    if (t?.ticket?.lead) {
      return {
        name: `${t.ticket.lead.firstName || ''} ${t.ticket.lead.lastName || ''}`.trim(),
        phone: t.ticket.lead.phoneNumber,
        address: t.ticket.lead.address || t.ticket.lead.street,
        customerId: null,
      };
    }
    return { name: 'N/A', phone: null, address: null, customerId: null };
  };

  // 24-hour timeline slots
  const HOURS_SLOTS = Array.from({ length: 24 }, (_, i) => i);

  const formatHourLabel = (hour: number) => {
    const ampm = hour >= 12 ? 'PM' : 'AM';
    let displayHour = hour % 12;
    if (displayHour === 0) displayHour = 12;
    return `${displayHour}:00 ${ampm}`;
  };

  const formatTimeRange = (startStr: string, endStr: string, durationMins?: number) => {
    if (!startStr) return '';
    const start = new Date(startStr);
    const startTimeStr = start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    let endTimeStr = '';
    if (endStr) {
      const end = new Date(endStr);
      endTimeStr = end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      const duration = durationMins || 60;
      const end = new Date(start.getTime() + duration * 60 * 1000);
      endTimeStr = end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return `${startTimeStr} - ${endTimeStr}`;
  };

  const getHourSlotTasks = (hour: number) => {
    return tasks.filter(t => {
      if (!t.startTime) return false;
      const d = new Date(t.startTime);
      const isToday = d.toDateString() === new Date().toDateString();
      return isToday && d.getHours() === hour;
    });
  };

  const renderTaskItem = ({ item }: { item: any }) => {
    const isHigh = item.priority === 'HIGH';
    const client = resolveClient(item);

    // Format time display
    const formatTimeOnly = (dateStr: string) => {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    
    return (
      <View style={styles.timelineRow}>
        {/* Timeline Line & Node */}
        <View style={styles.timelineLeftTrack}>
          <View style={styles.verticalLine} />
          <View style={[styles.timelineNode, { backgroundColor: item.status === 'IN_PROGRESS' ? '#F59E0B' : item.status === 'COMPLETED' ? '#10B981' : '#3B82F6' }]} />
        </View>

        {/* Task Details Card */}
        <TouchableOpacity
          style={styles.taskItem}
          onPress={() => navigation.navigate('TaskDetails', { taskId: item.id })}
          activeOpacity={0.7}
        >
          <View style={styles.taskHeader}>
            <View style={styles.titleWrapper}>
              <Text style={styles.taskTitle}>{item.title}</Text>
              <Text style={styles.taskSubtitle}>
                {item.ticket?.ticketNumber ? `Ticket ${item.ticket.ticketNumber}` : `Task #${item.id}`}
              </Text>
            </View>
            <View style={[styles.priorityBadge, { backgroundColor: isHigh ? theme.colors.errorContainer : theme.colors.primaryContainer }]}>
              <Text style={[styles.priorityText, { color: isHigh ? theme.colors.error : theme.colors.primary }]}>
                {item.priority}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Client Info */}
          <View style={styles.taskInfoRow}>
            <MaterialIcons name="person" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.infoText}>
              {client.name || 'N/A'} {client.customerId ? `(${client.customerId})` : ''}
            </Text>
          </View>

          {/* Phone */}
          {client.phone && (
            <View style={styles.taskInfoRow}>
              <MaterialIcons name="phone" size={16} color={theme.colors.primary} />
              <Text style={[styles.infoText, { color: theme.colors.primary, fontWeight: '600' }]}>{client.phone}</Text>
            </View>
          )}

          {/* Location */}
          <View style={styles.taskInfoRow}>
            <MaterialIcons name="location-on" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.infoText} numberOfLines={1}>
              {client.address || 'Location not provided'}
            </Text>
          </View>

          <View style={styles.taskFooter}>
            <View>
              <Text style={styles.dateText}>Created: {formatDate(item.createdAt)}</Text>
              {item.startTime && (
                <Text style={[styles.dateText, { color: theme.colors.primary, fontWeight: '600' }]}>
                  Scheduled: {formatDate(item.startTime)} {formatTimeOnly(item.startTime)}
                </Text>
              )}
            </View>
            <View style={styles.statusBadge}>
              <Text style={[styles.statusText, { color: item.status === 'IN_PROGRESS' ? '#F59E0B' : item.status === 'COMPLETED' ? '#10B981' : theme.colors.textSecondary }]}>
                {item.status}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header title="My Tasks" showNotification={false} />

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'open' && styles.tabActive]}
          onPress={() => setActiveTab('open')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, activeTab === 'open' && styles.tabTextActive]}>Open</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'completed' && styles.tabActive]}
          onPress={() => setActiveTab('completed')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, activeTab === 'completed' && styles.tabTextActive]}>Completed</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'timeline' && styles.tabActive]}
          onPress={() => setActiveTab('timeline')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, activeTab === 'timeline' && styles.tabTextActive]}>Timeline</Text>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      {activeTab !== 'timeline' && (
        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={20} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            placeholder="Search task, ticket, customer name..."
            placeholderTextColor={theme.colors.textSecondary}
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <MaterialIcons name="close" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      ) : activeTab === 'timeline' ? (
        <ScrollView contentContainerStyle={styles.timelineScroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.timelineDateHeader}>Today's 24-Hour Schedule Timeline</Text>
          {HOURS_SLOTS.map((hour) => {
            const slotTasks = getHourSlotTasks(hour);
            const timeLabel = formatHourLabel(hour);

            return (
              <View key={hour} style={styles.schedulerRow}>
                <View style={styles.schedulerTimeCol}>
                  <Text style={styles.schedulerTimeText}>{timeLabel}</Text>
                </View>
                <View style={styles.timelineLeftTrack}>
                  <View style={styles.verticalLine} />
                  <View style={[styles.timelineNode, { 
                    backgroundColor: slotTasks.length > 0 
                      ? (slotTasks[0].status === 'COMPLETED' ? '#10B981' : slotTasks[0].status === 'IN_PROGRESS' ? '#F59E0B' : '#3B82F6')
                      : theme.colors.divider,
                    top: 14 
                  }]} />
                </View>
                <View style={styles.schedulerSlotCol}>
                  {slotTasks.length > 0 ? (
                    slotTasks.map((t: any) => {
                      const client = resolveClient(t);
                      const clientName = client.name || 'N/A';
                      const taskDuration = t.duration ? `${t.duration} mins` : '1 hr';
                      return (
                        <TouchableOpacity
                          key={t.id}
                          style={[
                            styles.schedulerTaskCard,
                            t.status === 'COMPLETED' ? styles.schedulerTaskCompleted : styles.schedulerTaskOpen
                          ]}
                          onPress={() => navigation.navigate('TaskDetails', { taskId: t.id })}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.schedulerTaskTitle}>{t.title}</Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                            <MaterialIcons name="person" size={12} color={theme.colors.textSecondary} />
                            <Text style={styles.schedulerTaskMeta}>{clientName}</Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 4 }}>
                            <MaterialIcons name="access-time" size={12} color={theme.colors.primary} />
                            <Text style={[styles.schedulerTaskMeta, { color: theme.colors.primary, fontWeight: '700' }]}>
                              {formatTimeRange(t.startTime, t.endTime || '', t.duration)} ({taskDuration})
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <View style={styles.schedulerEmptySlot}>
                      <View style={styles.schedulerDottedLine} />
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <FlatList
          data={filteredTasks}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderTaskItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialIcons name="assignment-turned-in" size={50} color={theme.colors.textSecondary} />
              <Text style={styles.emptyText}>No tasks found.</Text>
            </View>
          }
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: theme.spacing.containerPadding,
    backgroundColor: theme.colors.surfaceContainerLow,
    borderRadius: theme.radius.md,
    padding: 4,
    marginTop: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: theme.radius.sm,
  },
  tabActive: {
    backgroundColor: theme.colors.surface,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  tabTextActive: {
    color: theme.colors.primary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: theme.spacing.containerPadding,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginTop: 12,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textPrimary,
    paddingVertical: 0,
  },
  listContent: {
    paddingHorizontal: theme.spacing.containerPadding,
    paddingTop: 8,
    paddingBottom: 100,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  timelineLeftTrack: {
    width: 24,
    alignItems: 'center',
    marginRight: 8,
    position: 'relative',
  },
  verticalLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: theme.colors.divider,
  },
  timelineNode: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
    borderColor: theme.colors.surface,
    position: 'absolute',
    top: 24,
    zIndex: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  taskItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 16,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWrapper: {
    flex: 1,
    marginRight: 12,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  taskSubtitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.sm,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.divider,
    marginVertical: 12,
  },
  taskInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    marginLeft: 8,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  dateText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 12,
  },
  timelineScroll: {
    paddingHorizontal: theme.spacing.containerPadding,
    paddingTop: 16,
    paddingBottom: 120,
  },
  timelineDateHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.primary,
    marginBottom: 16,
    textAlign: 'center',
  },
  schedulerRow: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'stretch',
  },
  schedulerTimeCol: {
    width: 80,
    justifyContent: 'center',
    paddingRight: 8,
    borderRightWidth: 1,
    borderRightColor: theme.colors.divider,
  },
  schedulerTimeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    textAlign: 'right',
  },
  schedulerSlotCol: {
    flex: 1,
    paddingLeft: 12,
    justifyContent: 'center',
  },
  schedulerTaskCard: {
    borderRadius: theme.radius.md,
    padding: 10,
    borderWidth: 1,
    marginBottom: 6,
  },
  schedulerTaskOpen: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  schedulerTaskCompleted: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  schedulerTaskTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  schedulerTaskMeta: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  schedulerEmptySlot: {
    height: 40,
    justifyContent: 'center',
  },
  schedulerDottedLine: {
    height: 1,
    borderStyle: 'dashed',
    borderWidth: 0.5,
    borderColor: theme.colors.divider,
  },
});
