import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  ActivityIndicator, StyleSheet, Text, View, ScrollView,
  TouchableOpacity, Dimensions, Platform, Linking, Animated, Easing
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useFocusEffect } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList, AppTabParamList, HomeStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { LinearGradient } from 'expo-linear-gradient';
import { useAlert } from '../components/ui/AlertProvider';
import { apiRequest, formatDate } from '../api/client';
import { useAuth } from '../context/AuthContext';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import { getCurrentLocation } from '../utils/locationService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type HomeScreenNavigationProp = CompositeNavigationProp<
  StackNavigationProp<HomeStackParamList, 'HomeScreen'>,
  CompositeNavigationProp<
    BottomTabNavigationProp<AppTabParamList>,
    StackNavigationProp<RootStackParamList>
  >
>;

interface HomeScreenProps {
  navigation: HomeScreenNavigationProp;
}

// ── Animated Stat Card ──
const AnimatedStatCard = ({
  icon,
  value,
  label,
  color,
  delay,
  theme,
}: {
  icon: string;
  value: number;
  label: string;
  color: string;
  delay: number;
  theme: any;
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }),
    ]).start();
  }, []);

  const styles = getStyles(theme);

  return (
    <Animated.View
      style={[
        styles.statCard,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      <View style={[styles.statIconBg, { backgroundColor: color + '18' }]}>
        <MaterialIcons name={icon as any} size={20} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Animated.View>
  );
};

// ── Animated Quick Action Card ──
const AnimatedQuickAction = ({
  icon,
  label,
  colors,
  onPress,
  delay,
  theme,
}: {
  icon: string;
  label: string;
  colors: string[];
  onPress: () => void;
  delay: number;
  theme: any;
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.2)),
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.2)),
      }),
    ]).start();
  }, []);

  const styles = getStyles(theme);

  return (
    <Animated.View style={[styles.actionCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={{ flex: 1 }}>
        <LinearGradient colors={colors as [string, string, ...string[]]} style={styles.actionGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.actionIconCircle}>
            <MaterialIcons name={icon as any} size={24} color="#fff" />
          </View>
          <Text style={styles.actionText}>{label}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();
  const { showAlert } = useAlert();
  const { user } = useAuth();

  const [tasks, setTasks] = useState<any[]>([]);
  const [ticketCount, setTicketCount] = useState(0);
  const [inventoryCount, setInventoryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Map & Location states
  const [currentLocation, setCurrentLocation] = useState<any>(null);
  const [locationPermission, setLocationPermission] = useState<boolean | null>(null);

  // Animations
  const headerFade = useRef(new Animated.Value(0)).current;
  const headerSlide = useRef(new Animated.Value(-30)).current;

  const fetchDashboardData = useCallback(async () => {
    try {
      const [taskData, ticketData, deviceData, bulkData] = await Promise.all([
        apiRequest<any[]>('/tasks').catch(() => []),
        apiRequest<any>('/tickets?limit=1').catch(() => ({ data: [] })),
        apiRequest<any[]>('/inventory/assigned/me').catch(() => []),
        apiRequest<any[]>('/bulk-inventory/assignments/me').catch(() => []),
      ]);
      setTasks(Array.isArray(taskData) ? taskData : []);
      setTicketCount(ticketData?.pagination?.total || ticketData?.data?.length || 0);
      setInventoryCount((deviceData?.length || 0) + (bulkData?.length || 0));
    } catch (error: any) {
      console.error('Failed to load dashboard data', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        setLocationPermission(true);
        const loc = await getCurrentLocation();
        if (loc) {
          setCurrentLocation(loc);
        }
      } else {
        setLocationPermission(false);
      }
    } catch (err) {
      console.error('Error fetching location:', err);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
      fetchLocation();

      // Animate header on focus
      Animated.parallel([
        Animated.timing(headerFade, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(headerSlide, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
      ]).start();
    }, [fetchDashboardData])
  );

  const pendingTasks = tasks.filter(task => ['PENDING', 'IN_PROGRESS'].includes(task.status));
  const completedTasks = tasks.filter(task => task.status === 'COMPLETED');
  const activeTask = pendingTasks.find(task => task.status === 'IN_PROGRESS') || pendingTasks[0];

  const resolveActiveTaskClient = (t: any) => {
    if (!t) return { name: 'N/A', phone: null, address: 'Location not provided', customerId: null, startTime: null };
    if (t.customer?.lead) {
      return {
        name: `${t.customer.lead.firstName || ''} ${t.customer.lead.lastName || ''}`.trim(),
        phone: t.customer.lead.phoneNumber,
        address: t.customer.lead.address || t.customer.lead.street || 'Location not provided',
        customerId: t.customer.customerUniqueId,
        startTime: t.startTime || null,
      };
    }
    if (t.ticket?.customer?.lead) {
      return {
        name: `${t.ticket.customer.lead.firstName || ''} ${t.ticket.customer.lead.lastName || ''}`.trim(),
        phone: t.ticket.customer.lead.phoneNumber,
        address: t.ticket.customer.lead.address || t.ticket.customer.lead.street || 'Location not provided',
        customerId: t.ticket.customer.customerUniqueId,
        startTime: t.startTime || null,
      };
    }
    if (t.ticket?.lead) {
      return {
        name: `${t.ticket.lead.firstName || ''} ${t.ticket.lead.lastName || ''}`.trim(),
        phone: t.ticket.lead.phoneNumber,
        address: t.ticket.lead.address || t.ticket.lead.street || 'Location not provided',
        customerId: null,
        startTime: t.startTime || null,
      };
    }
    if (t.ticket) {
      return {
        name: t.ticket.contactName || 'Guest Client',
        phone: t.ticket.contactPhone,
        address: 'Location not provided',
        customerId: null,
        startTime: t.startTime || null,
      };
    }
    return { name: 'N/A', phone: null, address: 'Location not provided', customerId: null, startTime: null };
  };

  const clientInfo = resolveActiveTaskClient(activeTask);
  const address = clientInfo.address;

  const handleTaskAction = async () => {
    if (!activeTask) return;
    const isStarted = activeTask.status === 'IN_PROGRESS';
    const nextStatus = isStarted ? 'COMPLETED' : 'IN_PROGRESS';
    setUpdating(true);
    try {
      // Capture GPS coordinate
      const loc = await getCurrentLocation();
      const payload: any = { status: nextStatus };
      if (loc) {
        payload.lat = loc.latitude;
        payload.lon = loc.longitude;
      }

      await apiRequest(`/tasks/${activeTask.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      showAlert('Success', nextStatus === 'COMPLETED' ? 'Task marked as completed.' : 'Task started.');
      fetchDashboardData();
    } catch (error: any) {
      showAlert('Error', error.message || 'Unable to update task. Make sure GPS is enabled.');
    } finally {
      setUpdating(false);
    }
  };

  const handleOpenMaps = () => {
    if (address === 'Location not provided') return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    Linking.openURL(url).catch(() => {
      showAlert('Error', 'Unable to open Google Maps.');
    });
  };

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <Header
        subtitle="Welcome back,"
        title={user?.name || 'Field Staff'}
        showNotification={false}
        showProfilePic={true}
      />

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Greeting Banner */}
          <Animated.View style={{ opacity: headerFade, transform: [{ translateY: headerSlide }] }}>
            <LinearGradient
              colors={[theme.colors.primary, '#8B5CF6'] as [string, string, ...string[]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.greetingBanner}
            >
              <View style={styles.greetingContent}>
                <Text style={styles.greetingText}>{getGreeting()} 👋</Text>
                <Text style={styles.greetingName}>{user?.name || 'Field Staff'}</Text>
                <Text style={styles.greetingSummary}>
                  You have {pendingTasks.length} pending {pendingTasks.length === 1 ? 'task' : 'tasks'} today
                </Text>
              </View>
              <View style={styles.greetingIcon}>
                <MaterialIcons name="engineering" size={48} color="rgba(255,255,255,0.3)" />
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            <AnimatedStatCard icon="assignment" value={pendingTasks.length} label="Open Tasks" color={theme.colors.primary} delay={100} theme={theme} />
            <AnimatedStatCard icon="check-circle" value={completedTasks.length} label="Completed" color="#10B981" delay={200} theme={theme} />
            <AnimatedStatCard icon="support-agent" value={ticketCount} label="Tickets" color="#3B82F6" delay={300} theme={theme} />
            <AnimatedStatCard icon="inventory" value={inventoryCount} label="Inventory" color="#F59E0B" delay={400} theme={theme} />
          </View>

          {/* Map Section */}
          <Text style={styles.sectionTitle}>Task Locations Map</Text>
          <View style={styles.mapContainer}>
            {locationPermission === false ? (
              <View style={styles.mapPlaceholder}>
                <MaterialIcons name="location-off" size={40} color={theme.colors.textSecondary} />
                <Text style={styles.mapPlaceholderText}>Location permission is required to view the map.</Text>
              </View>
            ) : !currentLocation ? (
              <View style={styles.mapPlaceholder}>
                <ActivityIndicator color={theme.colors.primary} />
                <Text style={styles.mapPlaceholderText}>Locating device...</Text>
              </View>
            ) : (
              <MapView
                provider={PROVIDER_DEFAULT}
                style={StyleSheet.absoluteFillObject}
                initialRegion={{
                  latitude: currentLocation.latitude,
                  longitude: currentLocation.longitude,
                  latitudeDelta: 0.05,
                  longitudeDelta: 0.05,
                }}
                showsUserLocation={true}
              >
                {/* Current User Marker */}
                <Marker
                  coordinate={{
                    latitude: currentLocation.latitude,
                    longitude: currentLocation.longitude,
                  }}
                  title="My Location"
                  pinColor="blue"
                />

                {/* Tasks Markers */}
                {tasks.map((task) => {
                  const lead = task.customer?.lead || task.ticket?.lead || task.ticket?.customer?.lead;
                  const lat = task.startLat || task.completeLat || lead?.latitude || (lead?.metadata && (lead.metadata.latitude || lead.metadata.lat));
                  const lon = task.startLon || task.completeLon || lead?.longitude || (lead?.metadata && (lead.metadata.longitude || lead.metadata.lon));

                  if (lat && lon) {
                    return (
                      <Marker
                        key={`task-marker-${task.id}`}
                        coordinate={{
                          latitude: Number(lat),
                          longitude: Number(lon),
                        }}
                        title={task.title}
                        description={lead?.firstName ? `${lead.firstName} ${lead.lastName}` : ''}
                        onCalloutPress={() => {
                          navigation.navigate('TasksTab', { screen: 'TaskDetails', params: { taskId: task.id } });
                        }}
                      />
                    );
                  }
                  return null;
                })}
              </MapView>
            )}
          </View>

          {/* Active Job Card */}
          <Text style={styles.sectionTitle}>Current Assigned Job</Text>
          {activeTask ? (
            <View style={[styles.jobCard, theme.shadows.premium]}>
              <View style={styles.jobHeader}>
                <View style={styles.jobInfo}>
                  <Text style={styles.jobTitle}>{activeTask.title}</Text>
                  <Text style={styles.jobSubtitle}>
                    {activeTask.ticket?.ticketNumber ? `Ticket ${activeTask.ticket.ticketNumber}` : `Task #${activeTask.id}`}
                  </Text>
                </View>
                <View style={[styles.priorityBadge, { backgroundColor: activeTask.priority === 'HIGH' ? '#FEE2E2' : '#DBEAFE' }]}>
                  <View style={[styles.priorityDot, { backgroundColor: activeTask.priority === 'HIGH' ? '#EF4444' : theme.colors.primary }]} />
                  <Text style={[styles.priorityText, { color: activeTask.priority === 'HIGH' ? '#DC2626' : theme.colors.primary }]}>
                    {activeTask.priority}
                  </Text>
                </View>
              </View>

              {/* Client Info */}
              <View style={styles.clientRowInline}>
                <View style={styles.clientIconBg}>
                  <MaterialIcons name="person" size={16} color={theme.colors.primary} />
                </View>
                <Text style={styles.clientTextInline}>
                  {clientInfo.name || 'N/A'} {clientInfo.customerId ? `(${clientInfo.customerId})` : ''}
                </Text>
              </View>

              {/* Client Phone */}
              {!!clientInfo.phone && (
                <TouchableOpacity 
                  style={styles.clientRowInline} 
                  onPress={() => Linking.openURL(`tel:${clientInfo.phone}`).catch(() => {})}
                  activeOpacity={0.7}
                >
                  <View style={[styles.clientIconBg, { backgroundColor: theme.colors.primaryContainer + '30' }]}>
                    <MaterialIcons name="phone" size={16} color={theme.colors.primary} />
                  </View>
                  <Text style={[styles.clientTextInline, { color: theme.colors.primary, fontWeight: '700' }]}>
                    {clientInfo.phone}
                  </Text>
                </TouchableOpacity>
              )}

              {/* Scheduled Time */}
              {!!clientInfo.startTime && (
                <View style={styles.clientRowInline}>
                  <View style={styles.clientIconBg}>
                    <MaterialIcons name="access-time" size={16} color={theme.colors.textSecondary} />
                  </View>
                  <Text style={[styles.clientTextInline, { color: theme.colors.primary, fontWeight: '600' }]}>
                    Scheduled: {formatDate(clientInfo.startTime)} {new Date(clientInfo.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              )}

              {/* Location Container */}
              <TouchableOpacity style={styles.locationContainer} onPress={handleOpenMaps} activeOpacity={0.7}>
                <View style={styles.locationIconBg}>
                  <MaterialIcons name="map" size={16} color={theme.colors.primary} />
                </View>
                <Text style={styles.locationText}>{address}</Text>
                <MaterialIcons name="chevron-right" size={18} color={theme.colors.primary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.completeButton, updating && styles.completeButtonDisabled]}
                onPress={handleTaskAction}
                disabled={updating}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={activeTask.status === 'IN_PROGRESS' ? ['#10B981', '#059669'] : ['#3B82F6', '#4F46E5']}
                  style={styles.completeButtonGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {updating ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : activeTask.status === 'IN_PROGRESS' ? (
                    <>
                      <MaterialIcons name="check-circle" size={20} color="#fff" style={{ marginRight: 6 }} />
                      <Text style={styles.completeButtonText}>Mark as Completed</Text>
                    </>
                  ) : (
                    <>
                      <MaterialIcons name="play-arrow" size={20} color="#fff" style={{ marginRight: 6 }} />
                      <Text style={styles.completeButtonText}>Start Task</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconBg}>
                <MaterialIcons name="assignment-turned-in" size={32} color={theme.colors.textSecondary} />
              </View>
              <Text style={styles.emptyTitle}>All Caught Up! 🎉</Text>
              <Text style={styles.emptyText}>No open tasks assigned to you right now.</Text>
            </View>
          )}

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionGrid}>
            <AnimatedQuickAction icon="person-add" label="Add Customer" colors={['#10B981', '#059669']} onPress={() => navigation.navigate('AddCustomer')} delay={100} theme={theme} />
            <AnimatedQuickAction icon="assignment" label="My Tasks" colors={['#3B82F6', '#2563EB']} onPress={() => navigation.navigate('TasksTab')} delay={200} theme={theme} />
            <AnimatedQuickAction icon="support-agent" label="Tickets" colors={['#8B5CF6', '#7C3AED']} onPress={() => navigation.navigate('TicketsTab')} delay={300} theme={theme} />
            <AnimatedQuickAction icon="contacts" label="Leads" colors={['#EC4899', '#DB2777']} onPress={() => navigation.navigate('LeadsTab' as any)} delay={400} theme={theme} />
            <AnimatedQuickAction icon="search" label="Search" colors={['#F59E0B', '#D97706']} onPress={() => navigation.navigate('CustomerSearch')} delay={500} theme={theme} />
            <AnimatedQuickAction icon="inventory" label="Profile" colors={['#06B6D4', '#0891B2']} onPress={() => navigation.navigate('ProfileTab')} delay={600} theme={theme} />
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.containerPadding,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 120 : 100,
  },

  // ── Greeting Banner ──
  greetingBanner: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  greetingContent: { flex: 1 },
  greetingText: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  greetingName: { fontSize: 22, fontWeight: '900', color: '#fff', marginTop: 4 },
  greetingSummary: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 8 },
  greetingIcon: { marginLeft: 12 },

  // ── Stats ──
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
    ...theme.shadows.soft,
  },
  statIconBg: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.textPrimary,
    marginVertical: 2,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    textAlign: 'center',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },

  // ── Section Title ──
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 12,
    marginTop: 4,
  },

  // ── Job Card ──
  jobCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
    marginBottom: 24,
    ...theme.shadows.premium,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  jobInfo: {
    flex: 1,
    marginRight: 12,
  },
  jobTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  jobSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 5,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase' as const,
  },
  jobDesc: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 22,
    marginBottom: 16,
  },
  clientRowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  clientIconBg: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clientTextInline: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginLeft: 10,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(59,130,246,0.05)',
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(59,130,246,0.12)',
  },
  locationIconBg: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: theme.isDark ? 'rgba(96,165,250,0.15)' : 'rgba(59,130,246,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.textPrimary,
    marginHorizontal: 10,
    fontWeight: '500',
  },
  completeButton: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  completeButtonDisabled: {
    opacity: 0.6,
  },
  completeButtonGradient: {
    flexDirection: 'row',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
  },

  // ── Empty Card ──
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    padding: 32,
    borderWidth: 1,
    borderColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    ...theme.shadows.soft,
  },
  emptyIconBg: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },

  // ── Quick Actions ──
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionCard: {
    width: (SCREEN_WIDTH - theme.spacing.containerPadding * 2 - 20) / 3,
    height: 105,
    borderRadius: 18,
    overflow: 'hidden',
    ...theme.shadows.soft,
  },
  actionGradient: {
    flex: 1,
    padding: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
  },

  // ── Map ──
  mapContainer: {
    height: 200,
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
    marginBottom: 24,
    ...theme.shadows.premium,
  },
  mapPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  mapPlaceholderText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
});
