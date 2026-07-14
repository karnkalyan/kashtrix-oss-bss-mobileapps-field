import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { RootStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Button } from '../components/ui/Button';
import { useAlert } from '../components/ui/AlertProvider';

type OTPScreenNavigationProp = StackNavigationProp<RootStackParamList, 'OTP'>;
type OTPScreenRouteProp = RouteProp<RootStackParamList, 'OTP'>;

interface OTPScreenProps {
  navigation: OTPScreenNavigationProp;
  route: OTPScreenRouteProp;
}

const OTP_LENGTH = 6;
const RESEND_TIMER = 30;

export const OTPScreen: React.FC<OTPScreenProps> = ({ navigation, route }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();
  const { showAlert } = useAlert();
  const mobile = route.params?.mobile || '98765 43210';

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [timer, setTimer] = useState(RESEND_TIMER);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const inputRefs = useRef<(TextInput | null)[]>([]);
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(30)).current;
  const digitScales = useRef(Array.from({ length: OTP_LENGTH }, () => new Animated.Value(1))).current;
  const focusScales = useRef(Array.from({ length: OTP_LENGTH }, () => new Animated.Value(1))).current;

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
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.5)),
      }),
    ]).start();

    // Timer countdown
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleTextChange = (text: string, index: number) => {
    const cleanText = text.replace(/[^0-9]/g, '');
    if (cleanText.length > 1) {
      const nextOtp = Array(OTP_LENGTH).fill('');
      cleanText.slice(0, OTP_LENGTH).split('').forEach((digit, digitIndex) => {
        nextOtp[digitIndex] = digit;
        animateDigit(digitIndex);
      });
      setOtp(nextOtp);
      const nextIndex = Math.min(cleanText.length, OTP_LENGTH - 1);
      setFocusedIndex(nextIndex);
      requestAnimationFrame(() => inputRefs.current[nextIndex]?.focus());
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = cleanText;
    setOtp(newOtp);
    if (cleanText) {
      animateDigit(index);
    }

    // If entered a digit, move to next input box
    if (cleanText && index < OTP_LENGTH - 1) {
      setFocusedIndex(index + 1);
      requestAnimationFrame(() => inputRefs.current[index + 1]?.focus());
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    // On backspace, clear current or move focus to previous input box
    if (e.nativeEvent.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        const newOtp = [...otp];
        newOtp[index - 1] = '';
        setOtp(newOtp);
        setFocusedIndex(index - 1);
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  const handleVerify = () => {
    const otpString = otp.join('');
    if (otpString.length < OTP_LENGTH) {
      shake();
      showAlert('Invalid OTP', 'Please enter all 6 digits of the verification code.');
      return;
    }

    setLoading(true);
    // Mock API verification call
    setTimeout(() => {
      setLoading(false);
      if (otpString === '123456' || otpString === '111111') {
        showAlert('Verification Successful', 'Welcome back!');
        navigation.navigate('AppTabs', { screen: 'HomeTab' });
      } else {
        shake();
        showAlert('Incorrect Code', 'The verification code you entered is incorrect. Try 123456 or 111111.');
      }
    }, 1500);
  };

  const handleResend = () => {
    if (!canResend) return;
    setTimer(RESEND_TIMER);
    setCanResend(false);
    setOtp(Array(OTP_LENGTH).fill(''));
    inputRefs.current[0]?.focus();
    showAlert('OTP Resent', `A new verification code has been sent to ${mobile}.`);
  };

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const animateDigit = (index: number) => {
    Animated.sequence([
      Animated.timing(digitScales[index], { toValue: 1.08, duration: 90, useNativeDriver: true }),
      Animated.spring(digitScales[index], { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
    ]).start();
  };

  const animateFocus = (index: number, isFocused: boolean) => {
    Animated.spring(focusScales[index], {
      toValue: isFocused ? 1.04 : 1,
      friction: 7,
      tension: 140,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <MaterialIcons name="arrow-back" size={24} color={theme.colors.textPrimary} />
          </TouchableOpacity>

          <Animated.View
            style={[
              styles.contentContainer,
              {
                opacity: fadeIn,
                transform: [{ translateY: slideUp }, { translateX: shakeAnim }],
              },
            ]}
          >
            {/* Visual Icon */}
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={[theme.colors.primary, theme.colors.secondary]}
                style={styles.iconGradient}
              >
                <MaterialIcons name="security" size={36} color={theme.colors.white} />
              </LinearGradient>
            </View>

            {/* Typography */}
            <Text style={styles.title}>Verify Mobile</Text>
            <Text style={styles.subtitle}>
              We sent a verification code to{'\n'}
              <Text style={styles.mobileText}>{mobile}</Text>
            </Text>

            {/* OTP Input Grid */}
            <View style={styles.otpContainer}>
              {otp.map((digit, index) => (
                <Animated.View
                  key={index}
                  style={[
                    styles.otpBox,
                    focusedIndex === index && styles.otpBoxFocused,
                    digit !== '' && styles.otpBoxFilled,
                    { transform: [{ scale: Animated.multiply(digitScales[index], focusScales[index]) }] },
                  ]}
                >
                  <TextInput
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    style={[styles.otpInput, digit !== '' && styles.otpInputFilled]}
                    keyboardType="number-pad"
                    maxLength={1}
                    value={digit}
                    onChangeText={(text) => handleTextChange(text, index)}
                    onKeyPress={(e) => handleKeyPress(e, index)}
                    onFocus={() => {
                      setFocusedIndex(index);
                      animateFocus(index, true);
                    }}
                    onBlur={() => animateFocus(index, false)}
                    placeholder=""
                    placeholderTextColor={theme.colors.outlineVariant}
                    selectTextOnFocus={false}
                  />
                </Animated.View>
              ))}
            </View>

            {/* Timer countdown / Resend link */}
            <View style={styles.timerContainer}>
              {canResend ? (
                <TouchableOpacity onPress={handleResend} activeOpacity={0.7}>
                  <Text style={styles.resendActiveText}>Resend Code</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.timerText}>
                  Resend code in <Text style={styles.timerCount}>{timer}s</Text>
                </Text>
              )}
            </View>

            {/* Submit Action */}
            <Button
              title={loading ? 'Verifying...' : 'Verify & Proceed'}
              onPress={handleVerify}
              disabled={loading}
              loading={loading}
              style={styles.verifyBtn}
            />

            {/* Alternative Action */}
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.altMethodBtn}
            >
              <Text style={styles.altMethodText}>Use password instead</Text>
            </TouchableOpacity>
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
    marginBottom: 36,
  },
  mobileText: {
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  otpContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 26,
  },
  otpBox: {
    width: 50,
    height: 64,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.outlineVariant,
    backgroundColor: theme.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  otpBoxFocused: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.isDark ? 'rgba(52, 211, 153, 0.1)' : 'rgba(16, 185, 129, 0.06)',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 5,
  },
  otpBoxFilled: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.isDark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(16, 185, 129, 0.1)',
  },
  otpInput: {
    fontSize: 28,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    textAlign: 'center',
    width: '100%',
    height: '100%',
    padding: 0,
  },
  otpInputFilled: {
    color: theme.colors.primary,
  },
  timerContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  timerText: {
    ...theme.typography.bodySm,
    color: theme.colors.outline,
  },
  timerCount: {
    fontWeight: '700',
    color: theme.colors.primary,
  },
  resendActiveText: {
    ...theme.typography.bodyLg,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  verifyBtn: {
    width: '100%',
    maxWidth: 320,
    marginBottom: 16,
  },
  altMethodBtn: {
    paddingVertical: 12,
  },
  altMethodText: {
    ...theme.typography.bodySm,
    color: theme.colors.outline,
    fontWeight: '600',
  },
});
