import React, { useState, useCallback, useRef } from 'react';
import * as Application from 'expo-application';
import { filterAddress, filterDigits, filterLandmark, filterPlace, isValidPhone, isValidPin, LIMITS, phoneError } from '../utils/inputRules';
import { Linking, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, CompositeNavigationProp, useFocusEffect, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PreferencesModal } from '../components/PreferencesModal';
import { OtpInput, OtpInputHandle } from '../components/OtpInput';
import { CountryCodePicker } from '../components/CountryCodePicker';
import { useAuth } from '../context/AuthContext';
import { useBilling } from '../context/BillingContext';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import { RootStackParamList, ProfileStackParamList, Genre, Language, UpdateProfilePayload } from '../types';
import { getUserPreferences, UserPreferences } from '../services/preferencesService';
import { fetchGenres, fetchLanguages } from '../services/api';
import { deactivateAccount, updateProfile, sendChangeWhatsAppOTP, verifyChangeWhatsApp } from '../services/authApi';
import { getSubscriptionStatus, SubscriptionStatus } from '../services/paymentsApi';
import { APP_LINKS, SOCIAL_LINKS, SUPPORT_CONTACT } from '../constants/links';
import { pagePadding, space } from '../theme';
import {
  Avatar, BottomSheet, Button, Dialog, IconButton, IconName, ListGroup, ListRow, Screen, Tag, Text, TextField,
} from '../ui';

type NavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<ProfileStackParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

const EMPTY_ADDRESS = { address: '', village_landmark: '', tahsil_city: '', district: '', state: '', pin_code: '' };

