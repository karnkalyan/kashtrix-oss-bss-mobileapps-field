import React, { useState, useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { CompositeNavigationProp, useFocusEffect } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList, AppTabParamList, TicketsStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { apiRequest, formatDate } from '../api/client';

type TicketsScreenNavigationProp = CompositeNavigationProp<
  StackNavigationProp<TicketsStackParamList, 'TicketsScreen'>,
  CompositeNavigationProp<
    BottomTabNavigationProp<AppTabParamList>,
    StackNavigationProp<RootStackParamList>
  >
>;

interface TicketsScreenProps {
  navigation: TicketsScreenNavigationProp;
}

export const TicketsScreen: React.FC<TicketsScreenProps> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();

  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('open');

  const fetchTickets = useCallback(async () => {
    try {
      const response = await apiRequest<{ data: any[] }>('/tickets?limit=100');
      setTickets(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      console.error('Failed to load tickets', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchTickets();
    }, [fetchTickets])
  );

  const filteredTickets = tickets.filter((ticket) => {
    // Filter by status
    const status = String(ticket.status || '').toUpperCase();
    const isOpen = ['OPEN', 'IN_PROGRESS', 'PENDING'].includes(status);
    const isClosed = ['CLOSED', 'RESOLVED'].includes(status);
    
    let matchesStatus = true;
    if (statusFilter === 'open') {
      matchesStatus = isOpen;
    } else if (statusFilter === 'closed') {
      matchesStatus = isClosed;
    }

    // Filter by search query
    const titleMatch = String(ticket.title || '').toLowerCase().includes(search.toLowerCase());
    const descMatch = String(ticket.description || '').toLowerCase().includes(search.toLowerCase());
    const ticketNoMatch = String(ticket.ticketNumber || '').toLowerCase().includes(search.toLowerCase());
    const contactNameMatch = String(ticket.contactName || '').toLowerCase().includes(search.toLowerCase());

    return matchesStatus && (titleMatch || descMatch || ticketNoMatch || contactNameMatch);
  });

  const getStatusColor = (status: string) => {
    switch (String(status || '').toUpperCase()) {
      case 'OPEN':
        return '#3B82F6';
      case 'IN_PROGRESS':
        return '#F59E0B';
      case 'RESOLVED':
      case 'CLOSED':
        return '#10B981';
      default:
        return '#9CA3AF';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (String(priority || '').toUpperCase()) {
      case 'HIGH':
      case 'URGENT':
        return theme.colors.error;
      case 'MEDIUM':
        return '#F59E0B';
      default:
        return theme.colors.primary;
    }
  };

  const renderTicketItem = ({ item }: { item: any }) => {
    const statusColor = getStatusColor(item.status);
    const priorityColor = getPriorityColor(item.priority);

    // The API returns a flattened `subject` object with firstName, lastName, phoneNumber, address
    const subject = item.subject;
    const clientName = subject
      ? `${subject.firstName || ''} ${subject.lastName || ''}`.trim() || item.contactName || 'N/A'
      : item.contactName || 'N/A';
    const clientPhone = subject?.phoneNumber || item.contactPhone || '';
    const clientId = subject?.uniqueId || '';

    // Format time
    const formatTimeDisplay = (dateStr: string) => {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return isToday ? `Today ${time}` : `${formatDate(dateStr)} ${time}`;
    };

    return (
      <TouchableOpacity
        style={styles.ticketCard}
        onPress={() => navigation.navigate('TicketDetails', { ticketId: String(item.id), ticketNumber: item.ticketNumber })}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.ticketNo}>{item.ticketNumber || `Ticket #${item.id}`}</Text>
          <View style={[styles.badge, { backgroundColor: getPriorityColor(item.priority) + '15' }]}>
            <Text style={[styles.badgeText, { color: priorityColor }]}>{item.priority}</Text>
          </View>
        </View>

        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.description} numberOfLines={2}>{item.description}</Text>

        <View style={styles.divider} />

        {/* Client Info */}
        <View style={styles.cardFooter}>
          <View style={{ flex: 1 }}>
            <View style={styles.clientRow}>
              <MaterialIcons name="person" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.clientName} numberOfLines={1}>
                {clientName} {clientId ? `(${clientId})` : ''}
              </Text>
            </View>
            {!!clientPhone && (
              <View style={[styles.clientRow, { marginTop: 4 }]}>
                <MaterialIcons name="phone" size={14} color={theme.colors.primary} />
                <Text style={[styles.clientName, { color: theme.colors.primary, fontWeight: '600', fontSize: 11 }]}>{clientPhone}</Text>
              </View>
            )}
            {/* Time */}
            <View style={[styles.clientRow, { marginTop: 4 }]}>
              <MaterialIcons name="access-time" size={14} color={theme.colors.textSecondary} />
              <Text style={{ fontSize: 10, color: theme.colors.textSecondary, marginLeft: 4 }}>
                {formatTimeDisplay(item.createdAt)}
              </Text>
              {item._count?.comments > 0 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 10 }}>
                  <MaterialIcons name="chat-bubble-outline" size={12} color={theme.colors.textSecondary} />
                  <Text style={{ fontSize: 10, color: theme.colors.textSecondary, marginLeft: 2 }}>{item._count.comments}</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>{item.status}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Header title="Assigned Tickets" showNotification={false} />

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {(['all', 'open', 'closed'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, statusFilter === tab && styles.tabActive]}
            onPress={() => setStatusFilter(tab)}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, statusFilter === tab && styles.tabTextActive]}>
              {tab === 'all' ? 'All' : tab === 'open' ? 'Open' : 'Closed'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <MaterialIcons name="search" size={20} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
        <TextInput
          placeholder="Search ticket no, title, contact..."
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

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={filteredTickets}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderTicketItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialIcons name="confirmation-number" size={50} color={theme.colors.textSecondary} />
              <Text style={styles.emptyText}>No tickets found.</Text>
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
    textTransform: 'capitalize',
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
  ticketCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ticketNo: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.divider,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  clientName: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    marginLeft: 6,
    fontWeight: '600',
  },
  statusRow: {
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
    fontSize: 12,
    fontWeight: '700',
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
});
