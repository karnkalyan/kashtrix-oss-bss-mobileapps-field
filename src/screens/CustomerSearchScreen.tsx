import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View, ScrollView, Platform } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import { HomeStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { useAlert } from '../components/ui/AlertProvider';
import { apiRequest } from '../api/client';

type CustomerSearchScreenProps = StackScreenProps<any, 'CustomerSearch'>;

export const CustomerSearchScreen: React.FC<CustomerSearchScreenProps> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const { showAlert } = useAlert();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (text: string) => {
    setQuery(text);
    if (!text.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const response = await apiRequest<any>(`/customer?search=${encodeURIComponent(text)}&limit=50`);
      const list = Array.isArray(response) ? response : (response?.data || []);
      setResults(list);
    } catch (err: any) {
      console.error('Customer search failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Search Customers" showBack={true} onBackPress={() => navigation.goBack()} />

      <View style={styles.searchBarContainer}>
        <MaterialIcons name="search" size={20} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by ID, name, email, or phone..."
          placeholderTextColor={theme.colors.textSecondary}
          value={query}
          onChangeText={handleSearch}
          autoFocus
        />
        {!!query && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <MaterialIcons name="cancel" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {results.length > 0 ? (
            results.map((c: any) => {
              // API returns flattened fields (firstName, lastName, phoneNumber, email, address)
              // NOT nested lead object
              const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'No Name';
              const phone = c.phoneNumber || c.secondaryPhone || '';
              const email = c.email || '';
              const address = c.address || c.street || c.district || '';
              const status = String(c.status || 'draft').toUpperCase();
              const pkgName = c.subscribedPkg?.packageName || c.packagePrice?.packageName || '';

              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.resultCard, theme.shadows.soft]}
                  onPress={() => navigation.navigate('CustomerDetails', { customerId: c.id })}
                  activeOpacity={0.7}
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.customerId}>{c.customerUniqueId || `Draft ID: ${c.id}`}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: status === 'ACTIVE' ? '#D1FAE5' : status === 'INACTIVE' || status === 'EXPIRED' ? '#FEE2E2' : '#FEF3C7' }]}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: status === 'ACTIVE' ? '#059669' : status === 'INACTIVE' || status === 'EXPIRED' ? '#DC2626' : '#D97706' }}>
                        {status}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.clientName}>{fullName}</Text>

                  {/* Phone */}
                  {!!phone && (
                    <View style={styles.metaRow}>
                      <MaterialIcons name="phone" size={14} color={theme.colors.primary} />
                      <Text style={[styles.metaText, { color: theme.colors.primary, fontWeight: '600' }]}>{phone}</Text>
                    </View>
                  )}

                  {/* Email */}
                  {!!email && (
                    <View style={styles.metaRow}>
                      <MaterialIcons name="email" size={14} color={theme.colors.textSecondary} />
                      <Text style={styles.metaText}>{email}</Text>
                    </View>
                  )}

                  {/* Address */}
                  {!!address && (
                    <View style={styles.metaRow}>
                      <MaterialIcons name="location-on" size={14} color={theme.colors.textSecondary} />
                      <Text style={styles.metaText} numberOfLines={1}>{address}</Text>
                    </View>
                  )}

                  {/* Package */}
                  {!!pkgName && (
                    <View style={styles.metaRow}>
                      <MaterialIcons name="wifi" size={14} color={theme.colors.textSecondary} />
                      <Text style={styles.metaText}>{pkgName}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          ) : (
            <View style={styles.emptyContainer}>
              <MaterialIcons name="people-outline" size={48} color={theme.colors.textSecondary} />
              <Text style={styles.emptyText}>
                {query ? 'No matching customers found.' : 'Enter search query to discover customers.'}
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    borderRadius: theme.radius.md,
    marginHorizontal: theme.spacing.containerPadding,
    marginTop: 16,
    paddingHorizontal: 12,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  scrollContent: { paddingHorizontal: theme.spacing.containerPadding, paddingTop: 16, paddingBottom: 110 },
  resultCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 12,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  customerId: { fontSize: 13, fontWeight: '700', color: theme.colors.primary },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: theme.radius.sm },
  clientName: { fontSize: 16, fontWeight: '800', color: theme.colors.textPrimary, marginBottom: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  metaText: { fontSize: 12, color: theme.colors.textSecondary },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 80, gap: 12 },
  emptyText: { fontSize: 14, color: theme.colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
});
