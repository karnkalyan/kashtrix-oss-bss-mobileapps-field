import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { RootStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useAlert } from '../components/ui/AlertProvider';

type ForgotPasswordScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ForgotPassword'>;

interface ForgotPasswordScreenProps {
  navigation: ForgotPasswordScreenNavigationProp;
}

export const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();
  const { showAlert } = useAlert();
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(30)).current;
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideUp, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const playSuccessAnimation = () => {
    Animated.parallel([
      Animated.spring(successScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(successOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleSendReset = () => {
    if (!mobile || mobile.length < 10) {
      showAlert('Invalid Number', 'Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSent(true);
      playSuccessAnimation();
    }, 1500);
  };

  const handleBackToLogin = () => {
    navigation.goBack();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <LinearGradient
        colors={
          theme.isDark
            ? ['rgba(52, 211, 153, 0.06)', 'rgba(6, 78, 59, 0.02)']
            : ['rgba(16, 185, 129, 0.08)', 'rgba(5, 150, 105, 0.03)']
        }
        style={StyleSheet.absoluteFill}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Back Button */}
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <MaterialIcons name="arrow-back-ios" size={20} color={theme.colors.primary} />
          </TouchableOpacity>

          <Animated.View
            style={[
              styles.contentContainer,
              {
                opacity: fadeIn,
                transform: [{ translateY: slideUp }],
              },
            ]}
          >
            {!sent ? (
              <>
                {/* Icon */}
                <View style={styles.iconContainer}>
                  <LinearGradient
                    colors={[theme.colors.primary, theme.colors.secondary]}
                    style={styles.iconGradient}
                  >
                    <MaterialIcons name="lock-reset" size={32} color={theme.colors.white} />
                  </LinearGradient>
                </View>

                <Text style={styles.title}>Forgot Password?</Text>
                <Text style={styles.subtitle}>
                  No worries! Enter your registered mobile number and we'll send you a reset link via SMS.
                </Text>

                {/* Card */}
                <View style={[styles.card, theme.shadows.premium]}>
                  <Input
                    label="Registered Mobile Number"
                    placeholder="98765 43210"
                    value={mobile}
                    onChangeText={setMobile}
                    iconName="phone-android"
                    keyboardType="phone-pad"
                  />

                  <Button
                    title="Send Reset Link"
                    onPress={handleSendReset}
                    loading={loading}
                    style={styles.sendBtn}
                  />

                  <TouchableOpacity onPress={handleBackToLogin} style={styles.backToLoginBtn}>
                    <MaterialIcons name="arrow-back" size={16} color={theme.colors.primary} />
                    <Text style={styles.backToLoginText}>Back to Login</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              /* Success State */
              <Animated.View
                style={[
                  styles.successContainer,
                  {
                    transform: [{ scale: successScale }],
                    opacity: successOpacity,
                  },
                ]}
              >
                <View style={styles.successIconContainer}>
                  <LinearGradient
                    colors={[theme.colors.primary, theme.colors.secondary]}
                    style={styles.successIconGradient}
                  >
                    <MaterialIcons name="check" size={48} color={theme.colors.white} />
                  </LinearGradient>
                </View>

                <Text style={styles.successTitle}>Link Sent!</Text>
                <Text style={styles.successSubtitle}>
                  A password reset link has been sent to{'\n'}
                  <Text style={styles.successMobile}>{mobile}</Text>
                  {'\n'}Please check your SMS inbox.
                </Text>

                <Button
                  title="Back to Login"
                  onPress={handleBackToLogin}
                  variant="secondary"
                  style={styles.backLoginBtn}
                />

                <TouchableOpacity
                  onPress={() => {
                    setSent(false);
                    successScale.setValue(0);
                    successOpacity.setValue(0);
                  }}
                  style={styles.resendBtn}
                >
                  <Text style={styles.resendText}>Didn't receive? Resend</Text>
                </TouchableOpacity>
              </Animated.View>
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.containerPadding,
    paddingVertical: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 40,
  },
  iconContainer: {
    marginBottom: 24,
  },
  iconGradient: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    ...theme.typography.headlineLgMobile,
    color: theme.colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
    paddingHorizontal: 16,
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
  sendBtn: {
    marginTop: 16,
  },
  backToLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
    paddingVertical: 8,
  },
  backToLoginText: {
    ...theme.typography.bodySm,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  // Success state
  successContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
    width: '100%',
  },
  successIconContainer: {
    marginBottom: 24,
  },
  successIconGradient: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 10,
  },
  successTitle: {
    ...theme.typography.headlineLg,
    color: theme.colors.primary,
    fontWeight: '700',
    marginBottom: 12,
  },
  successSubtitle: {
    ...theme.typography.bodyLg,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  successMobile: {
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  backLoginBtn: {
    width: '100%',
    maxWidth: 280,
    marginBottom: 16,
    backgroundColor: theme.colors.card,
  },
  resendBtn: {
    paddingVertical: 12,
  },
  resendText: {
    ...theme.typography.bodySm,
    color: theme.colors.outline,
    fontWeight: '600',
  },
});
