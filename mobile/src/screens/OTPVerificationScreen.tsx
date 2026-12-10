import React, { useState, useRef, useEffect } from 'react';
import { ActivityIndicator, Animated, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { RootStackParamList } from '../types';
import { OTP_HELP } from '../constants/otpHelp';
import { OtpInput, OtpInputHandle } from '../components/OtpInput';
import { SupportContactButtons } from '../components/SupportContactButtons';
import { color, radius, size, space } from '../theme';
import { Button, Card, Icon, Screen, Text, Touchable } from '../ui';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type OTPRouteProp = RouteProp<RootStackParamList, 'OTPVerification'>;

const OTP_LENGTH = 6;
const AUTO_SUBMIT_DELAY = 3000; // 3 seconds

export function OTPVerificationScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<OTPRouteProp>();
  const { login, sendOTP, verifyOTPOnly } = useAuth();

  const { identifier, otp_type, user_exists, country_code } = route.params;
  const isWhatsApp = otp_type === 'whatsapp';

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [isAutoSubmitting, setIsAutoSubmitting] = useState(false);
  const [instructionsExpanded, setInstructionsExpanded] = useState(false);

  const otpRef = useRef<OtpInputHandle>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const autoSubmitTimer = useRef<NodeJS.Timeout | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Focus first input on mount
  useEffect(() => {
    setTimeout(() => {
      otpRef.current?.focus();
    }, 100);
  }, []);

  // Countdown timer for resend OTP
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Check if OTP is complete
  const isOtpComplete = otp.every((d) => d !== '');

  // Auto-submit when OTP is complete
  useEffect(() => {
    if (isOtpComplete && !isLoading) {
      setIsAutoSubmitting(true);
      progressAnim.setValue(0);

      // Start progress animation
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: AUTO_SUBMIT_DELAY,
        useNativeDriver: false,
      }).start();

      // Set timer for auto-submit
      autoSubmitTimer.current = setTimeout(() => {
        handleVerify();
      }, AUTO_SUBMIT_DELAY);
    } else {
      // Cancel auto-submit if OTP changes
      if (autoSubmitTimer.current) {
        clearTimeout(autoSubmitTimer.current);
        autoSubmitTimer.current = null;
      }
      setIsAutoSubmitting(false);
      progressAnim.setValue(0);
    }

    return () => {
      if (autoSubmitTimer.current) {
        clearTimeout(autoSubmitTimer.current);
      }
    };
  }, [otp, isOtpComplete]);

  const handleVerify = async () => {
    const otpString = otp.join('');
    if (otpString.length !== OTP_LENGTH) {
      setError('Please enter complete OTP');
      return;
    }

    // Cancel auto-submit timer if manually verifying
    if (autoSubmitTimer.current) {
      clearTimeout(autoSubmitTimer.current);
      autoSubmitTimer.current = null;
    }
    setIsAutoSubmitting(false);

    setError(null);
    setIsLoading(true);
    try {
      if (user_exists) {
        // Existing user — verify OTP and login
        await login({
          identifier,
          otp: otpString,
          otp_type,
          country_code: country_code || '91',
        });

        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs' }],
        });
      } else {
        // New user — verify OTP only, then navigate to registration
        await verifyOTPOnly({
          identifier,
          otp: otpString,
          otp_type,
          country_code: country_code || '91',
        });

        navigation.replace('Register', {
          whatsapp_number: identifier,
          country_code: country_code || '91',
        });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Invalid OTP';
      setError(message);
      // Clear OTP on error
      setOtp(Array(OTP_LENGTH).fill(''));
      otpRef.current?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError(null);
    setNotice(null);
    setIsResending(true);
    try {
      await sendOTP({ identifier, otp_type, country_code: country_code || '91' });
      setCountdown(60); // 60 seconds cooldown
      setNotice('OTP has been resent');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to resend OTP';
      setError(message);
    } finally {
      setIsResending(false);
    }
  };

  const maskedIdentifier = isWhatsApp
    ? `+XX ${identifier.slice(0, 2)}****${identifier.slice(-2)}`
    : identifier.replace(/(.{2})(.*)(@.*)/, '$1***$3');

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Screen header={{ title: 'Verify OTP', onBack: () => navigation.goBack() }} contentStyle={styles.content}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Icon name={isWhatsApp ? 'logo-whatsapp' : 'mail'} size="lg" color={isWhatsApp ? 'success' : 'accent'} />
          </View>
          <Text variant="bodyLarge" color="muted" align="center">
            {isWhatsApp ? 'Enter the 6-digit code sent to your WhatsApp' : 'Enter the 6-digit code sent to'}
          </Text>
          <Text variant="subtitle" align="center">
            {maskedIdentifier}
          </Text>
        </View>

        <OtpInput ref={otpRef} value={otp} onChange={(next) => { setOtp(next); if (error) setError(null); }} disabled={isLoading} />
        {error ? (
          <Text variant="caption" color="danger" align="center" style={styles.note}>
            {error}
          </Text>
        ) : notice ? (
          <Text variant="caption" color="success" align="center" style={styles.note}>
            {notice}
          </Text>
        ) : null}

        <View style={styles.cta}>
          <Button
            label={isAutoSubmitting ? 'Verifying...' : 'Verify & Continue'}
            onPress={handleVerify}
            loading={isLoading}
            disabled={!isOtpComplete}
          />
          {isAutoSubmitting ? (
            <View style={styles.autoTrack} accessibilityElementsHidden>
              <Animated.View style={[styles.autoFill, { width: progressWidth }]} />
            </View>
          ) : null}
        </View>

        <View style={styles.resend}>
          <Text variant="body" color="muted">
            Didn't receive the code?
          </Text>
          {countdown > 0 ? (
            <Text variant="bodyStrong" color="muted">
              Resend in {countdown}s
            </Text>
          ) : isResending ? (
            <ActivityIndicator size="small" color={color.accent} />
          ) : (
            <Touchable onPress={handleResendOTP} accessibilityLabel="Resend OTP" hitSlop={8}>
              <Text variant="bodyStrong" color="accent">
                Resend OTP
              </Text>
            </Touchable>
          )}
        </View>

        <View style={styles.support}>
          <SupportContactButtons emailSubject="Shrota App Support - OTP Issue" />
        </View>

        <Touchable
          onPress={() => setInstructionsExpanded(!instructionsExpanded)}
          accessibilityRole="button"
          accessibilityState={{ expanded: instructionsExpanded }}
          style={styles.helpToggle}
        >
          <Text variant="bodyStrong" color="muted">
            Need help finding OTP?
          </Text>
          <Icon name={instructionsExpanded ? 'chevron-up' : 'chevron-down'} size="sm" color="muted" />
        </Touchable>

        {instructionsExpanded ? (
          <Card style={styles.help}>
            {OTP_HELP[isWhatsApp ? 'whatsapp' : 'email'].map((lang) => (
              <View key={lang.language} style={styles.helpLanguage}>
                <Text variant="subtitle" color="accent">
                  {lang.language}
                </Text>
                <Text variant="body" color="soft">
                  {lang.intro}
                </Text>
                <Text variant="body" color="soft" style={styles.helpSteps}>
                  {lang.steps}
                </Text>
                {lang.tip ? (
                  <Text variant="caption" color="muted" style={styles.helpSteps}>
                    {lang.tip}
                  </Text>
                ) : null}
              </View>
            ))}
          </Card>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xxl, paddingTop: space.xxl, paddingBottom: space.xxl },
  header: { alignItems: 'center', gap: space.xs, marginBottom: space.xxl },
  iconCircle: { width: 88, height: 88, borderRadius: radius.pill, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  note: { marginTop: space.md },
  cta: { marginTop: space.xl, gap: space.sm },
  autoTrack: { height: size.progress, borderRadius: radius.pill, backgroundColor: color.track, overflow: 'hidden' },
  autoFill: { height: '100%', backgroundColor: color.accent },
  resend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, marginTop: space.lg },
  support: { marginTop: space.xxl },
  helpToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, marginTop: space.xxl, minHeight: size.touch },
  help: { marginTop: space.sm, gap: space.lg },
  helpLanguage: { gap: space.xs },
  helpSteps: { marginTop: space.sm },
});
