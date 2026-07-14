import React, { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator, StyleSheet, Text, View, ScrollView,
  TouchableOpacity, Linking, Platform, Animated, RefreshControl
} from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import { HomeStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { useAlert } from '../components/ui/AlertProvider';
import { apiRequest, formatDate } from '../api/client';
import { LinearGradient } from 'expo-linear-gradient';

type CustomerDetailsScreenProps = StackScreenProps<any, 'CustomerDetails'>;

// ── Helpers ──
const formatBytes = (bytes: number): string => {
  if (!bytes || bytes <= 0) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
};

const formatDuration = (seconds: number): string => {
  if (!seconds) return 'N/A';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const formatPrice = (price: any): string => {
  if (!price && price !== 0) return 'N/A';
  return `Rs ${Number(price).toLocaleString('en-IN')}`;
};

export const CustomerDetailsScreen: React.FC<CustomerDetailsScreenProps> = ({ route, navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const { showAlert } = useAlert();

  const { customerId } = route.params as any;
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'network' | 'radius' | 'acs' | 'devices' | 'billing'>('overview');

  // Radius History States
  const [radiusUser, setRadiusUser] = useState<string>('');
  const [radiusSessions, setRadiusSessions] = useState<any[]>([]);
  const [radiusLoading, setRadiusLoading] = useState(false);

  // ACS Live TR069 States
  const [selectedOntSerial, setSelectedOntSerial] = useState<string>('');
  const [acsInfo, setAcsInfo] = useState<any>(null);
  const [acsWan, setAcsWan] = useState<any[]>([]);
  const [acsWlan, setAcsWlan] = useState<any[]>([]);
  const [acsLan, setAcsLan] = useState<any>(null);
  const [acsNeighbors, setAcsNeighbors] = useState<any[]>([]);
  const [acsLoading, setAcsLoading] = useState(false);
  const [acsSubTab, setAcsSubTab] = useState<'info' | 'wan' | 'wifi' | 'lan' | 'hosts'>('info');

  // WAN & Wifi password visibility toggles
  const [showWanPasswordIdx, setShowWanPasswordIdx] = useState<number | null>(null);
  const [showWifiPasswordIdx, setShowWifiPasswordIdx] = useState<number | null>(null);

  const fetchCustomerDetails = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      const response = await apiRequest<any>(`/customer/${customerId}`);
      const data = response?.data || response;
      setCustomer(data);

      // Set default connection user for Radius
      const users = data?.connectionUsers || [];
      if (users.length > 0 && !radiusUser) {
        setRadiusUser(users[0].username);
      }

      // Set default ONT serial for ACS
      const ontDevice = data?.devices?.find((d: any) => d.deviceType === 'ONT' && d.serialNumber);
      if (ontDevice && !selectedOntSerial) {
        setSelectedOntSerial(ontDevice.serialNumber);
      }
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to load customer details.');
      if (!isRefresh) navigation.goBack();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchRadiusSessions = useCallback(async (username: string) => {
    if (!username) return;
    setRadiusLoading(true);
    try {
      // route is /services/radius/act/:username
      const res = await apiRequest<any>(`/services/radius/act/${username}`);
      setRadiusSessions(Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
    } catch (err: any) {
      console.warn('Radius sessions fetch failed:', err);
    } finally {
      setRadiusLoading(false);
    }
  }, []);

  const fetchAcsDetails = useCallback(async (serial: string) => {
    if (!serial) return;
    setAcsLoading(true);
    try {
      const [infoRes, wanRes, wlanRes, lanRes, neighborRes] = await Promise.allSettled([
        apiRequest<any>(`/services/genieacs/devices/${serial}/deviceinfo`),
        apiRequest<any>(`/services/genieacs/devices/${serial}/waninfo`),
        apiRequest<any>(`/services/genieacs/devices/${serial}/wlaninfo`),
        apiRequest<any>(`/services/genieacs/devices/${serial}/laninfo`),
        apiRequest<any>(`/services/genieacs/devices/${serial}/connected-devices-info`)
      ]);

      setAcsInfo(infoRes.status === 'fulfilled' ? infoRes.value?.data || infoRes.value : null);
      setAcsWan(wanRes.status === 'fulfilled' && Array.isArray(wanRes.value?.data?.wanConnections) ? wanRes.value.data.wanConnections : []);
      setAcsWlan(
        wlanRes.status === 'fulfilled' && Array.isArray(wlanRes.value?.data?.ssidList)
          ? wlanRes.value.data.ssidList
          : wlanRes.status === 'fulfilled' && Array.isArray(wlanRes.value?.data?.wlanConfig)
          ? wlanRes.value.data.wlanConfig
          : wlanRes.status === 'fulfilled' && Array.isArray(wlanRes.value?.data)
          ? wlanRes.value.data
          : []
      );
      setAcsLan(lanRes.status === 'fulfilled' ? lanRes.value?.data || lanRes.value : null);
      
      const rawNeighbors = neighborRes.status === 'fulfilled'
        ? (neighborRes.value?.data?.connectedDevices || neighborRes.value?.data?.hosts || neighborRes.value?.data || neighborRes.value || [])
        : [];
      setAcsNeighbors(Array.isArray(rawNeighbors) ? rawNeighbors : []);
    } catch (err: any) {
      console.warn('ACS details fetch failed:', err);
    } finally {
      setAcsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomerDetails();
  }, [customerId]);

  useEffect(() => {
    if (activeTab === 'radius' && radiusUser) {
      fetchRadiusSessions(radiusUser);
    }
  }, [activeTab, radiusUser, fetchRadiusSessions]);

  useEffect(() => {
    if (activeTab === 'acs' && selectedOntSerial) {
      fetchAcsDetails(selectedOntSerial);
    }
  }, [activeTab, selectedOntSerial, fetchAcsDetails]);

  const handleCall = (phone: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => showAlert('Error', 'Unable to make phone call.'));
  };

  const handleEmail = (email: string) => {
    if (!email) return;
    Linking.openURL(`mailto:${email}`).catch(() => showAlert('Error', 'Unable to open email.'));
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  if (!customer) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Customer not found</Text>
      </View>
    );
  }

  // ── Extract fields ──
  const fullName = `${customer.firstName || ''} ${customer.middleName || ''} ${customer.lastName || ''}`.replace(/\s+/g, ' ').trim() || 'No Name';
  const status = String(customer.status || 'draft').toUpperCase();
  const latestSubscription = customer.customerSubscriptions?.[0];
  const serviceDetail = customer.serviceDetails?.[0];
  const olt = serviceDetail?.olt;
  const splitter = serviceDetail?.splitter;
  const vlanDetails = serviceDetail?.vlans || [];

  const getStatusColor = (s: string) => {
    switch (s) {
      case 'ACTIVE': return { bg: '#D1FAE5', text: '#059669' };
      case 'INACTIVE': case 'EXPIRED': return { bg: '#FEE2E2', text: '#DC2626' };
      case 'SUSPENDED': return { bg: '#FEF3C7', text: '#D97706' };
      default: return { bg: '#E0E7FF', text: '#4F46E5' };
    }
  };

  const statusColors = getStatusColor(status);

  const getConnectionType = (): string => {
    if (!serviceDetail) return 'Not Provisioned';
    return serviceDetail.connectionType || serviceDetail.serviceType || 'Fiber (FTTH)';
  };

  const daysUntilExpiry = latestSubscription?.planEnd
    ? Math.ceil((new Date(latestSubscription.planEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  // ── Helper UI components ──
  const renderDetailRow = (label: string, value: any, options?: { color?: string; mono?: boolean }) => (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, options?.color ? { color: options.color } : null, options?.mono ? { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' } : null]}>
        {value || 'N/A'}
      </Text>
    </View>
  );

  const renderBadge = (text: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    const colors = {
      success: { bg: '#D1FAE5', text: '#059669' },
      error: { bg: '#FEE2E2', text: '#DC2626' },
      warning: { bg: '#FEF3C7', text: '#D97706' },
      info: { bg: '#DBEAFE', text: '#2563EB' },
    };
    const c = colors[variant];
    return (
      <View style={[styles.badge, { backgroundColor: c.bg }]}>
        <Text style={[styles.badgeText, { color: c.text }]}>{text}</Text>
      </View>
    );
  };

  const renderSectionCard = (title: string, icon: string, children: React.ReactNode, gradientColors?: string[], key?: string | number) => (
    <View style={styles.sectionCard} key={key}>
      <LinearGradient
        colors={(gradientColors || [theme.isDark ? '#1E293B' : '#F8FAFC', theme.isDark ? '#1E293B' : '#F1F5F9']) as [string, string, ...string[]]}
        style={styles.sectionGradient}
      >
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIconContainer}>
            <MaterialIcons name={icon as any} size={18} color={theme.colors.primary} />
          </View>
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        {children}
      </LinearGradient>
    </View>
  );

  // ── Tab Content Renderers ──

  const renderOverviewTab = () => (
    <>
      {/* Account Details */}
      {renderSectionCard('Account Details', 'person', (
        <>
          {renderDetailRow('Customer ID', customer.customerUniqueId || `CUST-${String(customer.id).padStart(3, '0')}`)}
          {renderDetailRow('Primary Username', customer.connectionUsers?.[0]?.username || 'N/A')}
          {renderDetailRow('ID Number', customer.idNumber)}
          {renderDetailRow('PAN Number', customer.panNo)}
          {renderDetailRow('Full Name', fullName)}
          {renderDetailRow('Email Address', customer.email, { color: '#3B82F6' })}
          <TouchableOpacity onPress={() => handleCall(customer.phoneNumber)}>
            {renderDetailRow('Phone Number', customer.phoneNumber, { color: theme.colors.primary })}
          </TouchableOpacity>
          {customer.secondaryPhone && renderDetailRow('Secondary Phone', customer.secondaryPhone)}
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Account Status</Text>
            {renderBadge(status, status === 'ACTIVE' ? 'success' : status === 'INACTIVE' || status === 'EXPIRED' ? 'error' : 'warning')}
          </View>
          {renderDetailRow('Registration Date', formatDate(customer.createdAt))}
          {renderDetailRow('Last Updated', formatDate(customer.updatedAt))}
        </>
      ))}

      {/* Subscription & Billing */}
      {renderSectionCard('Subscription & Billing', 'credit-card', (
        <>
          {renderDetailRow('Current Package', customer.subscribedPkg?.packageName)}
          {renderDetailRow('Package Price', formatPrice(customer.subscribedPkg?.price))}
          {renderDetailRow('Billing Cycle', customer.subscribedPkg?.packageDuration)}
          {renderDetailRow('Subscription Type', customer.isRechargeable ? 'Rechargeable' : 'Standard')}
          {latestSubscription && (
            <>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Current Status</Text>
                {renderBadge(
                  latestSubscription.isPaused ? 'PAUSED' : latestSubscription.isTrial ? 'TRIAL' : 'ACTIVE',
                  latestSubscription.isPaused ? 'warning' : 'success'
                )}
              </View>
              {renderDetailRow('Plan Start', formatDate(latestSubscription.planStart))}
              {renderDetailRow('Plan End', formatDate(latestSubscription.planEnd))}
              {daysUntilExpiry !== null && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Days Remaining</Text>
                  <Text style={[styles.detailValue, { color: daysUntilExpiry < 7 ? '#EF4444' : daysUntilExpiry < 30 ? '#F59E0B' : '#10B981', fontWeight: '800' }]}>
                    {daysUntilExpiry} days
                  </Text>
                </View>
              )}
            </>
          )}
        </>
      ))}

      {/* Connection Information */}
      {renderSectionCard('Connection Information', 'wifi', (
        <>
          {renderDetailRow('Connection Type', getConnectionType())}
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Provisioning Status</Text>
            {renderBadge(
              serviceDetail ? 'ACTIVE' : 'PENDING',
              serviceDetail ? 'success' : 'warning'
            )}
          </View>
          {renderDetailRow('Assigned Package', customer.packagePrice?.packageName)}
          {renderDetailRow('Subscribed Package', customer.subscribedPkg?.packageName)}
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>ONT Status (ACS)</Text>
            {renderBadge(
              String(customer.ontRealtimeStatus || 'N/A').toUpperCase(),
              String(customer.ontRealtimeStatus || '').toLowerCase() === 'online' ? 'success' : 'error'
            )}
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Radius Link</Text>
            {renderBadge(
              String(customer.radiusRealtimeStatus || 'N/A').toUpperCase(),
              String(customer.radiusRealtimeStatus || '').toLowerCase() === 'online' ? 'success' : 'error'
            )}
          </View>
        </>
      ))}

      {/* Location Information */}
      {renderSectionCard('Location Information', 'location-on', (
        <>
          {renderDetailRow('Street', customer.street)}
          {renderDetailRow('City', customer.city)}
          {renderDetailRow('District', customer.district)}
          {renderDetailRow('State', customer.state)}
          {renderDetailRow('Zip Code', customer.zipCode)}
        </>
      ))}
    </>
  );

  const renderNetworkTab = () => (
    <>
      {/* OLT Details */}
      {olt && renderSectionCard('OLT Device', 'dns', (
        <>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>OLT Name</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.detailValue}>{olt.name}</Text>
              {renderBadge(olt.status || 'N/A', String(olt.status || '').toLowerCase() === 'online' ? 'success' : 'error')}
            </View>
          </View>
          {renderDetailRow('Model', olt.model)}
          {renderDetailRow('IP Address', olt.ipAddress, { mono: true })}
          {renderDetailRow('Vendor', olt.vendor)}
          {renderDetailRow('Ports', `${olt.usedPorts || 0}/${olt.totalPorts || 0} used`)}
          {serviceDetail?.oltPort && renderDetailRow('OLT Port', serviceDetail.oltPort)}
        </>
      ))}

      {/* Splitter Details */}
      {splitter && renderSectionCard('Splitter', 'call-split', (
        <>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Splitter Name</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.detailValue}>{splitter.name}</Text>
              {renderBadge(splitter.status || 'active', splitter.status === 'active' ? 'success' : 'error')}
            </View>
          </View>
          {renderDetailRow('Splitter ID', splitter.splitterId)}
          {renderDetailRow('Splitter Ratio', splitter.ratio)}
          {renderDetailRow('Splitter Type', splitter.type)}
          {renderDetailRow('Ports Info', `${splitter.usedPorts || 0}/${splitter.totalPorts || 0} used`)}
          {renderDetailRow('Location', splitter.location?.site || 'N/A')}
          {serviceDetail?.splitterPort && renderDetailRow('Splitter Port', serviceDetail.splitterPort)}
        </>
      ))}

      {/* VLANs */}
      {vlanDetails.length > 0 && renderSectionCard('VLANs', 'lan', (
        <>
          {vlanDetails.map((vlan: any) => (
            <View key={vlan.id} style={styles.vlanItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.vlanTitle}>VLAN {vlan.vlanId} - {vlan.name}</Text>
                {vlan.description && <Text style={styles.vlanDesc}>{vlan.description}</Text>}
                {vlan.gemIndex && <Text style={styles.vlanDesc}>GEM: {vlan.gemIndex}</Text>}
              </View>
              {renderBadge(vlan.status || 'active', vlan.status === 'active' ? 'success' : 'error')}
            </View>
          ))}
        </>
      ))}

      {/* PPPoE Accounts */}
      {customer.connectionUsers?.length > 0 && renderSectionCard('Connection Users (PPPoE)', 'vpn-key', (
        <>
          {customer.connectionUsers.map((cu: any, idx: number) => (
            <View key={cu.id || idx} style={styles.vlanItem}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.colors.textPrimary }}>{cu.username}</Text>
                <Text style={styles.vlanDesc}>Type: {cu.loginType || 'PPPoE'} • Status: {cu.status}</Text>
              </View>
              {renderBadge(cu.status || 'active', cu.status === 'active' ? 'success' : 'error')}
            </View>
          ))}
        </>
      ))}
    </>
  );

  const renderRadiusTab = () => {
    const connectionUsers = customer.connectionUsers || [];

    // Calculate aggregations
    let totalDl = 0;
    let totalUl = 0;
    radiusSessions.forEach((s: any) => {
      totalDl += Number(s.acctoutputoctets || 0);
      totalUl += Number(s.acctinputoctets || 0);
    });

    return (
      <>
        {/* Username selector if multiple */}
        {connectionUsers.length > 0 && (
          <View style={styles.radiusSelectorRow}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary }}>PPPoE Username:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingLeft: 8 }}>
              {connectionUsers.map((u: any) => (
                <TouchableOpacity
                  key={u.id}
                  style={[styles.userPill, radiusUser === u.username && styles.userPillActive]}
                  onPress={() => setRadiusUser(u.username)}
                >
                  <Text style={[styles.userPillText, radiusUser === u.username && styles.userPillTextActive]}>
                    {u.username}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Aggregated totals */}
        <View style={styles.totalsContainer}>
          <View style={styles.totalBox}>
            <Text style={styles.totalBoxVal}>{radiusSessions.length}</Text>
            <Text style={styles.totalBoxLabel}>Total Sessions</Text>
          </View>
          <View style={styles.totalBox}>
            <Text style={[styles.totalBoxVal, { color: '#059669' }]}>{formatBytes(totalDl)}</Text>
            <Text style={styles.totalBoxLabel}>Total DL Traffic</Text>
          </View>
          <View style={styles.totalBox}>
            <Text style={[styles.totalBoxVal, { color: '#2563EB' }]}>{formatBytes(totalUl)}</Text>
            <Text style={styles.totalBoxLabel}>Total UL Traffic</Text>
          </View>
        </View>

        {/* Session history */}
        <Text style={styles.subSectionTitle}>Session History logs</Text>
        {radiusLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 24 }} />
        ) : radiusSessions.length > 0 ? (
          radiusSessions.map((session: any, idx: number) => {
            const start = session.acctstarttime ? new Date(session.acctstarttime).toLocaleString() : 'N/A';
            const stop = session.acctstoptime ? new Date(session.acctstoptime).toLocaleString() : 'Active Session';
            const dl = formatBytes(session.acctoutputoctets);
            const ul = formatBytes(session.acctinputoctets);
            const duration = formatDuration(session.acctsessiontime);

            return (
              <View key={session.radacctid || idx} style={[styles.sessionCard, theme.shadows.soft]}>
                <View style={styles.sessionHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={[styles.statusDot, { backgroundColor: session.acctstoptime ? '#9CA3AF' : '#10B981' }]} />
                    <Text style={{ fontWeight: '800', fontSize: 13, color: theme.colors.textPrimary }}>
                      {session.acctstoptime ? 'CLOSED SESSION' : 'LIVE ONLINE'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: theme.colors.primary }}>
                    IP: {session.framedipaddress || 'N/A'}
                  </Text>
                </View>
                <View style={styles.divider} />
                {renderDetailRow('Start Time', start)}
                {renderDetailRow('End Time', stop)}
                {renderDetailRow('Online Duration', duration)}
                {renderDetailRow('Download (Rx)', dl, { color: '#059669' })}
                {renderDetailRow('Upload (Tx)', ul, { color: '#2563EB' })}
                {renderDetailRow('Calling MAC', session.callingstationid, { mono: true })}
                {renderDetailRow('NAS IP Address', session.nasipaddress, { mono: true })}
                {session.acctterminatecause && renderDetailRow('Terminate Cause', session.acctterminatecause)}
              </View>
            );
          })
        ) : (
          <View style={styles.emptySection}>
            <MaterialIcons name="cloud-off" size={40} color={theme.colors.textSecondary} />
            <Text style={styles.emptySectionText}>No RADIUS sessions found for this username.</Text>
          </View>
        )}
      </>
    );
  };

  const renderAcsTab = () => {
    const ontDevices = customer.devices?.filter((d: any) => d.deviceType === 'ONT') || [];

    if (ontDevices.length === 0) {
      return (
        <View style={styles.emptySection}>
          <MaterialIcons name="router" size={40} color={theme.colors.textSecondary} />
          <Text style={styles.emptySectionText}>No ONT devices registered under this customer for ACS management.</Text>
        </View>
      );
    }

    const currentOnt = ontDevices.find((d: any) => d.serialNumber === selectedOntSerial) || ontDevices[0];
    const info = acsInfo?.deviceInfo || acsInfo;
    const rxPower = info?.rxPower || acsInfo?.rxPower || 'N/A';
    const rxPowerWarning = rxPower && rxPower !== 'N/A' ? (() => {
      const num = parseFloat(rxPower.replace(/[^0-9.-]/g, ''));
      if (isNaN(num)) return null;
      if (num < -27) return { text: 'Low signal! High fiber loss.', color: '#EF4444', icon: 'warning' };
      if (num > -8) return { text: 'Signal power too high!', color: '#EF4444', icon: 'error' };
      return { text: 'Healthy fiber signal.', color: '#10B981', icon: 'check-circle' };
    })() : null;

    return (
      <>
        {/* Device selector if multiple */}
        {ontDevices.length > 1 && (
          <View style={styles.radiusSelectorRow}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary }}>Select Device:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingLeft: 8 }}>
              {ontDevices.map((d: any) => (
                <TouchableOpacity
                  key={d.serialNumber}
                  style={[styles.userPill, selectedOntSerial === d.serialNumber && styles.userPillActive]}
                  onPress={() => setSelectedOntSerial(d.serialNumber)}
                >
                  <Text style={[styles.userPillText, selectedOntSerial === d.serialNumber && styles.userPillTextActive]}>
                    {d.brand} {d.model || ''} ({d.serialNumber})
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Live Reload Button */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: theme.colors.textSecondary, textTransform: 'uppercase' }}>
            Live ONT Status
          </Text>
          <TouchableOpacity
            style={styles.refreshAcsBtn}
            onPress={() => fetchAcsDetails(selectedOntSerial || currentOnt.serialNumber)}
            disabled={acsLoading}
          >
            <MaterialIcons name="refresh" size={16} color="#fff" />
            <Text style={styles.refreshAcsBtnText}>{acsLoading ? 'Syncing...' : 'Sync Live'}</Text>
          </TouchableOpacity>
        </View>

        {acsLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* ACS Sub Tab Buttons */}
            <View style={styles.acsSubTabBar}>
              {(['info', 'wan', 'wifi', 'lan', 'hosts'] as const).map(tab => (
                <TouchableOpacity
                  key={tab}
                  style={[styles.acsSubTabItem, acsSubTab === tab && styles.acsSubTabItemActive]}
                  onPress={() => setAcsSubTab(tab)}
                >
                  <Text style={[styles.acsSubTabLabel, acsSubTab === tab && styles.acsSubTabLabelActive]}>
                    {tab === 'info' ? 'Basic' : tab === 'wan' ? 'WAN' : tab === 'wifi' ? 'WiFi' : tab === 'lan' ? 'LAN' : 'Clients'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Sub Tab: Basic Info */}
            {acsSubTab === 'info' && (
              <>
                {rxPowerWarning && (
                  <View style={[styles.warningBox, { backgroundColor: rxPowerWarning.color + '15', borderColor: rxPowerWarning.color }]}>
                    <MaterialIcons name={rxPowerWarning.icon as any} size={18} color={rxPowerWarning.color} />
                    <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: rxPowerWarning.color }}>
                      {rxPowerWarning.text} (Rx Power: {rxPower})
                    </Text>
                  </View>
                )}

                {renderSectionCard('ONT Hardware Details', 'developer-board', (
                  <>
                    {renderDetailRow('Serial Number', info?.serialNumber || selectedOntSerial || currentOnt.serialNumber, { mono: true })}
                    {renderDetailRow('Device Model', info?.modelName || currentOnt.model)}
                    {renderDetailRow('Manufacturer', info?.manufacturer || currentOnt.brand)}
                    {renderDetailRow('Hardware Version', info?.hardwareVersion || 'N/A')}
                    {renderDetailRow('Software Version', info?.softwareVersion || 'N/A')}
                    {renderDetailRow('System Uptime', info?.uptime || acsInfo?.uptime || 'N/A')}
                    {renderDetailRow('Optical Rx Power', rxPower || 'N/A', { color: rxPowerWarning?.color })}
                    {renderDetailRow('CPU Temperature', info?.cpuTemp ? `${info.cpuTemp} °C` : 'N/A')}
                    {renderDetailRow('CPU Usage', info?.cpuUsage ? `${info.cpuUsage}%` : 'N/A')}
                    {renderDetailRow('Total Memory', info?.memoryTotal ? `${(Number(info.memoryTotal)/1024).toFixed(0)} MB` : 'N/A')}
                    {renderDetailRow('Free Memory', info?.memoryFree ? `${(Number(info.memoryFree)/1024).toFixed(0)} MB` : 'N/A')}
                  </>
                ))}
              </>
            )}

            {/* Sub Tab: WAN Connections */}
            {acsSubTab === 'wan' && (
              <>
                {acsWan.length > 0 ? acsWan.map((wan: any, idx: number) => {
                  const hasPw = !!wan.parameters?.Password || !!wan.parameters?.X_CMS_Password;
                  const isPwVisible = showWanPasswordIdx === idx;
                  const pwText = wan.parameters?.Password || wan.parameters?.X_CMS_Password || '';

                  return renderSectionCard(`WAN: ${wan.name || `Interface ${idx + 1}`}`, 'settings-ethernet', (
                    <View>
                      {renderDetailRow('Addressing Type', wan.type || 'PPP')}
                      {renderDetailRow('IP Address', wan.externalIPAddress, { mono: true })}
                      {renderDetailRow('Subnet Mask', wan.subnetMask, { mono: true })}
                      {renderDetailRow('Default Gateway', wan.defaultGateway, { mono: true })}
                      {renderDetailRow('MAC Address', wan.macAddress, { mono: true })}
                      {wan.username && renderDetailRow('PPPoE Username', wan.username)}
                      {hasPw && (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>PPPoE Password</Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={[styles.detailValue, { fontWeight: '700' }]}>
                              {isPwVisible ? pwText : '••••••••'}
                            </Text>
                            <TouchableOpacity onPress={() => setShowWanPasswordIdx(isPwVisible ? null : idx)}>
                              <MaterialIcons name={isPwVisible ? 'visibility-off' : 'visibility'} size={16} color={theme.colors.primary} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}
                      {wan.dnsServers && renderDetailRow('DNS Servers', wan.dnsServers)}
                      {wan.connectionStatus && (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Link Status</Text>
                          {renderBadge(wan.connectionStatus, String(wan.connectionStatus).toLowerCase() === 'connected' ? 'success' : 'error')}
                        </View>
                      )}
                    </View>
                  ), undefined, idx);
                }) : (
                  <View style={styles.emptySection}>
                    <MaterialIcons name="portable-wifi-off" size={40} color={theme.colors.textSecondary} />
                    <Text style={styles.emptySectionText}>No WAN connections returned from live ACS sync.</Text>
                  </View>
                )}
              </>
            )}

            {/* Sub Tab: WiFi / WLAN Configuration */}
            {acsSubTab === 'wifi' && (
              <>
                {acsWlan.length > 0 ? acsWlan.map((wifi: any, idx: number) => {
                  const isPwVisible = showWifiPasswordIdx === idx;
                  const ssidName = wifi.ssid || wifi.parameters?.SSID || 'WLAN Interface';
                  const wifiPassword = wifi.keyPassword || wifi.keyPassphrase || wifi.parameters?.X_CMS_KeyPassphrase || wifi.parameters?.['X_CT-COM_KeyPassphrase'] || wifi.parameters?.PreSharedKey || wifi.parameters?.KeyPassphrase || '';

                  return renderSectionCard(`SSID: ${ssidName}`, 'wifi', (
                    <View>
                      {renderDetailRow('SSID Index', wifi.index || idx + 1)}
                      {renderDetailRow('Frequency Band', wifi.band || (String(wifi.parameters?.Standard || '').includes('a') ? '5 GHz' : '2.4 GHz'))}
                      {renderDetailRow('Radio State', wifi.radioEnabled !== undefined ? (wifi.radioEnabled ? 'Enabled' : 'Disabled') : 'Enabled')}
                      {renderDetailRow('Broadcast SSID', wifi.ssidAdvertisementEnabled !== undefined ? (wifi.ssidAdvertisementEnabled ? 'Visible' : 'Hidden') : 'Visible')}
                      {renderDetailRow('Security Protocol', wifi.securityMode || wifi.parameters?.BeaconType || 'WPA2-PSK')}
                      {renderDetailRow('Channel Selection', wifi.channel || 'Auto')}
                      {!!wifiPassword && (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>SSID Password</Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={[styles.detailValue, { fontWeight: '700' }]}>
                              {isPwVisible ? wifiPassword : '••••••••'}
                            </Text>
                            <TouchableOpacity onPress={() => setShowWifiPasswordIdx(isPwVisible ? null : idx)}>
                              <MaterialIcons name={isPwVisible ? 'visibility-off' : 'visibility'} size={16} color={theme.colors.primary} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>SSID Status</Text>
                        {renderBadge(
                          wifi.status || (wifi.enable ? 'Enabled' : 'Disabled'),
                          wifi.enable || wifi.status === 'Up' ? 'success' : 'error'
                        )}
                      </View>
                    </View>
                  ), undefined, idx);
                }) : (
                  <View style={styles.emptySection}>
                    <MaterialIcons name="wifi-off" size={40} color={theme.colors.textSecondary} />
                    <Text style={styles.emptySectionText}>No WiFi SSIDs configured on this ONT device.</Text>
                  </View>
                )}
              </>
            )}

            {/* Sub Tab: LAN Info */}
            {acsSubTab === 'lan' && (
              <>
                {acsLan && Array.isArray(acsLan.lanInterfaces) && acsLan.lanInterfaces.length > 0 ? (
                  acsLan.lanInterfaces.map((iface: any, idx: number) => {
                    const portStatus = iface.status || 'Down';
                    const isUp = String(portStatus).toLowerCase() === 'up';

                    return renderSectionCard(`Port: ${iface.name || `LAN ${idx + 1}`}`, 'lan', (
                      <View>
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Port Status</Text>
                          {renderBadge(portStatus, isUp ? 'success' : 'error')}
                        </View>
                        {renderDetailRow('MAC Address', iface.macAddress || 'N/A', { mono: true })}
                        {renderDetailRow('Max Bit Rate', iface.maxBitRate ? `${iface.maxBitRate} Mbps` : 'N/A')}
                        {renderDetailRow('Duplex Mode', iface.duplexMode || 'N/A')}
                        {iface.loopStatus && renderDetailRow('Loop Status', iface.loopStatus)}
                        {iface.detectionStatus && renderDetailRow('Detection Status', iface.detectionStatus)}
                        
                        {iface.stats && (
                          <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: theme.colors.divider, paddingTop: 8 }}>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.colors.textSecondary, marginBottom: 4 }}>
                              Port Statistics
                            </Text>
                            {renderDetailRow('Bytes Sent', formatBytes(Number(iface.stats.bytesSent) || 0))}
                            {renderDetailRow('Bytes Received', formatBytes(Number(iface.stats.bytesReceived) || 0))}
                            {renderDetailRow('Packets Sent', (Number(iface.stats.packetsSent) || 0).toLocaleString())}
                            {renderDetailRow('Packets Received', (Number(iface.stats.packetsReceived) || 0).toLocaleString())}
                            {renderDetailRow('Errors (Sent/Recv)', `${iface.stats.errorsSent || 0} / ${iface.stats.errorsReceived || 0}`)}
                          </View>
                        )}
                      </View>
                    ), undefined, idx);
                  })
                ) : acsLan && (acsLan.ipAddress || acsLan.subnetMask) ? (
                  renderSectionCard('LAN Config', 'lan', (
                    <>
                      {renderDetailRow('LAN IP Address', acsLan.ipAddress || '192.168.1.1', { mono: true })}
                      {renderDetailRow('Subnet Mask', acsLan.subnetMask || '255.255.255.0', { mono: true })}
                      {renderDetailRow('DHCP Server Status', acsLan.dhcpServerEnabled !== undefined ? (acsLan.dhcpServerEnabled ? 'Active' : 'Inactive') : 'Active')}
                      {renderDetailRow('DHCP Start IP', acsLan.minAddress, { mono: true })}
                      {renderDetailRow('DHCP End IP', acsLan.maxAddress, { mono: true })}
                      {renderDetailRow('Lease Time', acsLan.leaseTime ? `${acsLan.leaseTime} seconds` : 'N/A')}
                    </>
                  ))
                ) : (
                  <View style={styles.emptySection}>
                    <MaterialIcons name="settings" size={40} color={theme.colors.textSecondary} />
                    <Text style={styles.emptySectionText}>No LAN configurations returned from live ACS sync.</Text>
                  </View>
                )}
              </>
            )}

            {/* Sub Tab: Connected Hosts/Clients */}
            {acsSubTab === 'hosts' && (
              <>
                {acsNeighbors.length > 0 ? (
                  renderSectionCard('Connected Neighbors', 'devices', (
                    <>
                      {acsNeighbors.map((host: any, idx: number) => (
                        <View key={idx} style={styles.neighborItem}>
                          <MaterialIcons name="laptop-mac" size={18} color={theme.colors.primary} />
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={{ fontWeight: '700', fontSize: 13, color: theme.colors.textPrimary }}>
                              {host.hostName || host.name || 'Unnamed Client'}
                            </Text>
                            <Text style={styles.vlanDesc}>IP: {host.ipAddress} • MAC: {host.macAddress}</Text>
                          </View>
                          {host.active !== undefined && (
                            renderBadge(host.active ? 'Active' : 'Offline', host.active ? 'success' : 'info')
                          )}
                        </View>
                      ))}
                    </>
                  ))
                ) : (
                  <View style={styles.emptySection}>
                    <MaterialIcons name="devices" size={40} color={theme.colors.textSecondary} />
                    <Text style={styles.emptySectionText}>No active connected client devices discovered on LAN/WiFi.</Text>
                  </View>
                )}
              </>
            )}
          </>
        )}
      </>
    );
  };

  const renderBillingTab = () => (
    <>
      {/* Orders / Billing History */}
      {customer.orders?.length > 0 ? customer.orders.map((order: any) => (
        renderSectionCard(
          `Order #${order.orderNumber || order.id}`,
          order.isTrialOrder ? 'card-giftcard' : 'receipt',
          (
            <>
              {renderDetailRow('Order Date', formatDate(order.orderDate))}
              {renderDetailRow('Total Amount', formatPrice(order.totalAmount))}
              {renderDetailRow('Status', order.status || 'Pending')}
              {order.packagePrice && renderDetailRow('Package', order.packagePrice.packageName)}
              {order.isTrialOrder && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Type</Text>
                  {renderBadge('TRIAL', 'info')}
                </View>
              )}
              {order.isRenewalOrder && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Type</Text>
                  {renderBadge('RENEWAL', 'success')}
                </View>
              )}
              {order.items?.length > 0 && (
                <View style={styles.orderItemsContainer}>
                  <Text style={styles.orderItemsTitle}>Items</Text>
                  {order.items.map((item: any, i: number) => (
                    <View key={i} style={styles.orderItem}>
                      <Text style={styles.orderItemName}>{item.description || item.name || `Item ${i + 1}`}</Text>
                      <Text style={styles.orderItemPrice}>{formatPrice(item.amount || item.price)}</Text>
                    </View>
                  ))}
                </View>
              )}
            </>
          ),
          undefined,
          order.id
        )
      )) : (
        <View style={styles.emptySection}>
          <MaterialIcons name="receipt-long" size={40} color={theme.colors.textSecondary} />
          <Text style={styles.emptySectionText}>No billing history available.</Text>
        </View>
      )}
    </>
  );

  const renderDevicesTab = () => (
    <>
      {/* Registered Devices (from customer.devices) */}
      {customer.devices?.length > 0 && renderSectionCard('Registered Devices', 'router', (
        <>
          {customer.devices.map((dev: any, idx: number) => (
            <View key={dev.id || idx} style={styles.deviceCard}>
              <View style={styles.deviceHeader}>
                <View style={styles.deviceIconContainer}>
                  <MaterialIcons name="router" size={22} color={theme.colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.deviceName}>{dev.brand || 'Unknown'} {dev.model || ''}</Text>
                  {dev.status && renderBadge(dev.status, String(dev.status).toLowerCase() === 'online' ? 'success' : 'error')}
                </View>
              </View>
              {renderDetailRow('Serial Number', dev.serialNumber, { mono: true })}
              {renderDetailRow('MAC Address', dev.macAddress, { mono: true })}
              {dev.type && renderDetailRow('Type', dev.type)}
              {dev.firmwareVersion && renderDetailRow('Firmware', dev.firmwareVersion)}
            </View>
          ))}
        </>
      ))}

      {/* Inventory Items (assigned hardware) */}
      {customer.inventoryItems?.length > 0 && renderSectionCard('Assigned Inventory', 'inventory', (
        <>
          {customer.inventoryItems.map((item: any, idx: number) => (
            <View key={item.id || idx} style={styles.deviceCard}>
              <View style={styles.deviceHeader}>
                <View style={[styles.deviceIconContainer, { backgroundColor: '#FEF3C7' }]}>
                  <MaterialIcons name="inventory-2" size={22} color="#D97706" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.deviceName}>{item.brand || item.itemName || 'Unknown Device'} {item.model || ''}</Text>
                  {renderBadge(item.status || 'assigned', item.status === 'assigned' || item.status === 'active' ? 'success' : 'warning')}
                </View>
              </View>
              {renderDetailRow('Serial Number', item.serialNumber, { mono: true })}
              {renderDetailRow('MAC Address', item.macAddress, { mono: true })}
              {item.itemType && renderDetailRow('Type', item.itemType)}
              {item.category && renderDetailRow('Category', item.category)}
              {item.stockLocation && renderDetailRow('Stock Location', item.stockLocation)}
              {item.assignedAt && renderDetailRow('Assigned Date', formatDate(item.assignedAt))}
              {item.purchasePrice && renderDetailRow('Purchase Price', formatPrice(item.purchasePrice))}
              {item.warrantyExpiry && renderDetailRow('Warranty Expiry', formatDate(item.warrantyExpiry))}
              {item.notes && renderDetailRow('Notes', item.notes)}
            </View>
          ))}
        </>
      ))}

      {/* Documents */}
      {customer.documents?.length > 0 && renderSectionCard('Documents', 'description', (
        <>
          {customer.documents.map((doc: any, idx: number) => (
            <View key={doc.id || idx} style={styles.documentItem}>
              <MaterialIcons name="insert-drive-file" size={20} color={theme.colors.primary} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.documentName}>{doc.fileName || doc.documentType || `Document ${idx + 1}`}</Text>
                <Text style={styles.documentMeta}>{doc.documentType} • {formatDate(doc.uploadedAt)}</Text>
              </View>
            </View>
          ))}
        </>
      ))}

      {/* Empty state */}
      {(!customer.devices?.length && !customer.inventoryItems?.length) && (
        <View style={styles.emptySection}>
          <MaterialIcons name="devices" size={40} color={theme.colors.textSecondary} />
          <Text style={styles.emptySectionText}>No devices or inventory items assigned.</Text>
        </View>
      )}
    </>
  );

  // ── Tab Bar ──
  const tabs = [
    { key: 'overview', label: 'Overview', icon: 'person' },
    { key: 'network', label: 'Network', icon: 'wifi' },
    { key: 'radius', label: 'Radius', icon: 'key' },
    { key: 'acs', label: 'ACS Live', icon: 'developer-board' },
    { key: 'devices', label: 'Devices', icon: 'router' },
    { key: 'billing', label: 'Billing', icon: 'credit-card' },
  ] as const;

  return (
    <View style={styles.container}>
      <Header title="Customer Profile" showBack={true} onBackPress={() => navigation.goBack()} />

      {/* Hero Section */}
      <LinearGradient
        colors={[theme.colors.primary, theme.isDark ? '#1E293B' : '#EFF6FF'] as [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroSection}
      >
        <View style={styles.heroAvatar}>
          <Text style={styles.heroAvatarText}>
            {(customer.firstName || '?')[0]?.toUpperCase()}{(customer.lastName || '')[0]?.toUpperCase()}
          </Text>
        </View>
        <View style={styles.heroInfo}>
          <Text style={styles.heroName}>{fullName}</Text>
          <Text style={styles.heroId}>
            {customer.customerUniqueId || `CUST-${String(customer.id).padStart(3, '0')}`}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            <View style={[styles.heroBadge, { backgroundColor: statusColors.bg }]}>
              <Text style={[styles.heroBadgeText, { color: statusColors.text }]}>{status}</Text>
            </View>
            {customer.ontRealtimeStatus && (
              <View style={[styles.heroBadge, {
                backgroundColor: String(customer.ontRealtimeStatus).toLowerCase() === 'online' ? '#D1FAE5' : '#FEE2E2'
              }]}>
                <View style={[styles.statusDot, {
                  backgroundColor: String(customer.ontRealtimeStatus).toLowerCase() === 'online' ? '#10B981' : '#EF4444'
                }]} />
                <Text style={[styles.heroBadgeText, {
                  color: String(customer.ontRealtimeStatus).toLowerCase() === 'online' ? '#059669' : '#DC2626'
                }]}>
                  ONT {String(customer.ontRealtimeStatus).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Quick Action Buttons */}
        <View style={styles.heroActions}>
          <TouchableOpacity style={styles.heroActionBtn} onPress={() => handleCall(customer.phoneNumber)}>
            <MaterialIcons name="phone" size={18} color="#fff" />
          </TouchableOpacity>
          {customer.email && (
            <TouchableOpacity style={[styles.heroActionBtn, { backgroundColor: '#3B82F6' }]} onPress={() => handleEmail(customer.email)}>
              <MaterialIcons name="email" size={18} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      {/* Horizontal Scrollable Tab Bar */}
      <View style={{ borderBottomWidth: 1, borderBottomColor: theme.colors.divider, backgroundColor: theme.colors.surface }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarScroll}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, activeTab === tab.key && styles.tabItemActive]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.7}
            >
              <MaterialIcons
                name={tab.icon as any}
                size={16}
                color={activeTab === tab.key ? theme.colors.primary : theme.colors.textSecondary}
              />
              <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Tab Content */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchCustomerDetails(true)} />}
      >
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'network' && renderNetworkTab()}
        {activeTab === 'radius' && renderRadiusTab()}
        {activeTab === 'acs' && renderAcsTab()}
        {activeTab === 'billing' && renderBillingTab()}
        {activeTab === 'devices' && renderDevicesTab()}
      </ScrollView>
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: {
    paddingHorizontal: theme.spacing.containerPadding,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 120 : 100,
  },

  // ── Hero ──
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.containerPadding,
    paddingVertical: 16,
    gap: 12,
  },
  heroAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarText: { fontSize: 18, fontWeight: '800', color: '#fff' },
  heroInfo: { flex: 1 },
  heroName: { fontSize: 18, fontWeight: '800', color: '#fff' },
  heroId: { fontSize: 12, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2, fontWeight: '700' },
  heroBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, gap: 4 },
  heroBadgeText: { fontSize: 10, fontWeight: '800' },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  heroActions: { flexDirection: 'row', gap: 8 },
  heroActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Scrollable Tab Bar ──
  tabBarScroll: {
    flexDirection: 'row',
    paddingHorizontal: 8,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 4,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: theme.colors.primary,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  tabLabelActive: {
    color: theme.colors.primary,
  },

  // ── Section Card ──
  sectionCard: {
    marginBottom: 16,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.divider,
    ...theme.shadows.soft,
  },
  sectionGradient: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  sectionIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: theme.colors.primaryContainer + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },

  // ── Detail Rows ──
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: theme.colors.divider,
  },
  detailLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },

  // ── Badges ──
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },

  // ── VLAN / PPPoE Items ──
  vlanItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: theme.colors.divider,
  },
  vlanTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  vlanDesc: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },

  // ── Radius Selectors & Pill ──
  radiusSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 16,
  },
  userPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: theme.colors.divider,
  },
  userPillActive: {
    backgroundColor: theme.colors.primary,
  },
  userPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  userPillTextActive: {
    color: '#fff',
  },

  // ── Totals Box ──
  totalsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  totalBox: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    borderRadius: theme.radius.md,
    padding: 12,
    alignItems: 'center',
  },
  totalBoxVal: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  totalBoxLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  subSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.textSecondary,
    marginBottom: 10,
    textTransform: 'uppercase',
  },

  // ── RADIUS Session cards ──
  sessionCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    borderRadius: theme.radius.md,
    padding: 14,
    marginBottom: 12,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  divider: {
    height: 0.5,
    backgroundColor: theme.colors.divider,
    marginVertical: 6,
  },

  // ── ACS Live Tab ──
  refreshAcsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  refreshAcsBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#fff',
  },
  acsSubTabBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.divider,
    borderRadius: 8,
    padding: 2,
    marginBottom: 16,
  },
  acsSubTabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  acsSubTabItemActive: {
    backgroundColor: theme.colors.surface,
    ...theme.shadows.soft,
  },
  acsSubTabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  acsSubTabLabelActive: {
    color: theme.colors.primary,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },

  // ── Neighbor Devices ──
  neighborItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: theme.colors.divider,
  },

  // ── Devices Card ──
  deviceCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 12,
  },
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  deviceIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: theme.colors.primaryContainer + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceName: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: theme.colors.divider,
  },
  documentName: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  documentMeta: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },

  // ── Order Items ──
  orderItemsContainer: {
    marginTop: 10,
    backgroundColor: theme.isDark ? '#00000030' : '#F9FAFB',
    borderRadius: 8,
    padding: 10,
  },
  orderItemsTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  orderItemName: {
    fontSize: 12,
    color: theme.colors.textPrimary,
  },
  orderItemPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  emptySection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptySectionText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  emptyText: { fontSize: 14, color: theme.colors.textSecondary },
});
