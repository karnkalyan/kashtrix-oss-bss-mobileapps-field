import React, { useState, useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { CompositeNavigationProp, useFocusEffect } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';
import { RootStackParamList, AppTabParamList, LeadsStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { apiRequest, formatDate } from '../api/client';

type LeadsScreenNavigationProp = CompositeNavigationProp<
  StackNavigationProp<LeadsStackParamList, 'LeadsScreen'>,
  CompositeNavigationProp<
    BottomTabNavigationProp<AppTabParamList>,
    StackNavigationProp<RootStackParamList>
  >
>;

interface LeadsScreenProps {
  navigation: LeadsScreenNavigationProp;
}

export const LeadsScreen: React.FC<LeadsScreenProps> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);

  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'contacted' | 'converted'>('all');

  const fetchLeads = useCallback(async () => {
    try {
      const response = await apiRequest<any>('/leads?limit=100');
      // Support paginated or array response
      const items = Array.isArray(response) ? response : (response?.data || []);
      setLeads(items);
    } catch (error) {
      console.error('Failed to load leads', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchLeads();
    }, [fetchLeads])
  );

  const filteredLeads = leads.filter((lead) => {
    // Filter by status
    const status = String(lead.status || '').toLowerCase();
    let matchesStatus = true;
    if (statusFilter === 'new') {
      matchesStatus = status === 'new' || status === 'assigned';
    } else if (statusFilter === 'contacted') {
      matchesStatus = ['contacted', 'follow-up', 'followup', 'interested'].includes(status);
    } else if (statusFilter === 'converted') {
      matchesStatus = status === 'converted';
    }

    // Filter by search
    const nameMatch = `${lead.firstName || ''} ${lead.lastName || ''}`.toLowerCase().includes(search.toLowerCase());
    const phoneMatch = String(lead.phoneNumber || '').includes(search);
    const emailMatch = String(lead.email || '').toLowerCase().includes(search.toLowerCase());
    const addressMatch = String(lead.address || '').toLowerCase().includes(search.toLowerCase());

    return matchesStatus && (nameMatch || phoneMatch || emailMatch || addressMatch);
  });

  const getStatusColor = (status: string) => {
    switch (String(status || '').toLowerCase()) {
      case 'new':
      case 'assigned':
        return '#3B82F6';
      case 'contacted':
      case 'interested':
      case 'follow-up':
      case 'followup':
        return '#F59E0B';
      case 'converted':
        return '#10B981';
      default:
        return '#9CA3AF';
    }
  };

  const renderLeadItem = ({ item }: { item: any }) => {
    const fullName = `${item.firstName || ''} ${item.lastName || ''}`.trim() || 'No Name';
    const statusColor = getStatusColor(item.status);

    return (
      <TouchableOpacity
        style={styles.leadCard}
        onPress={() => navigation.navigate('LeadDetails', { leadId: item.id })}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.leadName}>{fullName}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{item.status}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <MaterialIcons name="phone" size={16} color={theme.colors.textSecondary} />
          <Text style={styles.infoText}>{item.phoneNumber || 'No phone number'}</Text>
        </View>

        {item.email ? (
          <View style={styles.infoRow}>
            <MaterialIcons name="email" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.infoText} numberOfLines={1}>{item.email}</Text>
          </View>
        ) : null}

        <View style={styles.infoRow}>
          <MaterialIcons name="location-on" size={16} color={theme.colors.textSecondary} />
          <Text style={styles.infoText} numberOfLines={1}>
            {item.address || item.street || 'Location not provided'}
          </Text>
        </View>

        <Text style={styles.dateText}>Created: {formatDate(item.createdAt)}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Header title="Leads Directory" showNotification={false} />

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {(['all', 'new', 'contacted', 'converted'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, statusFilter === tab && styles.tabActive]}
            onPress={() => setStatusFilter(tab)}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, statusFilter === tab && styles.tabTextActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <MaterialIcons name="search" size={20} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
        <TextInput
          placeholder="Search name, phone, address..."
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
          data={filteredLeads}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderLeadItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialIcons name="contacts" size={50} color={theme.colors.textSecondary} />
              <Text style={styles.emptyText}>No leads found.</Text>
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
    fontSize: 12,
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
  leadCard: {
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
  },
  leadName: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    flex: 1,
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.sm,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.divider,
    marginVertical: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    marginLeft: 8,
  },
  dateText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    textAlign: 'right',
    marginTop: 4,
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