const LINK_ICONS: Record<string, IconName> = {
  twitter: 'logo-twitter', youtube: 'logo-youtube', facebook: 'logo-facebook', instagram: 'logo-instagram', whatsapp: 'logo-whatsapp',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** YYYY-MM-DD to "05 Mar 1990", parsed by hand to avoid timezone shifts. */
function formatDate(dateString?: string) {
  if (!dateString) return 'Not set';
  const [year, month, day] = dateString.split('-').map(Number);
  return `${String(day).padStart(2, '0')} ${MONTHS[month - 1]} ${year}`;
}

const openLink = (url: string) => Linking.openURL(url).catch((err) => console.error('Failed to open URL:', err));

export function ProfileScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp<ProfileStackParamList, 'ProfileMain'>>();
  const { user, token, logout, refreshUser } = useAuth();
  const billing = useBilling();
  const { isEnabled } = useFeatureFlags();
  const paymentsEnabled = isEnabled('payments');
  const supportEnabled = isEnabled('support');

  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [loadingPreferences, setLoadingPreferences] = useState(true);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [preferencesInitialStep, setPreferencesInitialStep] = useState<'genres' | 'languages'>('genres');

  const [showAddress, setShowAddress] = useState(false);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);
  const [pinCodeError, setPinCodeError] = useState('');

  const [editingWhatsApp, setEditingWhatsApp] = useState(false);
  const [whatsappInput, setWhatsappInput] = useState('');
  const [whatsappCountryCode, setWhatsappCountryCode] = useState(user?.country_code || '91');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const otpRef = useRef<OtpInputHandle>(null);

  const [confirm, setConfirm] = useState<null | 'logout' | 'delete'>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);
  const tell = (title: string, message: string) => setNotice({ title, message });

  // Refresh on focus so a purchase made elsewhere shows up straight away.
  useFocusEffect(
    useCallback(() => {
      if (!paymentsEnabled) return;
      getSubscriptionStatus().then(setSubscription).catch(() => setSubscription(null));
    }, [paymentsEnabled]),
  );

  const loadPreferences = useCallback(async () => {
    try {
      setLoadingPreferences(true);
      const [prefs, genresData, languagesData] = await Promise.all([getUserPreferences(), fetchGenres(), fetchLanguages()]);
      setPreferences(prefs);
      setGenres(genresData);
      setLanguages(languagesData);
    } catch {
      // Ignore load errors
    } finally {
      setLoadingPreferences(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPreferences();
    }, [loadPreferences]),
  );

  const namesOf = (ids: string[] | undefined, all: { id: string; name: string }[]) => {
    if (!ids || ids.length === 0) return 'Not set';
    return ids.map((id) => all.find((x) => x.id === id)?.name).filter(Boolean).join(', ') || 'Not set';
  };

  const handleRestorePurchases = async () => {
    setRestoring(true);
    try {
      const unlocked = await billing.restorePurchases();
      setSubscription(await getSubscriptionStatus().catch(() => null));
      tell(
        'Restore purchases',
        unlocked > 0
          ? `Restored ${unlocked} purchase${unlocked === 1 ? '' : 's'} from Google Play.`
          : 'No purchases found for the Google account on this phone.',
      );
    } catch (e: any) {
      tell('Restore failed', e?.message || 'Could not reach Google Play. Please try again.');
    } finally {
      setRestoring(false);
    }
  };

  // ---- Address ----
  const openAddress = () => {
    setAddressForm({
      address: user?.address || '',
      village_landmark: user?.village_landmark || '',
      tahsil_city: user?.tahsil_city || '',
      district: user?.district || '',
      state: user?.state || '',
      pin_code: user?.pin_code || '',
    });
    setPinCodeError('');
    setShowAddress(true);
  };

  const handleSaveAddress = async () => {
    if (addressForm.pin_code && !isValidPin(addressForm.pin_code)) {
      setPinCodeError('Enter a valid 6-digit pin code (cannot start with 0)');
      return;
    }
    if (!token) {
      tell('Error', 'You must be logged in to update your address.');
      return;
    }
    setSavingAddress(true);
    try {
      const payload: UpdateProfilePayload = {};
      (Object.keys(addressForm) as (keyof typeof addressForm)[]).forEach((key) => {
        const value = addressForm[key].trim();
        if (value !== (user?.[key] || '')) payload[key] = value || undefined;
      });
      if (Object.keys(payload).length > 0) {
        await updateProfile(token, payload);
        await refreshUser();
      }
      setShowAddress(false);
    } catch (error: unknown) {
      tell('Error', error instanceof Error ? error.message : 'Failed to save address. Please try again.');
    } finally {
      setSavingAddress(false);
    }
  };

  // ---- WhatsApp ----
  const startEditWhatsApp = (prefill: string) => {
    setWhatsappInput(prefill);
    setWhatsappCountryCode(user?.country_code || '91');
    setEditingWhatsApp(true);
  };

  const sendVerifyOtp = async (numberArg?: string) => {
    const number = numberArg || whatsappInput || user?.whatsapp_number;
    const cc = whatsappCountryCode || user?.country_code || '91';
    if (!number || !isValidPhone(number, cc)) {
      tell('Error', phoneError(cc));
      return;
    }
    if (!token) return;
    setSendingOtp(true);
    try {
      await sendChangeWhatsAppOTP(token, { whatsapp_number: number, country_code: cc });
      setOtp(Array(6).fill(''));
      setEditingWhatsApp(false);
      setShowOtp(true);
    } catch (error: unknown) {
      tell('Error', error instanceof Error ? error.message : 'Failed to send OTP');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const code = otp.join('');
    if (code.length !== 6) {
      tell('Error', 'Please enter a 6-digit OTP');
      return;
    }
    if (!token) return;
    setVerifyingOtp(true);
    try {
      await verifyChangeWhatsApp(token, {
        whatsapp_number: whatsappInput || user?.whatsapp_number || '',
        country_code: whatsappCountryCode || user?.country_code || '91',
        otp: code,
      });
      await refreshUser();
      setShowOtp(false);
      setOtp(Array(6).fill(''));
      tell('Success', 'WhatsApp number verified successfully!');
    } catch (error: unknown) {
      tell('Error', error instanceof Error ? error.message : 'Failed to verify OTP');
    } finally {
      setVerifyingOtp(false);
    }
  };

  // Deep links from reminder alerts (verify or change the WhatsApp number).
  useFocusEffect(
    useCallback(() => {
      const action = route.params?.action;
      if (!action) return;
      if (action === 'verify-whatsapp') {
        setWhatsappInput(user?.whatsapp_number || '');
        setWhatsappCountryCode(user?.country_code || '91');
        sendVerifyOtp(user?.whatsapp_number || undefined);
      } else if (action === 'change-whatsapp') {
        startEditWhatsApp('');
      }
      navigation.setParams({ action: undefined } as any);
    }, [route.params?.action]),
  );

  // ---- Logout / delete ----
  const resetToLogin = () => (navigation as any).reset({ index: 0, routes: [{ name: 'Login' }] });

  const handleConfirm = async () => {
    if (confirm === 'logout') {
      await logout();
      setConfirm(null);
      resetToLogin();
      return;
    }
    setBusy(true);
    try {
      if (!token) {
        setConfirm(null);
        tell('Error', 'You must be logged in to delete your account.');
        return;
      }
      await deactivateAccount(token);
      await logout();
      setConfirm(null);
      resetToLogin();
    } catch (error: unknown) {
      setConfirm(null);
      tell('Error', error instanceof Error ? error.message : 'Failed to delete account. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const address = [user?.address, user?.village_landmark, user?.tahsil_city, user?.district, user?.state, user?.pin_code]
    .filter(Boolean)
    .join(', ');
  const setField = (key: keyof typeof EMPTY_ADDRESS) => (text: string) => setAddressForm((prev) => ({ ...prev, [key]: text }));

  return (
    <Screen header={{ title: 'Profile' }}>
      <View style={styles.body}>
        <View style={styles.hero}>
          <Avatar name={user?.name || 'User'} diameter={88} />
          <Text variant="title" align="center">
            {user?.name || 'User'}
          </Text>
        </View>

        <ListGroup title="Account">
          {user?.email ? (
            <ListRow icon="mail-outline" title={user.email} subtitle={user.is_email_verified ? 'Verified' : 'Not verified'} right={null} />
          ) : null}
          <ListRow
            icon="logo-whatsapp"
            title={user?.whatsapp_number ? `${user.country_code ? `+${user.country_code} ` : ''}${user.whatsapp_number}` : 'Add WhatsApp number'}
            subtitle={user?.whatsapp_number ? (user.is_whatsapp_verified ? 'Verified, tap to change' : 'Not verified') : 'Used to sign in'}
            onPress={() => startEditWhatsApp(user?.is_whatsapp_verified ? '' : user?.whatsapp_number || '')}
            right={
              user?.whatsapp_number && !user.is_whatsapp_verified ? (
                <Button label="Verify" size="sm" fullWidth={false} loading={sendingOtp} onPress={() => { startEditWhatsApp(user.whatsapp_number || ''); sendVerifyOtp(user.whatsapp_number || undefined); }} />
              ) : user?.is_whatsapp_verified ? (
                <Tag kind="owned" label="Verified" />
              ) : undefined
            }
          />
          {user?.birth_date ? <ListRow icon="calendar-outline" title={formatDate(user.birth_date)} subtitle="Date of birth" right={null} /> : null}
        </ListGroup>

        {paymentsEnabled ? (
          <ListGroup title="Subscription">
            <ListRow
              icon="star"
              title={subscription?.is_active ? subscription.plan_name || 'Subscribed' : 'Subscribe'}
              subtitle={
                subscription?.is_active && subscription.expires_at
                  ? `${subscription.auto_renewing ? 'Renews' : 'Ends'} on ${new Date(subscription.expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                  : 'Unlock every subscriber audiobook'
              }
              onPress={() => navigation.navigate('Subscription')}
            />
            <ListRow
              icon="receipt-outline"
              title="My purchases"
              subtitle="Audiobooks and subscriptions you bought"
              onPress={() => navigation.navigate('Purchases')}
            />
            <ListRow
              icon="refresh"
              title="Restore purchases"
              subtitle="Bought on another phone or reinstalled the app?"
              onPress={handleRestorePurchases}
              disabled={restoring}
            />
          </ListGroup>
        ) : null}

        <ListGroup title="Address">
          <ListRow icon="location-outline" title={address ? 'Edit address' : 'Add address'} subtitle={address || 'Tap to add your address'} onPress={openAddress} />
        </ListGroup>

        <ListGroup title="Preferences">
          <ListRow
            icon="language-outline"
            title="Languages"
            subtitle={loadingPreferences ? 'Loading...' : namesOf(preferences?.languageIds, languages)}
            onPress={() => { setPreferencesInitialStep('languages'); setShowPreferencesModal(true); }}
          />
          <ListRow
            icon="library-outline"
            title="Favourite genres"
            subtitle={loadingPreferences ? 'Loading...' : namesOf(preferences?.genreIds, genres)}
            onPress={() => { setPreferencesInitialStep('genres'); setShowPreferencesModal(true); }}
          />
        </ListGroup>

        <ListGroup title="Support">
          {supportEnabled ? <ListRow icon="help-buoy-outline" title="Help & support" subtitle="Message us and see our replies" onPress={() => (navigation as any).navigate('Support')} /> : null}
          <ListRow icon="logo-whatsapp" title="WhatsApp support" onPress={() => openLink(SUPPORT_CONTACT.whatsappUrl)} />
          <ListRow icon="call-outline" title="Call support" onPress={() => openLink(`tel:${SUPPORT_CONTACT.phone}`)} />
          <ListRow icon="mail-outline" title="Email support" onPress={() => openLink(`mailto:${SUPPORT_CONTACT.email}?subject=Shrota App Support`)} />
        </ListGroup>

        <ListGroup title="Links">
          <ListRow icon="globe-outline" title="Website" onPress={() => openLink(APP_LINKS.website)} right={null} />
          <ListRow icon="shield-checkmark-outline" title="Privacy policy" onPress={() => openLink(APP_LINKS.privacyPolicy)} right={null} />
          <ListRow icon="document-text-outline" title="Terms & conditions" onPress={() => openLink(APP_LINKS.termsAndConditions)} right={null} />
          <ListRow icon="mail-outline" title="Contact" onPress={() => openLink(APP_LINKS.contact)} right={null} />
          <ListRow icon="shield-outline" title="Vulnerability disclosure" onPress={() => openLink(APP_LINKS.vulnerabilityDisclosure)} right={null} />
        </ListGroup>

        <Text variant="label" color="muted" style={styles.heading}>
          Connect with us
        </Text>
        <View style={styles.social}>
          {SOCIAL_LINKS.map((link) => (
            <IconButton key={link.key} icon={LINK_ICONS[link.key] ?? 'link-outline'} variant="surface" iconColor="accent" label={`Shrota on ${link.key}`} onPress={() => openLink(link.url)} />
          ))}
        </View>

        <ListGroup>
          <ListRow icon="log-out-outline" title="Log out" danger right={null} onPress={() => setConfirm('logout')} />
        </ListGroup>

        <Text variant="caption" color="muted" align="center">
          App version {Application.nativeApplicationVersion || '1.0.0'}
        </Text>
        <Button label="Delete my account" variant="ghost" size="sm" onPress={() => setConfirm('delete')} />
      </View>

      <PreferencesModal
        visible={showPreferencesModal}
        onComplete={() => { setShowPreferencesModal(false); loadPreferences(); }}
        onClose={() => setShowPreferencesModal(false)}
        initialGenreIds={preferences?.genreIds || []}
        initialLanguageIds={preferences?.languageIds || []}
        isEditing={true}
        initialStep={preferencesInitialStep}
      />

      <BottomSheet
        visible={showAddress}
        onClose={() => setShowAddress(false)}
        title="Edit address"
        footer={
          <View style={styles.footerStack}>
            {pinCodeError ? (
              <Text variant="caption" color="danger">
                {pinCodeError}
              </Text>
            ) : null}
            <Button label="Save address" onPress={handleSaveAddress} loading={savingAddress} />
          </View>
        }
      >
        <View style={styles.form}>
          <TextField label="Address" value={addressForm.address} onChangeText={(t) => setField('address')(filterAddress(t))} placeholder="Enter your address" multiline maxLength={500} />
          <TextField label="Village / landmark" value={addressForm.village_landmark} onChangeText={(t) => setField('village_landmark')(filterLandmark(t))} placeholder="Enter village or landmark" maxLength={200} />
          <TextField label="Tahsil / city" value={addressForm.tahsil_city} onChangeText={(t) => setField('tahsil_city')(filterPlace(t))} placeholder="Enter tahsil or city" maxLength={100} />
          <TextField label="District" value={addressForm.district} onChangeText={(t) => setField('district')(filterPlace(t))} placeholder="Enter district" maxLength={100} />
          <TextField label="State" value={addressForm.state} onChangeText={(t) => setField('state')(filterPlace(t))} placeholder="Enter state" maxLength={100} />
          <TextField
            label="Pin code"
            value={addressForm.pin_code}
            onChangeText={(text) => { setField('pin_code')(filterDigits(text, LIMITS.pin)); if (pinCodeError) setPinCodeError(''); }}
            placeholder="Enter 6-digit pin code"
            keyboardType="numeric"
            maxLength={6}
            error={pinCodeError || null}
          />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={editingWhatsApp}
        onClose={() => setEditingWhatsApp(false)}
        title="WhatsApp number"
        footer={<Button label="Send OTP" onPress={() => sendVerifyOtp()} loading={sendingOtp} disabled={whatsappInput.length !== 10} />}
      >
        <View style={styles.form}>
          <Text variant="body" color="soft">
            We will send a 6-digit code to this number on WhatsApp.
          </Text>
          <View style={styles.phoneRow}>
            <CountryCodePicker value={whatsappCountryCode} onChange={setWhatsappCountryCode} />
            <View style={styles.phoneField}>
              <TextField
                value={whatsappInput}
                onChangeText={(text) => setWhatsappInput(filterDigits(text, 10))}
                keyboardType="number-pad"
                placeholder="10-digit number"
                maxLength={10}
                accessibilityLabel="WhatsApp number"
              />
            </View>
          </View>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={showOtp}
        onClose={() => setShowOtp(false)}
        title="Verify WhatsApp"
        footer={<Button label="Verify" onPress={handleVerifyOtp} loading={verifyingOtp} disabled={otp.join('').length !== 6} />}
      >
        <View style={styles.form}>
          <Text variant="body" color="soft">
            Enter the 6-digit OTP sent to your WhatsApp number.
          </Text>
          <OtpInput ref={otpRef} value={otp} onChange={setOtp} disabled={verifyingOtp} />
        </View>
      </BottomSheet>

      <Dialog
        visible={confirm !== null}
        title={confirm === 'delete' ? 'Delete account' : 'Log out'}
        message={confirm === 'delete' ? 'Are you sure you want to delete your account? You will not be able to log in again.' : 'Are you sure you want to log out?'}
        cancel={{ label: 'Cancel', onPress: () => setConfirm(null) }}
        confirm={{ label: confirm === 'delete' ? 'Delete' : 'Log out', onPress: handleConfirm, destructive: true, loading: busy }}
      />
      <Dialog
        visible={notice !== null}
        title={notice?.title ?? ''}
        message={notice?.message}
        confirm={{ label: 'OK', onPress: () => setNotice(null) }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  footerStack: { gap: space.sm },
  body: { paddingHorizontal: pagePadding, paddingTop: space.md },
  hero: { alignItems: 'center', gap: space.md, paddingVertical: space.lg },
  heading: { marginBottom: space.sm },
  social: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.lg },
  form: { gap: space.md, paddingBottom: space.md },
  phoneRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  phoneField: { flex: 1 },
});
