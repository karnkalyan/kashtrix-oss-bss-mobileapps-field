import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, Linking } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import { TicketsStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../components/ui/AlertProvider';
import { apiRequest, formatDate } from '../api/client';

type TicketDetailsScreenProps = StackScreenProps<TicketsStackParamList, 'TicketDetails'>;

export const TicketDetailsScreen: React.FC<TicketDetailsScreenProps> = ({ navigation, route }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const { ticketId } = route.params;
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [statusUpdating, setStatusUpdating] = useState(false);

  const loadTicket = async () => {
    try {
      const result = await apiRequest<any>(`/tickets/${ticketId}`);
      setTicket(result);
    } catch (error: any) {
      showAlert('Ticket Error', error.message || 'Unable to load ticket.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
  }, [ticketId]);

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    setSending(true);
    try {
      const comment = await apiRequest<any>(`/tickets/${ticketId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: chatInput.trim(), isInternal: false }),
      });
      setTicket((prev: any) => ({
        ...prev,
        comments: [...(prev?.comments || []), comment],
        updatedAt: new Date().toISOString()
      }));
      setChatInput('');
    } catch (error: any) {
      showAlert('Reply Failed', error.message || 'Unable to send reply.');
    } finally {
      setSending(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    setStatusUpdating(true);
    try {
      await apiRequest(`/tickets/${ticketId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      showAlert('Success', `Ticket status updated to ${newStatus}.`);
      loadTicket();
    } catch (error: any) {
      showAlert('Update Failed', error.message || 'Unable to update status.');
    } finally {
      setStatusUpdating(false);
    }
  };

  const resolveTicketClientInfo = (t: any) => {
    if (!t) return { name: 'N/A', phone: null, email: null, customerId: null, leadId: null };
    
    // The API returns a flattened `subject` object (from flattenCustomer)
    // with: type, id, uniqueId, firstName, lastName, email, phoneNumber, address
    if (t.subject) {
      return {
        name: `${t.subject.firstName || ''} ${t.subject.lastName || ''}`.trim() || 'N/A',
        phone: t.subject.phoneNumber || t.contactPhone,
        email: t.subject.email || t.contactEmail,
        customerId: t.subject.type === 'CUSTOMER' ? t.subject.uniqueId : null,
        leadId: t.subject.type === 'LEAD' ? t.subject.id : (t.leadId || null),
        address: t.subject.address || '',
      };
    }
    
    // Fallback: try old nested paths (in case tasks inside ticket still have nested data)
    if (t.customer?.lead) {
      return {
        name: `${t.customer.lead.firstName} ${t.customer.lead.lastName}`,
        phone: t.customer.lead.phoneNumber || t.contactPhone,
        email: t.customer.lead.email || t.contactEmail,
        customerId: t.customer.customerUniqueId,
        leadId: t.customer.lead.id,
        address: t.customer.lead.address || '',
      };
    }
    if (t.lead) {
      return {
        name: `${t.lead.firstName} ${t.lead.lastName}`,
        phone: t.lead.phoneNumber || t.contactPhone,
        email: t.lead.email || t.contactEmail,
        customerId: null,
        leadId: t.lead.id,
        address: t.lead.address || '',
      };
    }
    // Guest fallback
    return {
      name: t.contactName || 'Guest Client',
      phone: t.contactPhone,
      email: t.contactEmail,
      customerId: null,
      leadId: t.leadId || null,
      address: '',
    };
  };

  const clientInfo = resolveTicketClientInfo(ticket);

  const handleCall = () => {
    if (!clientInfo.phone) return;
    Linking.openURL(`tel:${clientInfo.phone}`).catch(() => {
      showAlert('Error', 'Unable to make phone call.');
    });
  };

  const conversation = ticket ? [
    {
      id: 'description',
      userId: ticket.createdById,
      content: ticket.description,
      createdAt: ticket.createdAt,
      user: ticket.createdBy,
    },
    ...(ticket.comments || []),
  ] : [];

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  const isResolved = ['RESOLVED', 'CLOSED'].includes(String(ticket?.status || '').toUpperCase());

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title={`Ticket ${ticket?.ticketNumber || ticketId}`} showBack={true} onBackPress={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Ticket Header Card */}
        <View style={[styles.ticketHeaderCard, theme.shadows.soft]}>
          <View style={styles.titleRow}>
            <Text style={styles.titleText}>{ticket.title}</Text>
            <View style={[styles.statusBadge, { backgroundColor: isResolved ? '#D1FAE5' : '#FEF3C7' }]}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: isResolved ? '#10B981' : '#D97706' }}>
                {ticket.status}
              </Text>
            </View>
          </View>
          <Text style={styles.metaText}>
            Opened: {formatDate(ticket.createdAt)} · Priority: {ticket.priority}
          </Text>
          {!!ticket.description && <Text style={styles.descriptionText}>{ticket.description}</Text>}
        </View>

        {/* Client Row */}
        <Text style={styles.sectionTitle}>Client Information</Text>
        <View style={styles.sectionCard}>
          <View style={styles.detailRow}>
            <MaterialIcons name="person" size={20} color={theme.colors.textSecondary} />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.detailLabel}>Name</Text>
              <Text style={styles.detailValue}>{clientInfo.name}</Text>
            </View>
          </View>
          {clientInfo.customerId ? (
            <View style={styles.detailRow}>
              <MaterialIcons name="fingerprint" size={20} color={theme.colors.textSecondary} />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.detailLabel}>Customer ID</Text>
                <Text style={styles.detailValue}>{clientInfo.customerId}</Text>
              </View>
            </View>
          ) : null}
          {clientInfo.phone ? (
            <TouchableOpacity style={styles.detailRow} onPress={handleCall} activeOpacity={0.7}>
              <MaterialIcons name="phone" size={20} color={theme.colors.primary} />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.detailLabel}>Phone (Tap to Call)</Text>
                <Text style={[styles.detailValue, { color: theme.colors.primary, fontWeight: '700' }]}>{clientInfo.phone}</Text>
              </View>
            </TouchableOpacity>
          ) : null}

          {/* View Lead Button */}
          {(() => {
            if (clientInfo.leadId) {
              return (
                <TouchableOpacity
                  style={styles.leadDetailsBtn}
                  onPress={() => {
                    navigation.navigate('LeadsTab' as any, {
                      screen: 'LeadDetails',
                      params: { leadId: Number(clientInfo.leadId) }
                    });
                  }}
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="contacts" size={18} color={theme.colors.primary} />
                  <Text style={styles.leadDetailsBtnText}>View Associated Lead Details</Text>
                </TouchableOpacity>
              );
            }
            return null;
          })()}
        </View>

        {/* Change Ticket Status */}
        {ticket.status !== 'CLOSED' && ticket.status !== 'RESOLVED' ? (
          <View style={styles.statusActionContainer}>
            <Text style={styles.sectionTitle}>Actions</Text>
            <View style={styles.statusButtonsRow}>
              {ticket.status !== 'IN_PROGRESS' ? (
                <TouchableOpacity
                  style={[styles.actionBtn, styles.progressBtn]}
                  onPress={() => handleUpdateStatus('IN_PROGRESS')}
                  disabled={statusUpdating}
                  activeOpacity={0.8}
                >
                  <Text style={styles.actionBtnText}>Start Working</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={[styles.actionBtn, styles.resolveBtn]}
                onPress={() => handleUpdateStatus('RESOLVED')}
                disabled={statusUpdating}
                activeOpacity={0.8}
              >
                <Text style={styles.actionBtnText}>Mark as Resolved</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Conversation Chat */}
        <View style={styles.chatSection}>
          <Text style={styles.sectionTitle}>Conversation</Text>
          <View style={styles.sectionCard}>
            {conversation.length > 0 ? conversation.map((msg: any, idx: number) => {
              const isMine = msg.userId === user?.id;
              return (
                <View key={msg.id || String(idx)} style={[styles.messageBubble, isMine ? styles.userBubble : styles.agentBubble]}>
                  <View style={styles.messageHeader}>
                    <Text style={styles.senderName}>{isMine ? 'You' : (msg.user?.name || msg.user?.email || 'Customer')}</Text>
                    <Text style={styles.messageTime}>
                      {msg.createdAt ? new Date(msg.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                    </Text>
                  </View>
                  <Text style={[styles.messageText, isMine ? styles.userText : styles.agentText]}>{msg.content}</Text>
                </View>
              );
            }) : (
              <Text style={styles.emptyText}>No conversation messages yet. Start by adding a reply below.</Text>
            )}

            {/* Inline Reply Input (same as Task Progress Notes) */}
            <View style={styles.addReplyContainer}>
              <TextInput
                style={styles.replyInput}
                placeholder="Type reply or comment..."
                placeholderTextColor={theme.colors.textSecondary}
                value={chatInput}
                onChangeText={setChatInput}
                multiline
              />
              <TouchableOpacity
                style={[styles.replySendBtn, (!chatInput.trim() || sending) && styles.disabled]}
                onPress={handleSendMessage}
                disabled={!chatInput.trim() || sending}
                activeOpacity={0.8}
              >
                {sending ? (
                  <ActivityIndicator color={theme.colors.white} size="small" />
                ) : (
                  <MaterialIcons name="send" size={16} color={theme.colors.white} />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingHorizontal: theme.spacing.containerPadding, paddingBottom: 120, paddingTop: 16 },
  ticketHeaderCard: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, padding: 16, borderWidth: 1, borderColor: theme.colors.divider, marginBottom: 20 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  titleText: { fontSize: 16, fontWeight: '800', color: theme.colors.textPrimary, flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: theme.radius.sm },
  metaText: { fontSize: 11, color: theme.colors.textSecondary, marginTop: 6 },
  descriptionText: { fontSize: 14, color: theme.colors.textSecondary, lineHeight: 22, marginTop: 12, borderTopWidth: 1, borderTopColor: theme.colors.divider, paddingTop: 12 },
  sectionCard: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, padding: 16, borderWidth: 1, borderColor: theme.colors.divider, marginBottom: 20 },
  sectionTitle: { fontSize: 14, color: theme.colors.textPrimary, fontWeight: '700', marginBottom: 10 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  detailLabel: { fontSize: 11, color: theme.colors.textSecondary },
  detailValue: { fontSize: 13, fontWeight: '600', color: theme.colors.textPrimary, marginTop: 2 },
  statusActionContainer: { marginBottom: 20 },
  statusButtonsRow: { flexDirection: 'row', gap: 12 },
  actionBtn: { flex: 1, paddingVertical: 12, borderRadius: theme.radius.md, alignItems: 'center', justifyContent: 'center' },
  progressBtn: { backgroundColor: '#F59E0B' },
  resolveBtn: { backgroundColor: '#10B981' },
  actionBtnText: { color: theme.colors.white, fontWeight: '700', fontSize: 13 },
  chatSection: { marginBottom: 40 },
  messageBubble: { borderRadius: theme.radius.md, padding: 12, maxWidth: '85%', borderWidth: 1, marginBottom: 8 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: theme.colors.primaryContainer, borderColor: 'rgba(16, 185, 129, 0.15)', borderBottomRightRadius: 2 },
  agentBubble: { alignSelf: 'flex-start', backgroundColor: theme.colors.surface, borderColor: theme.colors.divider, borderBottomLeftRadius: 2 },
  messageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4, gap: 12 },
  senderName: { fontSize: 10, color: theme.colors.textSecondary, fontWeight: '700' },
  messageTime: { fontSize: 9, color: theme.colors.textSecondary },
  messageText: { fontSize: 13, lineHeight: 18 },
  userText: { color: theme.colors.textPrimary },
  agentText: { color: theme.colors.textSecondary },
  addReplyContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
    paddingTop: 12,
    alignItems: 'center',
  },
  replyInput: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 40,
    maxHeight: 100,
    fontSize: 13,
    color: theme.colors.textPrimary,
  },
  replySendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.6 },
  emptyText: { fontSize: 13, color: theme.colors.textSecondary },
  leadDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
    paddingTop: 12,
    gap: 8,
  },
  leadDetailsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
});
