import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { RootStackParamList } from '../types';
import { APP_LINKS } from '../constants/links';
import { SupportContactButtons } from '../components/SupportContactButtons';
import { color, radius, space } from '../theme';
import { Button, Checkbox, Icon, Screen, Text, TextField } from '../ui';
import { filterEmail, filterName, isValidEmail, isValidName, LIMITS } from '../utils/inputRules';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RegisterRouteProp = RouteProp<RootStackParamList, 'Register'>;

// Validate and parse date string in DD/MM/YYYY format
function parseDate(dateStr: string): { valid: boolean; date?: Date; error?: string } {
  if (!dateStr.trim()) {
    return { valid: true }; // Empty is valid (optional field)
  }

  // Remove any non-digit characters and reformat
  const digits = dateStr.replace(/\D/g, '');

  if (digits.length !== 8) {
    return { valid: false, error: 'Enter date as DD/MM/YYYY' };
  }

  const day = parseInt(digits.substring(0, 2), 10);
  const month = parseInt(digits.substring(2, 4), 10);
  const year = parseInt(digits.substring(4, 8), 10);

  // Basic validation
  if (month < 1 || month > 12) {
    return { valid: false, error: 'Invalid month (01-12)' };
  }

  if (day < 1 || day > 31) {
    return { valid: false, error: 'Invalid day (01-31)' };
  }

  const currentYear = new Date().getFullYear();
  if (year < 1900 || year > currentYear) {
    return { valid: false, error: `Invalid year (1900-${currentYear})` };
  }

  // Create date and validate
  const date = new Date(year, month - 1, day);

  // Check if date is valid (handles cases like Feb 30)
  if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
    return { valid: false, error: 'Invalid date' };
  }

  // Check if date is not in the future
  if (date > new Date()) {
    return { valid: false, error: 'Birth date cannot be in the future' };
  }

  return { valid: true, date };
}

// Format date input as user types (DD/MM/YYYY)
function formatDateInput(text: string): string {
  const digits = text.replace(/\D/g, '');

  if (digits.length <= 2) {
    return digits;
  } else if (digits.length <= 4) {
    return `${digits.substring(0, 2)}/${digits.substring(2)}`;
  } else {
    return `${digits.substring(0, 2)}/${digits.substring(2, 4)}/${digits.substring(4, 8)}`;
  }
}

export function RegisterScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RegisterRouteProp>();
  const { registerAndLogin } = useAuth();

  const { whatsapp_number, country_code } = route.params;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [birthDateText, setBirthDateText] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const hasEmail = email.trim().length > 0;
  const hasBirthDate = birthDateText.trim().length === 10;
  const canRegister = hasEmail && hasBirthDate && termsAccepted;

  const handleDateChange = (text: string) => {
    const formatted = formatDateInput(text);
    setBirthDateText(formatted);

    // Clear error while typing
    if (dateError) {
      setDateError(null);
    }
  };

  const handleRegister = async () => {
    setNameError(null);
    setEmailError(null);
    setFormError(null);
    if (!name.trim()) {
      setNameError('Please enter your name');
      return;
    }
    if (!isValidName(name)) {
      setNameError('Use letters only, at least 2 characters');
      return;
    }

    if (!email.trim()) {
      setEmailError('Please enter your email');
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError('Enter a valid email address, like name@example.com');
      return;
    }

    // Validate birth date (required)
    if (!birthDateText.trim()) {
      setDateError('Birth date is required');
      return;
    }
    const dateResult = parseDate(birthDateText);
    if (!dateResult.valid) {
      setDateError(dateResult.error || 'Invalid date');
      return;
    }
    if (!dateResult.date) {
      setDateError('Birth date is required');
      return;
    }

    if (!termsAccepted) {
      setFormError('Please accept the Terms & Conditions and Privacy Policy');
      return;
    }

    setIsLoading(true);
    try {
      // Register and login (WhatsApp already verified via OTP)
      await registerAndLogin({
        name: name.trim(),
        email: email.trim(),
        birth_date: `${dateResult.date.getFullYear()}-${String(dateResult.date.getMonth() + 1).padStart(2, '0')}-${String(dateResult.date.getDate()).padStart(2, '0')}`,
        whatsapp_number: whatsapp_number,
        country_code: country_code,
      });

      // Navigate directly to main app (already logged in)
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Registration failed';
      setFormError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen
      header={{ title: 'Create Account', subtitle: 'Join Shrota and start listening', onBack: () => navigation.goBack() }}
      contentStyle={styles.content}
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Verified WhatsApp number (read-only) */}
        <View style={styles.verified} accessible accessibilityLabel={`Verified WhatsApp number plus ${country_code} ${whatsapp_number}`}>
          <Icon name="logo-whatsapp" color="success" />
          <Text variant="bodyStrong" style={styles.verifiedNumber}>
            +{country_code} {whatsapp_number}
          </Text>
          <Icon name="checkmark-circle" size="sm" color="success" />
        </View>

        <View style={styles.fields}>
          <TextField
            label="Name"
            required
            leftIcon="person-outline"
            placeholder="Your full name"
            value={name}
            onChangeText={(t) => {
              setName(filterName(t));
              setNameError(null);
            }}
            autoCapitalize="words"
            maxLength={LIMITS.name}
            error={nameError}
          />
          <TextField
            label="Email"
            required
            leftIcon="mail-outline"
            placeholder="your@email.com"
            value={email}
            onChangeText={(t) => {
              setEmail(filterEmail(t));
              setEmailError(null);
            }}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
            maxLength={LIMITS.email}
            error={emailError}
          />
          <TextField
            label="Birth Date"
            required
            leftIcon="calendar-outline"
            placeholder="DD/MM/YYYY"
            value={birthDateText}
            onChangeText={handleDateChange}
            keyboardType="number-pad"
            maxLength={10}
            error={dateError}
          />
        </View>

        <Checkbox checked={termsAccepted} onChange={setTermsAccepted} accessibilityLabel="I agree to the Terms and Conditions and Privacy Policy">
          I agree to the{' '}
          <Text variant="captionStrong" color="accent" onPress={() => Linking.openURL(APP_LINKS.termsAndConditions)}>
            Terms & Conditions
          </Text>{' '}
          and{' '}
          <Text variant="captionStrong" color="accent" onPress={() => Linking.openURL(APP_LINKS.privacyPolicy)}>
            Privacy Policy
          </Text>
        </Checkbox>

        {formError ? (
          <Text variant="caption" color="danger" style={styles.formError}>
            {formError}
          </Text>
        ) : null}

        <View style={styles.cta}>
          <Button label="Register" onPress={handleRegister} loading={isLoading} disabled={!canRegister} />
        </View>

        <View style={styles.support}>
          <SupportContactButtons />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xxl, paddingTop: space.lg, paddingBottom: space.xxl },
  verified: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: color.surface, marginBottom: space.lg },
  verifiedNumber: { flex: 1 },
  fields: { gap: space.md, marginBottom: space.md },
  formError: { marginTop: space.xs },
  cta: { marginTop: space.lg },
  support: { marginTop: space.xxxl },
});
