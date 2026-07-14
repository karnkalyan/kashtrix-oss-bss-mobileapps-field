import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { UsageChart } from '../components/ui/UsageChart';
import { Badge } from '../components/ui/Badge';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { apiRequest, bytesToGb, formatBytes, getCustomerDeviceBundle } from '../api/client';

export const UsageScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();
  const [usage, setUsage] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [deviceData, setDeviceData] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      apiRequest<{ data: any[] }>('/customer/profile/radius/usage').catch(() => ({ data: [] })),
      apiRequest<{ data: any }>('/customer/profile').catch(() => ({ data: null })),
    ])
      .then(async ([usageResult, profileResult]) => {
        if (!mounted) return;
        setUsage(usageResult.data || []);
        setProfile(profileResult.data);
        const serial = profileResult.data?.primaryDeviceSerial;
        if (serial) {
          const bundle = await getCustomerDeviceBundle(serial);
          if (mounted) setDeviceData(bundle);
        }
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  const today = usage[0] || {};
  const weekly = useMemo(() => usage.slice(0, 7).reverse(), [usage]);
  const weeklyData = weekly.map((item) => Number(bytesToGb(item.total).toFixed(2)));
  const weeklyLabels = weekly.map((item) => new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase());
  const totalMonthGb = usage.slice(0, 30).reduce((sum, item) => sum + bytesToGb(item.total), 0);
  const monthTotalBytes = usage.slice(0, 30).reduce((sum, item) => sum + Number(item.total || 0), 0);
  const wlanStats = (deviceData.wlanInfo?.data?.ssidList || []).filter((item: any) => {
    const enabled = item.enable === true || item.enable === 'true';
    const stats = item.stats || item.parameters || {};
    return enabled && (
      Number(stats.bytesReceived || stats.TotalBytesReceived || 0) > 0 ||
      Number(stats.bytesSent || stats.TotalBytesSent || 0) > 0 ||
      Number(stats.packetsReceived || stats.TotalPacketsReceived || 0) > 0 ||
      Number(stats.packetsSent || stats.TotalPacketsSent || 0) > 0
    );
  });
  const lanInterfaces = deviceData.lanInfo?.data?.lanInterfaces || [];
  const activeLanPorts = lanInterfaces.filter((item: any) => String(item.status || '').toLowerCase() === 'up');

  // FTTH plans are unlimited; the ring shows cycle activity, not a hard cap.
  const size = 120;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progressPercent = Math.min(100, Math.round((totalMonthGb / Math.max(totalMonthGb, 1)) * 100));
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <Header title="Usage Analytics" />

      {loading ? (
        <View style={styles.loading}><ActivityIndicator color={theme.colors.primary} /></View>
      ) : (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Subtitle intro */}
        <View style={styles.introContainer}>
          <Text style={styles.subtext}>Review cumulative data transmission across your router interfaces and internet usage history.</Text>
        </View>

        <View style={[styles.sectionCard, theme.shadows.soft]}>
          <Text style={styles.sectionTitle}>Traffic & Bandwidth Statistics</Text>
          <Text style={styles.sectionSubtitle}>Physical Ethernet Stats</Text>
          {activeLanPorts.length === 0 ? (
            <Text style={styles.emptyText}>No active ethernet ports transmitting traffic.</Text>
          ) : activeLanPorts.map((port: any) => (
            <View key={port.name || port.index} style={styles.portStatRow}>
              <Text style={styles.portName}>{port.name || `eth0.${port.index}.0`}</Text>
              <Text style={styles.portMeta}>{formatBytes(port.stats?.bytesSent)} sent / {formatBytes(port.stats?.bytesReceived)} received</Text>
            </View>
          ))}

          <Text style={[styles.sectionSubtitle, { marginTop: 18 }]}>Wireless Network Stats</Text>
          {wlanStats.length === 0 ? (
            <Text style={styles.emptyText}>No wireless traffic reported by the router.</Text>
          ) : wlanStats.map((ssid: any) => {
            const stats = ssid.stats || {};
            const params = ssid.parameters || {};
            return (
              <View key={ssid.instance || ssid.bssid} style={styles.wlanRow}>
                <Text style={styles.wlanName}>{ssid.ssid || 'Wi-Fi network'}</Text>
                <View style={styles.wlanGrid}>
                  <Text style={styles.wlanCell}>Sent: {formatBytes(stats.bytesSent ?? params.TotalBytesSent)}</Text>
                  <Text style={styles.wlanCell}>Received: {formatBytes(stats.bytesReceived ?? params.TotalBytesReceived)}</Text>
                  <Text style={styles.wlanCell}>Packets Sent: {stats.packetsSent ?? params.TotalPacketsSent ?? 'N/A'}</Text>
                  <Text style={styles.wlanCell}>Packets Received: {stats.packetsReceived ?? params.TotalPacketsReceived ?? 'N/A'}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={[styles.sectionCard, theme.shadows.soft]}>
          <Text style={styles.sectionTitle}>Ethernet & LAN Interfaces</Text>
          <Text style={styles.sectionSubtitle}>Physical LAN port connections on the back of your ONT device</Text>
          {lanInterfaces.length === 0 ? (
            <Text style={styles.emptyText}>No LAN interface details reported by the router.</Text>
          ) : lanInterfaces.map((port: any) => (
            <View key={port.name || port.index} style={styles.lanCard}>
              <View>
                <Text style={styles.portName}>{port.name || `eth0.${port.index}.0`}</Text>
                <Text style={styles.portMeta}>Link Speed: {port.maxBitRate || 'Auto'} Mbps</Text>
              </View>
              <Text style={[styles.portStatus, String(port.status || '').toLowerCase() === 'up' && styles.portStatusUp]}>
                {port.status || 'NoLink'}
              </Text>
            </View>
          ))}
        </View>

        {/* Bento Grid Layout */}
        <View style={styles.bentoContainer}>
          {/* Session activity today card */}
          <View style={[styles.bentoCardLarge, theme.shadows.soft]}>
            <View style={styles.bentoHeader}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={styles.bentoLabel}>Session Activity</Text>
                  <Badge label="Live" variant="success" />
                </View>
                <Text style={styles.bentoTitle} numberOfLines={2}>Today's Consumption</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <View style={styles.statItemHeader}>
                  <MaterialIcons name="download" size={18} color={theme.colors.primary} />
                  <Text style={styles.statItemLabel}>Download</Text>
                </View>
                <Text style={styles.statItemValue} numberOfLines={1} adjustsFontSizeToFit>
                  {bytesToGb(today.download).toFixed(2)} <Text style={styles.statUnit}>GB</Text>
                </Text>
              </View>

              <View style={styles.statItem}>
                <View style={styles.statItemHeader}>
                  <MaterialIcons name="upload" size={18} color={theme.colors.secondary} />
                  <Text style={styles.statItemLabel}>Upload</Text>
                </View>
                <Text style={styles.statItemValue} numberOfLines={1} adjustsFontSizeToFit>
                  {bytesToGb(today.upload).toFixed(2)} <Text style={styles.statUnit}>GB</Text>
                </Text>
              </View>
            </View>

            <View style={styles.progressBarWrapper}>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: '78%' }]} />
              </View>
              <View style={styles.progressInfo}>
                <Text style={styles.progressInfoLabel}>Peak speed today</Text>
                <Text style={styles.progressInfoVal}>{today.count || 0} sessions</Text>
              </View>
            </View>
          </View>

          {/* Unlimited FTTH activity ring */}
          <View style={[styles.bentoCardSmall, theme.shadows.soft]}>
            <Text style={styles.bentoLabel}>FTTH Usage</Text>

            <View style={styles.progressRingWrapper}>
              <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={theme.colors.surfaceContainerHigh}
                  strokeWidth={strokeWidth}
                />
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={theme.colors.primary}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              </Svg>
              <View style={styles.ringCenterText}>
                <Text style={styles.ringPercentText}>{progressPercent.toFixed(0)}%</Text>
                <Text style={styles.ringLabelText}>CYCLE</Text>
              </View>
            </View>

            <Text style={styles.quotaText}>
              {totalMonthGb.toFixed(1)} GB used
            </Text>
            <Text style={styles.quotaSubtext}>UNLIMITED DATA</Text>
          </View>
        </View>

        {/* Weekly Trends: Area Chart Section */}
        <View style={[styles.sectionCard, theme.shadows.soft]}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Weekly Trends</Text>
              <Text style={styles.sectionSubtitle}>Data usage across the last 7 days</Text>
            </View>
            <View style={styles.chartToggle}>
              <View style={styles.chartToggleActive}>
                <Text style={styles.chartToggleTextActive}>USAGE</Text>
              </View>
              <View style={styles.chartToggleInactive}>
                <Text style={styles.chartToggleTextInactive}>SPEED</Text>
              </View>
            </View>
          </View>

          <UsageChart
            data={weeklyData.length ? weeklyData : [0]}
            labels={weeklyLabels.length ? weeklyLabels : ['TODAY']}
            height={160}
          />
        </View>

        <View style={[styles.sectionCard, theme.shadows.soft]}>
          <View style={styles.monthTotalHeader}>
            <View>
              <Text style={styles.sectionTitle}>Monthly Consumption</Text>
              <Text style={styles.sectionSubtitle}>Total consumed in the last 30 days</Text>
            </View>
            <Text style={styles.monthTotalValue}>{formatBytes(monthTotalBytes)}</Text>
          </View>
        </View>

        {/* Session table */}
        <View style={[styles.sectionCard, theme.shadows.soft]}>
          <Text style={styles.sectionTitle}>Session Statistics</Text>
          <View style={styles.usageTable}>
            <View style={styles.usageTableHeader}>
              <Text style={[styles.tableHead, styles.dateCol]}>Date</Text>
              <Text style={[styles.tableHead, styles.dataCol]}>Download</Text>
              <Text style={[styles.tableHead, styles.dataCol]}>Upload</Text>
              <Text style={[styles.tableHead, styles.dataCol]}>Total</Text>
            </View>
            {usage.slice(0, 12).map((m, idx) => (
              <View key={idx} style={styles.usageTableRow}>
                <Text style={[styles.tableCell, styles.dateCol]}>{new Date(m.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}</Text>
                <Text style={[styles.tableCell, styles.dataCol]}>{formatBytes(m.download)}</Text>
                <Text style={[styles.tableCell, styles.dataCol]}>{formatBytes(m.upload)}</Text>
                <Text style={[styles.tableCellStrong, styles.dataCol]}>{formatBytes(m.total)}</Text>
              </View>
            ))}
          </View>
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
  scrollContent: {
    paddingHorizontal: theme.spacing.containerPadding,
    paddingBottom: 140,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introContainer: {
    marginBottom: 20,
  },
  subtext: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
  },
  emptyText: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    paddingVertical: 10,
  },
  portStatRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceContainerLow,
  },
  portName: {
    ...theme.typography.titleMd,
    fontSize: 14,
    color: theme.colors.textPrimary,
    fontWeight: '800',
  },
  portMeta: {
    ...theme.typography.bodySm,
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  wlanRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceContainerLow,
  },
  wlanName: {
    ...theme.typography.titleMd,
    fontSize: 14,
    color: theme.colors.textPrimary,
    fontWeight: '700',
    marginBottom: 8,
  },
  wlanGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wlanCell: {
    ...theme.typography.bodySm,
    width: '47%',
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  lanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceContainerLow,
  },
  portStatus: {
    ...theme.typography.labelCaps,
    color: theme.colors.outline,
    fontSize: 10,
    fontWeight: '800',
  },
  portStatusUp: {
    color: theme.colors.primary,
  },
  bentoContainer: {
    flexDirection: 'column',
    gap: 16,
    marginBottom: theme.spacing.gutter,
  },
  bentoCardLarge: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.xxl,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.isDark ? theme.colors.outlineVariant : 'rgba(255, 255, 255, 0.4)',
  },
  bentoCardSmall: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.xxl,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.isDark ? theme.colors.outlineVariant : 'rgba(255, 255, 255, 0.4)',
  },
  bentoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  bentoLabel: {
    ...theme.typography.labelCaps,
    fontSize: 9,
    color: theme.colors.outline,
  },
  bentoTitle: {
    ...theme.typography.titleMd,
    fontSize: 14,
    color: theme.colors.textPrimary,
    fontWeight: '700',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 12,
  },
  statItem: {
    flex: 1,
  },
  statItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  statItemLabel: {
    ...theme.typography.bodySm,
    fontSize: 11,
    color: theme.colors.outline,
  },
  statItemValue: {
    ...theme.typography.displayLg,
    fontSize: 28,
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  statUnit: {
    ...theme.typography.titleMd,
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  progressBarWrapper: {
    marginTop: 12,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: theme.colors.surfaceContainerLow,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressInfoLabel: {
    ...theme.typography.labelCaps,
    fontSize: 9,
    color: theme.colors.outline,
  },
  progressInfoVal: {
    ...theme.typography.monoData,
    fontSize: 10,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  progressRingWrapper: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 16,
  },
  ringCenterText: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringPercentText: {
    ...theme.typography.titleMd,
    fontSize: 20,
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  ringLabelText: {
    ...theme.typography.labelCaps,
    fontSize: 8,
    color: theme.colors.outline,
    marginTop: 2,
  },
  quotaText: {
    ...theme.typography.monoData,
    fontSize: 14,
    color: theme.colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
  },
  quotaSubtext: {
    ...theme.typography.labelCaps,
    fontSize: 8,
    color: theme.colors.primary,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  monthTotalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  monthTotalValue: {
    ...theme.typography.titleMd,
    color: theme.colors.primary,
    fontWeight: '800',
  },
  usageTable: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: theme.colors.surfaceContainerLow,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
  },
  usageTableHeader: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceContainerLow,
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 8,
  },
  usageTableRow: {
    flexDirection: 'row',
    paddingVertical: 11,
    paddingHorizontal: 10,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceContainerLow,
  },
  tableHead: {
    ...theme.typography.labelCaps,
    color: theme.colors.outline,
    fontSize: 8,
  },
  tableCell: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    fontSize: 11,
  },
  tableCellStrong: {
    ...theme.typography.bodySm,
    color: theme.colors.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  dateCol: {
    flex: 1.1,
  },
  dataCol: {
    flex: 1,
    textAlign: 'right',
  },
  sectionCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.xxl,
    padding: 20,
    marginBottom: theme.spacing.gutter,
    borderWidth: 1,
    borderColor: theme.isDark ? theme.colors.outlineVariant : 'rgba(255, 255, 255, 0.4)',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  sectionTitle: {
    ...theme.typography.titleMd,
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
  },
  sectionSubtitle: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  chartToggle: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceContainerLow,
    padding: 3,
    borderRadius: theme.radius.lg,
  },
  chartToggleActive: {
    backgroundColor: theme.colors.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  chartToggleTextActive: {
    ...theme.typography.labelCaps,
    fontSize: 10,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  chartToggleInactive: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  chartToggleTextInactive: {
    ...theme.typography.labelCaps,
    fontSize: 10,
    color: theme.colors.outline,
  },
  monthlyList: {
    marginTop: 12,
    gap: 12,
  },
  monthlyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceContainerLow,
  },
  monthlyIcon: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.full,
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  monthlyText: {
    flex: 1,
  },
  monthlyMonth: {
    ...theme.typography.bodyLg,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  monthlyUsage: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
});
