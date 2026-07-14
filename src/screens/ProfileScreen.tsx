import React, { useEffect, useState, useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ScrollView, TouchableOpacity, Platform, Modal, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../components/ui/AlertProvider';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/types';
import { getBiometricAvailability, authenticateWithBiometric, saveBiometricCredentials, clearBiometricCredentials } from '../utils/biometricAuth';

type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList>;

export const ProfileScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const { user, logout, login } = useAuth();
  const { showAlert } = useAlert();

  const [devices, setDevices] = useState<any[]>([]);
  const [consumables, setConsumables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  // Biometrics States
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('Fingerprint');
  const [biometricModalOpen, setBiometricModalOpen] = useState(false);
  const [biometricPassword, setBiometricPassword] = useState('');
  const [savingBiometric, setSavingBiometric] = useState(false);

  const fetchInventory = useCallback(async () => {
    try {
      const [deviceData, bulkData] = await Promise.all([
        apiRequest<any[]>('/inventory/assigned/me').catch(() => []),
        apiRequest<any[]>('/bulk-inventory/assignments/me').catch(() => []),
      ]);
      setDevices(Array.isArray(deviceData) ? deviceData : []);
      setConsumables(Array.isArray(bulkData) ? bulkData : []);
    } catch (err: any) {
      console.error('Failed to load inventory', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchInventory();
    }, [fetchInventory])
  );

  // Load biometric availability on mount
  useEffect(() => {
    getBiometricAvailability()
      .then((status) => {
        setBiometricAvailable(status.available);
        setBiometricEnabled(status.hasCredentials);
        setBiometricLabel(status.label);
      })
      .catch(() => undefined);
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigation.getParent()?.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (err: any) {
      showAlert('Error', err.message || 'Logout failed.');
    } finally {
      setLoggingOut(false);
    }
  };

  const handleEnableBiometric = async () => {
    const status = await getBiometricAvailability();
    setBiometricLabel(status.label);
    if (!status.available) {
      showAlert('Biometrics Required', 'Please add a fingerprint or biometric lock in your device settings first.');
      return;
    }
    setBiometricPassword('');
    setBiometricModalOpen(true);
  };

  const submitEnableBiometric = async () => {
    const email = user?.email;
    if (!email) {
      showAlert('Email Missing', 'Unable to find your user email.');
      return;
    }
    if (!biometricPassword) {
      showAlert('Password Required', 'Enter your current login password to enable biometric login.');
      return;
    }

    setSavingBiometric(true);
    try {
      const authResult = await authenticateWithBiometric(`Enable ${biometricLabel} login`);
      if (!authResult.success) {
        showAlert('Authentication Cancelled', 'Biometric verification was not completed.');
        return;
      }

      await login(email, biometricPassword);
      await saveBiometricCredentials({ email, password: biometricPassword });
      setBiometricEnabled(true);
      setBiometricModalOpen(false);
      setBiometricPassword('');
      showAlert('Biometric Login Enabled', `You can now sign in with ${biometricLabel} without typing email and password.`);
    } catch (error) {
      showAlert('Enable Failed', error instanceof Error ? error.message : 'Unable to enable biometric login.');
    } finally {
      setSavingBiometric(false);
    }
  };

  const handleDisableBiometric = () => {
    showAlert('Disable Biometric Login', 'Remove saved biometric login from this device?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disable',
        style: 'destructive',
        onPress: async () => {
          await clearBiometricCredentials();
          setBiometricEnabled(false);
          showAlert('Biometric Disabled', 'Saved biometric login was removed from this device.');
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <Header title="My Profile" showNotification={false} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* User Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarBg}>
            <MaterialIcons name="person" size={40} color={theme.colors.primary} />
          </View>
          <Text style={styles.userName}>{user?.name || 'Staff User'}</Text>
          <Text style={styles.userRole}>{typeof user?.role === 'string' ? user.role : user?.role?.name || 'Field Staff'}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>

        {/* Biometrics Switch */}
        {biometricAvailable && (
          <>
            <Text style={styles.sectionTitle}>Biometric Settings</Text>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={biometricEnabled ? handleDisableBiometric : handleEnableBiometric}
              activeOpacity={0.8}
            >
              <MaterialIcons name="fingerprint" size={24} color={theme.colors.primary} style={styles.itemIcon} />
              <View style={{ flex: 1 }}>
                <Text style={styles.settingLabel}>{biometricEnabled ? 'Biometric Login Enabled' : 'Enable Biometric Login'}</Text>
                <Text style={styles.settingDesc}>Use your fingerprint/face to sign in quickly</Text>
              </View>
              <MaterialIcons
                name={biometricEnabled ? "check-circle" : "radio-button-unchecked"}
                size={22}
                color={biometricEnabled ? '#10B981' : theme.colors.textSecondary}
              />
            </TouchableOpacity>
          </>
        )}

        {/* Assigned Inventory */}
        <Text style={styles.sectionTitle}>Inventory Assigned to Me</Text>
        <View style={styles.inventoryCard}>
          {loading ? (
            <ActivityIndicator color={theme.colors.primary} size="small" style={{ padding: 12 }} />
          ) : devices.length + consumables.length === 0 ? (
            <Text style={styles.emptyText}>No inventory items assigned.</Text>
          ) : (
            <View>
              {/* Devices */}
              {devices.map((device) => (
                <View key={`device-${device.id}`} style={styles.inventoryItem}>
                  <MaterialIcons name="router" size={20} color={theme.colors.primary} style={styles.itemIcon} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{device.name || 'Device'}</Text>
                    <Text style={styles.itemSerial}>S/N: {device.serialNumber || 'N/A'}</Text>
                  </View>
                  <Text style={styles.itemQty}>x{device.qty || 1}</Text>
                </View>
              ))}

              {/* Consumables */}
              {consumables.map((item) => (
                <View key={`bulk-${item.id}`} style={styles.inventoryItem}>
                  <MaterialIcons name="plumbing" size={20} color="#F59E0B" style={styles.itemIcon} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{item.bulkInventory?.name || 'Consumable'}</Text>
                    <Text style={styles.itemSerial}>Status: {item.status}</Text>
                  </View>
                  <Text style={styles.itemQty}>{item.quantity} {item.bulkInventory?.unit || 'units'}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={[styles.logoutButton, loggingOut && styles.disabled]}
          onPress={handleLogout}
          disabled={loggingOut}
          activeOpacity={0.8}
        >
          {loggingOut ? (
            <ActivityIndicator color={theme.colors.white} size="small" />
          ) : (
            <>
              <MaterialIcons name="logout" size={20} color={theme.colors.white} style={{ marginRight: 6 }} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Biometric Password Input Modal */}
      <Modal visible={biometricModalOpen} transparent animationType="fade" onRequestClose={() => setBiometricModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Enable Biometric Login</Text>
            <Text style={styles.modalDesc}>
              Confirm your current password, then approve the {biometricLabel} prompt. Your credentials will be saved securely on this device.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter account password"
              placeholderTextColor={theme.colors.textSecondary}
              secureTextEntry
              value={biometricPassword}
              onChangeText={setBiometricPassword}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalBtn, styles.modalBtnCancel]} onPress={() => setBiometricModalOpen(false)}>
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnSubmit, savingBiometric && styles.disabled]}
                onPress={submitEnableBiometric}
                disabled={savingBiometric}
              >
                {savingBiometric ? (
                  <ActivityIndicator color={theme.colors.white} size="small" />
                ) : (
                  <Text style={styles.modalBtnSubmitText}>Confirm</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 120 : 100,
  },
  profileCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 24,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  userRole: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  userEmail: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 6,
  },
  sectionTitle: {
    ...theme.typography.titleMd,
    color: theme.colors.textPrimary,
    marginBottom: 12,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 24,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  settingDesc: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  inventoryCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 32,
  },
  inventoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
  },
  itemIcon: {
    marginRight: 12,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  itemSerial: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  itemQty: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 12,
  },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.error,
    paddingVertical: 14,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.white,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderColor: theme.colors.divider,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: theme.colors.background,
    height: 48,
    borderRadius: theme.radius.md,
    paddingHorizontal: 16,
    fontSize: 14,
    color: theme.colors.textPrimary,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    height: 44,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnCancel: {
    borderWidth: 1,
    borderColor: theme.colors.divider,
  },
  modalBtnCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  modalBtnSubmit: {
    backgroundColor: theme.colors.primary,
  },
  modalBtnSubmitText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.white,
  },
});
