import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { RootStackParamList } from '../types';
import { SUPPORT_CONTACT } from '../constants/links';
import { CountryCodePicker, DEFAULT_COUNTRY_CODE } from '../components/CountryCodePicker';
import { palette, radius, space } from '../theme';
import { Button, IconButton, Screen, Text, TextField } from '../ui';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type LoginMode = 'whatsapp' | 'email';

export function LoginScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { sendOTP } = useAuth();

  const [loginMode, setLoginMode] = useState<LoginMode>('whatsapp');
  const [identifier, setIdentifier] = useState('');
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOTP = async () => {
    if (loginMode === 'whatsapp') {
      if (!identifier.trim() || identifier.trim().length !== 10) {
        setError('Please enter a valid 10-digit WhatsApp number');
        return;
      }

      setError(null);
      setIsLoading(true);
      try {
        const { user_exists } = await sendOTP({
          identifier: identifier.trim(),
          otp_type: 'whatsapp',
          country_code: countryCode,
        });

        navigation.navigate('OTPVerification', {
          identifier: identifier.trim(),
          otp_type: 'whatsapp',
          user_exists,
          country_code: countryCode,
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to send OTP';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    } else {
      if (!identifier.trim()) {
        setError('Please enter your email');
        return;
      }

      setError(null);
      setIsLoading(true);
      try {
        await sendOTP({
          identifier: identifier.trim().toLowerCase(),
          otp_type: 'email',
        });

        navigation.navigate('OTPVerification', {
          identifier: identifier.trim().toLowerCase(),
          otp_type: 'email',
          user_exists: true,
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to send OTP';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const switchMode = () => {
    setIdentifier('');
    setError(null);
    setLoginMode(loginMode === 'whatsapp' ? 'email' : 'whatsapp');
  };

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <View style={styles.header}>
              <View style={styles.logoTile} accessible accessibilityLabel="Shrota">
                <Image source={require('../../assets/logo-mark.png')} style={styles.logo} contentFit="contain" />
              </View>
              <Text variant="display" align="center" style={styles.title}>
                Welcome to Shrota
              </Text>
              <Text variant="bodyLarge" color="muted" align="center">
                {loginMode === 'whatsapp' ? 'Sign in with your WhatsApp number' : 'Sign in with your email'}
              </Text>
            </View>

            {loginMode === 'whatsapp' ? (
              <View style={styles.phoneRow}>
                <CountryCodePicker value={countryCode} onChange={setCountryCode} />
                <View style={styles.phoneField}>
                  <TextField
                    leftIcon="logo-whatsapp"
                    placeholder="WhatsApp number"
                    value={identifier}
                    onChangeText={(text) => {
                      setIdentifier(text.replace(/\D/g, '').slice(0, 10));
                      setError(null);
                    }}
                    keyboardType="number-pad"
                    maxLength={10}
                    error={error}
                  />
                </View>
              </View>
            ) : (
              <TextField
                leftIcon="mail-outline"
                placeholder="Email"
                value={identifier}
                onChangeText={(text) => {
                  setIdentifier(text);
                  setError(null);
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                error={error}
              />
            )}

            <View style={styles.actions}>
              <Button label="Send OTP" onPress={handleSendOTP} loading={isLoading} />
              <Button
                label={loginMode === 'whatsapp' ? 'Use Email to login' : 'Use WhatsApp to login'}
                variant="ghost"
                onPress={switchMode}
              />
            </View>

            <View style={styles.support}>
              <Text variant="body" color="muted">
                Need help? Contact us
              </Text>
              <View style={styles.supportButtons}>
                <IconButton icon="logo-whatsapp" variant="surface" iconColor="success" label="WhatsApp support" onPress={() => Linking.openURL(SUPPORT_CONTACT.whatsappUrl)} />
                <IconButton icon="call" variant="surface" iconColor="accent" label="Call support" onPress={() => Linking.openURL(`tel:${SUPPORT_CONTACT.phone}`)} />
                <IconButton icon="mail" variant="surface" iconColor="accent" label="Email support" onPress={() => Linking.openURL(`mailto:${SUPPORT_CONTACT.email}?subject=Shrota App Support`)} />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  keyboardView: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  content: { flex: 1, paddingHorizontal: space.xxl, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: space.huge },
  logoTile: { width: 88, height: 88, borderRadius: radius.pill, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logo: { width: 72, height: 72 },
  title: { marginTop: space.lg, marginBottom: space.sm },
  phoneRow: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  phoneField: { flex: 1 },
  actions: { marginTop: space.lg, gap: space.xs },
  support: { alignItems: 'center', marginTop: space.xxxl, gap: space.md },
  supportButtons: { flexDirection: 'row', gap: space.lg },
});
