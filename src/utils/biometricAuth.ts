import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const BIOMETRIC_CREDENTIAL_KEY = 'customer_biometric_credentials_v1';

export type StoredBiometricCredentials = {
  email: string;
  password: string;
};

export async function getBiometricLabel() {
  const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
  if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) return 'Fingerprint';
  if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) return 'Face Unlock';
  return 'Device Biometrics';
}

export async function getBiometricAvailability() {
  const [hasHardware, isEnrolled, label, hasCredentials] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
    getBiometricLabel(),
    hasSavedBiometricCredentials(),
  ]);

  return {
    available: hasHardware && isEnrolled,
    hasHardware,
    isEnrolled,
    hasCredentials,
    label,
  };
}

export async function authenticateWithBiometric(promptMessage?: string) {
  const label = await getBiometricLabel();
  return LocalAuthentication.authenticateAsync({
    promptMessage: promptMessage || `Authenticate with ${label}`,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
    requireConfirmation: true,
  });
}

export async function saveBiometricCredentials(credentials: StoredBiometricCredentials) {
  await SecureStore.setItemAsync(BIOMETRIC_CREDENTIAL_KEY, JSON.stringify(credentials), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function getSavedBiometricCredentials() {
  const raw = await SecureStore.getItemAsync(BIOMETRIC_CREDENTIAL_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredBiometricCredentials;
  } catch {
    await clearBiometricCredentials();
    return null;
  }
}

export async function hasSavedBiometricCredentials() {
  return !!(await SecureStore.getItemAsync(BIOMETRIC_CREDENTIAL_KEY));
}

export async function clearBiometricCredentials() {
  await SecureStore.deleteItemAsync(BIOMETRIC_CREDENTIAL_KEY);
}
