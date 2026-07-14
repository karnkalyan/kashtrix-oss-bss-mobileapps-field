import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ScrollView, TouchableOpacity, Linking, Platform } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import { LeadsStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { useAlert } from '../components/ui/AlertProvider';
import { apiRequest, formatDate } from '../api/client';

type LeadDetailsScreenProps = StackScreenProps<LeadsStackParamList, 'LeadDetails'>;

export const LeadDetailsScreen: React.FC<LeadDetailsScreenProps> = ({ route, navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const { showAlert } = useAlert();
  
  const { leadId } = route.params;
  const [lead, setLead] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [associatedTickets, setAssociatedTickets] = useState<any[]>([]);
  const [associatedTasks, setAssociatedTasks] = useState<any[]>([]);

  const fetchLeadDetails = async () => {
    try {
      const [leadRes, ticketsRes, tasksRes] = await Promise.all([
        apiRequest<any>(`/leads/${leadId}`),
        apiRequest<any>('/tickets?limit=100').catch(() => ({ data: [] })),
        apiRequest<any[]>('/tasks').catch(() => []),
      ]);

      const leadObj = leadRes.data || leadRes;
      setLead(leadObj);

      // Filter tickets
      const ticketList = Array.isArray(ticketsRes?.data) ? ticketsRes.data : [];
      const matchedTickets = ticketList.filter((t: any) =>
        Number(t.leadId) === Number(leadId) ||
        Number(t.customer?.leadId) === Number(leadId) ||
        Number(t.customer?.lead?.id) === Number(leadId)
      );
      setAssociatedTickets(matchedTickets);

      // Filter tasks
      const taskList = Array.isArray(tasksRes) ? tasksRes : [];
      const matchedTasks = taskList.filter((t: any) =>
        Number(t.customer?.leadId) === Number(leadId) ||
        Number(t.customer?.lead?.id) === Number(leadId)
      );
      setAssociatedTasks(matchedTasks);

    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to load lead details.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeadDetails();
  }, [leadId]);

  const handleCall = () => {
    if (!lead?.phoneNumber) return;
    Linking.openURL(`tel:${lead.phoneNumber}`).catch(() => {
      showAlert('Error', 'Unable to make phone call.');
    });
  };

  const handleOpenMaps = () => {
    const address = lead?.address || lead?.street;
    if (!address) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    Linking.openURL(url).catch(() => {
      showAlert('Error', 'Unable to open Google Maps.');
    });
  };

  const handleConvertToCustomer = () => {
    if (!lead) return;
    // Navigate across tabs to AddCustomer screen in HomeStack
    navigation.navigate('HomeTab' as any, {
      screen: 'AddCustomer',
      params: {
        leadId: String(lead.id),
        leadData: {
          firstName: lead.firstName || '',
          middleName: lead.middleName || '',
          lastName: lead.lastName || '',
          email: lead.email || '',
          phoneNumber: lead.phoneNumber || '',
          secondaryPhone: lead.secondaryContactNumber || '',
          gender: lead.gender || '',
          streetAddress: lead.street || lead.address || '',
          city: lead.city || '',
          district: lead.district || '',
          state: lead.province || '',
          latitude: lead.metadata?.latitude || '',
          longitude: lead.metadata?.longitude || '',
        }
      }
    } as any);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  const fullName = `${lead.firstName || ''} ${lead.lastName || ''}`.trim() || 'No Name';
  const address = lead.address || lead.street || 'Location not provided';
  const isConverted = lead.status === 'converted';

  return (
    <View style={styles.container}>
      <Header
        title="Lead Details"
        showBack={true}
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Core Info */}
        <View style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.leadName}>{fullName}</Text>
            <View style={[styles.statusBadge, { backgroundColor: isConverted ? '#D1FAE5' : '#FEF3C7' }]}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: isConverted ? '#10B981' : '#D97706' }}>
                {lead.status}
              </Text>
            </View>
          </View>
          <Text style={styles.dateText}>Created: {formatDate(lead.createdAt)}</Text>
        </View>

        {/* Contact Info */}
        <Text style={styles.sectionTitle}>Contact & Location</Text>
        <View style={styles.sectionCard}>
          {lead.phoneNumber ? (
            <TouchableOpacity style={styles.detailRow} onPress={handleCall} activeOpacity={0.7}>
              <MaterialIcons name="phone" size={20} color={theme.colors.primary} />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.detailLabel}>Phone (Tap to Call)</Text>
                <Text style={[styles.detailValue, { color: theme.colors.primary, fontWeight: '700' }]}>{lead.phoneNumber}</Text>
              </View>
            </TouchableOpacity>
          ) : null}

          {lead.secondaryContactNumber ? (
            <View style={styles.detailRow}>
              <MaterialIcons name="phone" size={20} color={theme.colors.textSecondary} />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.detailLabel}>Secondary Phone</Text>
                <Text style={styles.detailValue}>{lead.secondaryContactNumber}</Text>
              </View>
            </View>
          ) : null}

          {lead.email ? (
            <View style={styles.detailRow}>
              <MaterialIcons name="email" size={20} color={theme.colors.textSecondary} />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.detailLabel}>Email Address</Text>
                <Text style={styles.detailValue}>{lead.email}</Text>
              </View>
            </View>
          ) : null}

          <View style={styles.detailRow}>
            <MaterialIcons name="location-on" size={20} color={theme.colors.textSecondary} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.detailLabel}>Address</Text>
              <Text style={styles.detailValue}>{address}</Text>
            </View>
          </View>
        </View>

        {/* Coordinates Map Shortcut */}
        {lead.metadata?.latitude && lead.metadata?.longitude ? (
          <View style={styles.sectionCard}>
            <TouchableOpacity style={styles.locationContainer} onPress={handleOpenMaps} activeOpacity={0.7}>
              <MaterialIcons name="map" size={22} color={theme.colors.primary} />
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <Text style={styles.locationTitle}>Open Google Maps</Text>
                <Text style={styles.locationText}>
                  Lat: {lead.metadata.latitude} | Lon: {lead.metadata.longitude}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Notes section */}
        {lead.notes ? (
          <>
            <Text style={styles.sectionTitle}>Notes</Text>
            <View style={styles.sectionCard}>
              <Text style={styles.notesText}>{lead.notes}</Text>
            </View>
          </>
        ) : null}

        {/* Associated Tickets */}
        <Text style={styles.sectionTitle}>Associated Support Tickets</Text>
        <View style={styles.sectionCard}>
          {associatedTickets.length > 0 ? (
            associatedTickets.map((t: any) => (
              <TouchableOpacity
                key={`ticket-${t.id}`}
                style={styles.associatedRow}
                onPress={() => {
                  navigation.navigate('TicketsTab' as any, {
                    screen: 'TicketDetails',
                    params: { ticketId: String(t.id), ticketNumber: t.ticketNumber }
                  });
                }}
                activeOpacity={0.7}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.associatedTitle}>{t.ticketNumber} - {t.title}</Text>
                  <Text style={styles.associatedMeta}>Status: {t.status} | Priority: {t.priority}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={theme.colors.primary} />
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.emptyText}>No tickets filed for this lead.</Text>
          )}
        </View>

        {/* Associated Tasks */}
        <Text style={styles.sectionTitle}>Associated Operations Tasks</Text>
        <View style={styles.sectionCard}>
          {associatedTasks.length > 0 ? (
            associatedTasks.map((t: any) => (
              <TouchableOpacity
                key={`task-${t.id}`}
                style={styles.associatedRow}
                onPress={() => {
                  navigation.navigate('TasksTab' as any, {
                    screen: 'TaskDetails',
                    params: { taskId: t.id }
                  });
                }}
                activeOpacity={0.7}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.associatedTitle}>Task #{t.id} - {t.title}</Text>
                  <Text style={styles.associatedMeta}>Status: {t.status} | Priority: {t.priority}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={theme.colors.primary} />
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.emptyText}>No active tasks for this lead.</Text>
          )}
        </View>

        {/* Action Button */}
        {!isConverted ? (
          <TouchableOpacity
            style={styles.convertButton}
            onPress={handleConvertToCustomer}
            activeOpacity={0.8}
          >
            <MaterialIcons name="person-add" size={22} color={theme.colors.white} style={{ marginRight: 6 }} />
            <Text style={styles.convertButtonText}>Convert to Customer</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.convertedBanner}>
            <MaterialIcons name="check-circle" size={24} color="#10B981" style={{ marginRight: 8 }} />
            <Text style={styles.convertedBannerText}>Lead Converted</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingHorizontal: theme.spacing.containerPadding, paddingBottom: 110, paddingTop: 16 },
  sectionCard: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, padding: 16, borderWidth: 1, borderColor: theme.colors.divider, marginBottom: 20 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  leadName: { fontSize: 18, fontWeight: '800', color: theme.colors.textPrimary },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: theme.radius.sm },
  dateText: { fontSize: 11, color: theme.colors.textSecondary, marginTop: 6 },
  sectionTitle: { fontSize: 14, color: theme.colors.textPrimary, fontWeight: '700', marginBottom: 10 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  detailLabel: { fontSize: 11, color: theme.colors.textSecondary },
  detailValue: { fontSize: 13, fontWeight: '600', color: theme.colors.textPrimary, marginTop: 2 },
  locationContainer: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  locationTitle: { fontSize: 14, fontWeight: '700', color: theme.colors.primary },
  locationText: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 2 },
  notesText: { fontSize: 14, color: theme.colors.textSecondary, lineHeight: 20 },
  convertButton: { flexDirection: 'row', backgroundColor: theme.colors.primary, paddingVertical: 14, borderRadius: theme.radius.lg, alignItems: 'center', justifyContent: 'center', marginTop: 10, ...theme.shadows.soft },
  convertButtonText: { fontSize: 15, fontWeight: '700', color: theme.colors.white },
  convertedBanner: { flexDirection: 'row', backgroundColor: theme.colors.successContainer, borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.2)', paddingVertical: 14, borderRadius: theme.radius.lg, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  convertedBannerText: { fontSize: 15, fontWeight: '700', color: '#10B981' },
  associatedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
  },
  associatedTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  associatedMeta: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
    paddingVertical: 8,
  },
});
