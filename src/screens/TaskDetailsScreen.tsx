import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ScrollView, TouchableOpacity, Linking, Platform, TextInput, KeyboardAvoidingView } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TasksStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { useAlert } from '../components/ui/AlertProvider';
import { apiRequest, formatDate } from '../api/client';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { getCurrentLocation } from '../utils/locationService';

type TaskDetailsScreenProps = StackScreenProps<TasksStackParamList, 'TaskDetails'>;

export const TaskDetailsScreen: React.FC<TaskDetailsScreenProps> = ({ route, navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();
  const { showAlert } = useAlert();
  
  const { taskId } = route.params;
  const [task, setTask] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchTaskDetails = async () => {
    try {
      const response = await apiRequest<any>(`/tasks/${taskId}`);
      setTask(response);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to load task details.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      let lat: number | undefined = undefined;
      let lon: number | undefined = undefined;
      
      const coords = await getCurrentLocation().catch(() => null);
      if (coords) {
        lat = coords.latitude;
        lon = coords.longitude;
      }

      await apiRequest<any>(`/tasks/${taskId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: commentText.trim(),
          ...(lat !== undefined ? { lat } : {}),
          ...(lon !== undefined ? { lon } : {}),
        }),
      });

      showAlert('Success', 'Progress note added successfully.');
      setCommentText('');
      fetchTaskDetails();
    } catch (error: any) {
      showAlert('Error', error.message || 'Unable to save note.');
    } finally {
      setSubmittingComment(false);
    }
  };

  useEffect(() => {
    fetchTaskDetails();
  }, [taskId]);

  const updateTaskStatus = async (status: string) => {
    if (!task) return;
    setUpdating(true);
    try {
      let lat: number | undefined = undefined;
      let lon: number | undefined = undefined;
      if (['IN_PROGRESS', 'COMPLETED'].includes(status)) {
        const coords = await getCurrentLocation();
        if (coords) {
          lat = coords.latitude;
          lon = coords.longitude;
        } else {
          showAlert('Location Required', 'GPS is mandatory to start or complete this task. Please enable location services.');
          setUpdating(false);
          return;
        }
      }

      await apiRequest(`/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          ...(lat !== undefined ? { lat } : {}),
          ...(lon !== undefined ? { lon } : {}),
        }),
      });
      showAlert('Success', `Task status updated to ${status}.`);
      fetchTaskDetails();
    } catch (error: any) {
      showAlert('Error', error.message || 'Unable to update task.');
    } finally {
      setUpdating(false);
    }
  };

  const resolveTaskClientInfo = (task: any) => {
    // 1. Direct customer lead
    if (task?.customer?.lead) {
      return {
        name: `${task.customer.lead.firstName} ${task.customer.lead.lastName}`,
        phone: task.customer.lead.phoneNumber,
        email: task.customer.lead.email,
        address: task.customer.lead.address || task.customer.lead.street || 'Location not provided',
        customerId: task.customer.customerUniqueId,
        leadId: task.customer.lead.id
      };
    }
    // 2. Customer lead via ticket
    if (task?.ticket?.customer?.lead) {
      return {
        name: `${task.ticket.customer.lead.firstName} ${task.ticket.customer.lead.lastName}`,
        phone: task.ticket.customer.lead.phoneNumber,
        email: task.ticket.customer.lead.email,
        address: task.ticket.customer.lead.address || task.ticket.customer.lead.street || 'Location not provided',
        customerId: task.ticket.customer.customerUniqueId,
        leadId: task.ticket.customer.lead.id
      };
    }
    // 3. Direct lead via ticket
    if (task?.ticket?.lead) {
      return {
        name: `${task.ticket.lead.firstName} ${task.ticket.lead.lastName}`,
        phone: task.ticket.lead.phoneNumber,
        email: task.ticket.lead.email,
        address: task.ticket.lead.address || task.ticket.lead.street || 'Location not provided',
        customerId: null,
        leadId: task.ticket.lead.id
      };
    }
    // 4. Guest info on ticket
    if (task?.ticket) {
      return {
        name: task.ticket.contactName || 'Guest Client',
        phone: task.ticket.contactPhone,
        email: task.ticket.contactEmail,
        address: 'Location not provided',
        customerId: null,
        leadId: null
      };
    }
    return {
      name: 'N/A',
      phone: null,
      email: null,
      address: 'Location not provided',
      customerId: null,
      leadId: null
    };
  };

  const clientInfo = resolveTaskClientInfo(task);

  const handleCall = () => {
    if (!clientInfo.phone) return;
    Linking.openURL(`tel:${clientInfo.phone}`).catch(() => {
      showAlert('Error', 'Unable to make phone call.');
    });
  };

  const handleOpenMaps = () => {
    if (!clientInfo.address || clientInfo.address === 'Location not provided') return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clientInfo.address)}`;
    Linking.openURL(url).catch(() => {
      showAlert('Error', 'Unable to open Google Maps.');
    });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  const isHigh = task?.priority === 'HIGH';

  return (
    <View style={styles.container}>
      <Header
        title={`Task #${taskId}`}
        showBack={true}
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Task Core Info */}
        <View style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <View style={[styles.priorityBadge, { backgroundColor: isHigh ? theme.colors.errorContainer : theme.colors.primaryContainer }]}>
              <Text style={[styles.priorityText, { color: isHigh ? theme.colors.error : theme.colors.primary }]}>
                {task.priority} Priority
              </Text>
            </View>
            <View style={styles.statusBadge}>
              <View style={[styles.statusDot, { backgroundColor: task.status === 'IN_PROGRESS' ? '#F59E0B' : task.status === 'COMPLETED' ? '#10B981' : '#9CA3AF' }]} />
              <Text style={styles.statusLabel}>{task.status}</Text>
            </View>
          </View>
          <Text style={styles.taskTitle}>{task.title}</Text>
          <Text style={styles.dateText}>Created: {formatDate(task.createdAt)}</Text>
          {task.description ? (
            <Text style={styles.taskDesc}>{task.description}</Text>
          ) : null}
        </View>

        {/* Customer / Client Details */}
        <Text style={styles.sectionTitle}>Client Information</Text>
        <View style={styles.sectionCard}>
          <View style={styles.detailRow}>
            <MaterialIcons name="person" size={20} color={theme.colors.textSecondary} />
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Full Name</Text>
              <Text style={styles.detailValue}>{clientInfo.name}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <MaterialIcons name="fingerprint" size={20} color={theme.colors.textSecondary} />
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Customer ID</Text>
              <Text style={styles.detailValue}>{clientInfo.customerId || 'N/A'}</Text>
            </View>
          </View>

          {clientInfo.phone ? (
            <TouchableOpacity style={styles.detailRow} onPress={handleCall} activeOpacity={0.7}>
              <MaterialIcons name="phone" size={20} color={theme.colors.primary} />
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Phone Number (Tap to Call)</Text>
                <Text style={[styles.detailValue, { color: theme.colors.primary, fontWeight: '700' }]}>{clientInfo.phone}</Text>
              </View>
            </TouchableOpacity>
          ) : null}

          {clientInfo.email ? (
            <View style={styles.detailRow}>
              <MaterialIcons name="email" size={20} color={theme.colors.textSecondary} />
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Email Address</Text>
                <Text style={styles.detailValue}>{clientInfo.email}</Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Location Details */}
        <Text style={styles.sectionTitle}>Location details</Text>
        <View style={styles.sectionCard}>
          <TouchableOpacity style={styles.locationContainer} onPress={handleOpenMaps} activeOpacity={0.7}>
            <MaterialIcons name="map" size={22} color={theme.colors.primary} />
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={styles.locationTitle}>Open Google Maps</Text>
              <Text style={styles.locationText} numberOfLines={2}>{clientInfo.address}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={theme.colors.primary} />
          </TouchableOpacity>

          {/* Mini Map */}
          {(() => {
            const lat = task.startLat || task.completeLat || task.customer?.lead?.latitude || task.ticket?.lead?.latitude || task.ticket?.customer?.lead?.latitude;
            const lon = task.startLon || task.completeLon || task.customer?.lead?.longitude || task.ticket?.lead?.longitude || task.ticket?.customer?.lead?.longitude;
            if (lat && lon) {
              return (
                <View style={styles.miniMapContainer}>
                  <MapView
                    provider={PROVIDER_DEFAULT}
                    style={StyleSheet.absoluteFillObject}
                    scrollEnabled={false}
                    zoomEnabled={false}
                    pitchEnabled={false}
                    rotateEnabled={false}
                    initialRegion={{
                      latitude: Number(lat),
                      longitude: Number(lon),
                      latitudeDelta: 0.01,
                      longitudeDelta: 0.01,
                    }}
                  >
                    <Marker
                      coordinate={{
                        latitude: Number(lat),
                        longitude: Number(lon),
                      }}
                      title="Task Location"
                    />
                  </MapView>
                </View>
              );
            }
            return null;
          })()}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          {task.status === 'COMPLETED' ? (
            <View style={styles.completedBanner}>
              <MaterialIcons name="check-circle" size={24} color="#10B981" style={{ marginRight: 8 }} />
              <Text style={styles.completedBannerText}>This task is completed</Text>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {/* Start/Resume Task */}
              {(task.status === 'PENDING' || task.status === 'ON_HOLD') && (
                <TouchableOpacity
                  style={[styles.startButton, updating && styles.completeButtonDisabled]}
                  onPress={() => updateTaskStatus('IN_PROGRESS')}
                  disabled={updating}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="play-arrow" size={22} color={theme.colors.white} style={{ marginRight: 6 }} />
                  <Text style={styles.buttonText}>{task.status === 'PENDING' ? 'Start Task' : 'Resume Task'}</Text>
                </TouchableOpacity>
              )}

              {/* Pause Task */}
              {task.status === 'IN_PROGRESS' && (
                <TouchableOpacity
                  style={[styles.pauseButton, updating && styles.completeButtonDisabled]}
                  onPress={() => updateTaskStatus('ON_HOLD')}
                  disabled={updating}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="pause" size={22} color={theme.colors.white} style={{ marginRight: 6 }} />
                  <Text style={styles.buttonText}>Pause Task</Text>
                </TouchableOpacity>
              )}

              {/* Complete Task */}
              {task.status !== 'PENDING' && (
                <TouchableOpacity
                  style={[styles.completeButton, updating && styles.completeButtonDisabled]}
                  onPress={() => updateTaskStatus('COMPLETED')}
                  disabled={updating}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="check" size={22} color={theme.colors.white} style={{ marginRight: 6 }} />
                  <Text style={styles.completeButtonText}>Mark as Completed</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Work Progress Notes Feed */}
        <Text style={styles.sectionTitle}>Work Progress Notes & Activity Logs</Text>
        <View style={styles.sectionCard}>
          {task.activityLogs && task.activityLogs.length > 0 ? (
            task.activityLogs.map((log: any) => {
              const isComment = log.action === 'COMMENT';
              return (
                <View
                  key={log.id}
                  style={[
                    styles.logItem,
                    isComment ? styles.commentLogItem : styles.statusLogItem
                  ]}
                >
                  <View style={styles.logHeader}>
                    <Text style={styles.logAuthor}>
                      {isComment ? `Note by ${log.user?.name || 'Staff'}` : log.action}
                    </Text>
                    <Text style={styles.logDate}>
                      {formatDate(log.timestamp)}
                    </Text>
                  </View>
                  <Text style={styles.logNotes}>{log.notes || `State changed to ${log.action}`}</Text>
                  {log.lat && log.lon && (
                    <View style={styles.gpsBadge}>
                      <MaterialIcons name="location-on" size={12} color={theme.colors.primary} />
                      <Text style={styles.gpsBadgeText}>
                        GPS Verified: {Number(log.lat).toFixed(4)}, {Number(log.lon).toFixed(4)}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyText}>No progress notes recorded yet.</Text>
          )}

          {/* Add Comment Input inside card */}
          <View style={styles.addCommentContainer}>
            <TextInput
              style={styles.commentInput}
              placeholder="Add work progress note..."
              placeholderTextColor={theme.colors.textSecondary}
              value={commentText}
              onChangeText={setCommentText}
              multiline
            />
            <TouchableOpacity
              style={[styles.addCommentBtn, (!commentText.trim() || submittingComment) && styles.disabled]}
              onPress={handleAddComment}
              disabled={!commentText.trim() || submittingComment}
            >
              {submittingComment ? (
                <ActivityIndicator color={theme.colors.white} size="small" />
              ) : (
                <MaterialIcons name="send" size={16} color={theme.colors.white} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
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
  scrollContent: {
    paddingHorizontal: theme.spacing.containerPadding,
    paddingTop: 16,
    paddingBottom: 110,
  },
  sectionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 20,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.sm,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceContainerLow,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.sm,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  taskTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 6,
  },
  dateText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 16,
  },
  taskDesc: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 22,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
    paddingTop: 12,
  },
  sectionTitle: {
    ...theme.typography.titleMd,
    fontSize: 16,
    color: theme.colors.textPrimary,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  detailTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginTop: 2,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  locationTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  locationText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  completeButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    ...theme.shadows.soft,
  },
  completeButtonDisabled: {
    opacity: 0.6,
  },
  completeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.white,
  },
  completedBanner: {
    flexDirection: 'row',
    backgroundColor: theme.colors.successContainer,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
    paddingVertical: 14,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  completedBannerText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#10B981',
  },
  miniMapContainer: {
    height: 120,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    marginTop: 12,
    borderWidth: 1,
    borderColor: theme.colors.divider,
  },
  actionContainer: {
    marginTop: 10,
  },
  startButton: {
    flexDirection: 'row',
    backgroundColor: '#10B981', // green
    paddingVertical: 14,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.soft,
  },
  pauseButton: {
    flexDirection: 'row',
    backgroundColor: '#F59E0B', // orange
    paddingVertical: 14,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.soft,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.white,
  },
  logItem: {
    padding: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 10,
  },
  commentLogItem: {
    backgroundColor: theme.colors.primaryContainer + '15',
    borderColor: theme.colors.primary + '30',
  },
  statusLogItem: {
    backgroundColor: theme.colors.surfaceContainerLow,
    borderColor: theme.colors.divider,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  logAuthor: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  logDate: {
    fontSize: 10,
    color: theme.colors.textSecondary,
  },
  logNotes: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  gpsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  gpsBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.primary,
    marginLeft: 4,
  },
  addCommentContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
    paddingTop: 12,
    alignItems: 'center',
  },
  commentInput: {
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
  addCommentBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 16,
    fontStyle: 'italic',
  },
  disabled: {
    opacity: 0.6,
  },
});
