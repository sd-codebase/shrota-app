import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { SUPPORT_CONTACT } from '../constants/links';
import { space } from '../theme';
import { IconButton, Text } from '../ui';

/** "Need help? Contact us" with WhatsApp, call and email buttons. Used on the sign-in screens. */
export function SupportContactButtons({ emailSubject = 'Shrota App Support' }: { emailSubject?: string }) {
  return (
    <View style={styles.wrap}>
      <Text variant="body" color="muted">
        Need help? Contact us
      </Text>
      <View style={styles.row}>
        <IconButton icon="logo-whatsapp" variant="surface" iconColor="success" label="WhatsApp support" onPress={() => Linking.openURL(SUPPORT_CONTACT.whatsappUrl)} />
        <IconButton icon="call" variant="surface" iconColor="accent" label="Call support" onPress={() => Linking.openURL(`tel:${SUPPORT_CONTACT.phone}`)} />
        <IconButton icon="mail" variant="surface" iconColor="accent" label="Email support" onPress={() => Linking.openURL(`mailto:${SUPPORT_CONTACT.email}?subject=${encodeURIComponent(emailSubject)}`)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.md },
  row: { flexDirection: 'row', gap: space.lg },
});
