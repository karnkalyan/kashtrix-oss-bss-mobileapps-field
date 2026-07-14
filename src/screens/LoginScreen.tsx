import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { LinearGradient } from 'expo-linear-gradient';
import { useAlert } from '../components/ui/AlertProvider';
import { useAuth } from '../context/AuthContext';
import { authenticateWithBiometric, getBiometricAvailability, getSavedBiometricCredentials } from '../utils/biometricAuth';
import { cleanIspName, getPublicIspDetails } from '../api/client';

type LoginScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Login'>;

interface LoginScreenProps {
  navigation: LoginScreenNavigationProp;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();
  const { showAlert } = useAlert();
  const { login } = useAuth();
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricActive, setBiometricActive] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricConfigured, setBiometricConfigured] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('Fingerprint');
  const [ispName, setIspName] = useState('ISP');
  const [ispTagline, setIspTagline] = useState('Empowering Connectivity');
  const [ispContact, setIspContact] = useState('');
  const biometricPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    const loadBiometricStatus = async () => {
      try {
        const status = await getBiometricAvailability();
        if (!mounted) return;
        setBiometricAvailable(status.available);
        setBiometricConfigured(status.hasCredentials);
        setBiometricLabel(status.label);
      } catch {
        if (mounted) setBiometricAvailable(false);
      }
    };
    getPublicIspDetails()
      .then((isp) => {
        if (!mounted) return;
        setIspName(cleanIspName(isp?.companyName || isp?.displayName || isp?.name || 'ISP'));
      })
      .catch(() => undefined);
    loadBiometricStatus();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogin = async () => {
    if (!mobile || !password) {
      showAlert('Error', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(mobile, password);
      setLoading(false);
      navigation.replace('AppTabs', { screen: 'HomeTab' });
    } catch (error) {
      setLoading(false);
      showAlert('Login Failed', error instanceof Error ? error.message : 'Unable to login.');
    }
  };

  const handleOTPLogin = () => {
    if (!mobile) {
      showAlert('Error', 'Please enter your mobile number to receive OTP.');
      return;
    }
    navigation.navigate('OTP', { mobile });
  };

  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword');
  };

  const handleBiometricLogin = async () => {
    if (!biometricAvailable) {
      showAlert('Fingerprint Unavailable', 'Please add a fingerprint or biometric lock in Android settings first.');
      return;
    }
    if (!biometricConfigured) {
      showAlert('Biometric Login Not Enabled', 'Please sign in with your password and enable biometric login from Profile first.');
      return;
    }

    setBiometricActive(true);
    biometricPulse.setValue(0);
    Animated.timing(biometricPulse, {
      toValue: 1,
      duration: 1100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    try {
      const result = await authenticateWithBiometric(`Sign in with ${biometricLabel}`);

      if (!result.success) {
        showAlert('Authentication Cancelled', 'Fingerprint verification was not completed.');
        return;
      }

      const credentials = await getSavedBiometricCredentials();
      if (!credentials?.email || !credentials?.password) {
        showAlert('Biometric Login Not Enabled', 'Please enable biometric login again from Profile.');
        return;
      }

      setLoading(true);
      await login(credentials.email, credentials.password);
      navigation.replace('AppTabs', { screen: 'HomeTab' });
    } catch (error) {
      showAlert('Biometric Login Failed', error instanceof Error ? error.message : 'Unable to sign in with fingerprint.');
    } finally {
      setLoading(false);
      setBiometricActive(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Background Gradients */}
      <View style={[styles.backgroundContainer, StyleSheet.absoluteFill]}>
        <LinearGradient
          colors={['rgba(16, 185, 129, 0.1)', 'rgba(5, 150, 105, 0.05)']}
          style={styles.gradientTop}
        />
        <LinearGradient
          colors={['rgba(5, 150, 105, 0.05)', 'rgba(16, 185, 129, 0.02)']}
          style={styles.gradientBottom}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Header Section */}
        <View style={styles.headerSection}>
          <Text style={styles.logoText} numberOfLines={2}>{ispName}</Text>
          <Text style={styles.taglineText} numberOfLines={2}>{ispTagline}</Text>
          {ispContact ? <Text style={styles.contactText} numberOfLines={1}>{ispContact}</Text> : null}
        </View>

        {/* Login Form Card */}
        <View style={[styles.card, theme.shadows.premium]}>
          <Text style={styles.welcomeText}>Welcome back</Text>
          <Text style={styles.subWelcomeText}>Please enter your details to sign in.</Text>

          <View style={styles.form}>
            {/* Mobile Input */}
            <Input
              label="Email"
              placeholder="customer@example.com"
              value={mobile}
              onChangeText={setMobile}
              iconName="mail-outline"
              keyboardType="email-address"
            />

            {/* Password Input */}
            <View style={styles.passwordHeader}>
              <Text style={theme.typography.labelCaps}>Password</Text>
              <TouchableOpacity onPress={handleForgotPassword}>
                <Text style={styles.forgotText}>Forgot?</Text>
              </TouchableOpacity>
            </View>
            <Input
              placeholder="********"
              value={password}
              onChangeText={setPassword}
              iconName="lock-outline"
              isPassword={true}
            />

            {/* Login Button */}
            <Button title="Login" onPress={handleLogin} loading={loading} style={styles.loginBtn} />

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* OTP Button */}
            <Button
              title="Continue with OTP"
              onPress={handleOTPLogin}
              variant="secondary"
              icon={<MaterialIcons name="sms" size={20} color={theme.colors.primary} />}
            />
          </View>
        </View>

        {/* Biometrics Section */}
        <View style={styles.biometricsSection}>
          <Text style={styles.biometricsLabel}>Sign in with Biometrics</Text>
          <View style={styles.biometricsContainer}>
            <TouchableOpacity
              style={[styles.biometricBtn, !biometricAvailable && styles.biometricBtnDisabled]}
              onPress={handleBiometricLogin}
              disabled={loading}
            >
              <Animated.View
                style={[
                  styles.biometricPulse,
                  biometricActive && {
                    opacity: biometricPulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
                    transform: [{ scale: biometricPulse.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1.65] }) }],
                  },
                ]}
              />
              <Animated.View
                style={
                  biometricActive
                    ? { transform: [{ scale: biometricPulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.16, 1] }) }] }
                    : undefined
                }
              >
                <MaterialIcons name="fingerprint" size={32} color={theme.colors.white} />
              </Animated.View>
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
  backgroundContainer: {
    zIndex: 0,
  },
  gradientTop: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '100%',
    height: '50%',
  },
  gradientBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '100%',
    height: '50%',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.containerPadding,
    paddingVertical: 20,
    zIndex: 10,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: theme.spacing.sectionMargin,
  },
  logoText: {
    ...theme.typography.displayLg,
    fontSize: 40,
    color: theme.colors.primary,
    fontWeight: '800',
    textAlign: 'center',
  },
  taglineText: {
    ...theme.typography.titleMd,
    color: theme.colors.textSecondary,
    opacity: 0.8,
    marginTop: 4,
    textAlign: 'center',
  },
  contactText: {
    ...theme.typography.bodySm,
    color: theme.colors.outline,
    marginTop: 8,
    textAlign: 'center',
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.xxxxl,
    padding: 24,
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderColor: theme.isDark ? theme.colors.outlineVariant : 'rgba(255, 255, 255, 0.6)',
  },
  welcomeText: {
    ...theme.typography.headlineLgMobile,
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  subWelcomeText: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    marginTop: 4,
    marginBottom: 24,
  },
  form: {
    width: '100%',
  },
  passwordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.unit,
    paddingHorizontal: 4,
  },
  forgotText: {
    ...theme.typography.labelCaps,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  loginBtn: {
    marginTop: 8,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.outlineVariant,
  },
  dividerText: {
    ...theme.typography.labelCaps,
    color: theme.colors.outline,
    marginHorizontal: 16,
  },
  biometricsSection: {
    marginTop: 32,
    alignItems: 'center',
  },
  biometricsLabel: {
    ...theme.typography.labelCaps,
    color: theme.colors.outline,
    marginBottom: 12,
  },
  biometricsContainer: {
    flexDirection: 'row',
    gap: 24,
  },
  biometricBtn: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.primary,
    overflow: 'hidden',
  },
  biometricBtnDisabled: {
    opacity: 0.45,
  },
  biometricPulse: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  biometricHint: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
  },
  footerText: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sectionMargin,
    textAlign: 'center',
  },
  signUpLink: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
});
