import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useBilling, type PlanOffer } from '../context/BillingContext';
import { RootStackParamList } from '../types';
import { getStorePlans, getSubscriptionStatus, type SubscriptionStatus } from '../services/paymentsApi';
import { color, pagePadding, space } from '../theme';
import { Button, Card, Dialog, EmptyState, ErrorState, Icon, Screen, Skeleton, Text } from '../ui';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Subscription'>;

const PERIOD_LABELS: Record<string, string> = {
  P1M: 'month',
  P3M: '3 months',
  P6M: '6 months',
  P1Y: 'year',
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function SubscriptionScreen() {
  const navigation = useNavigation<NavigationProp>();
  const billing = useBilling();
  const [offers, setOffers] = useState<PlanOffer[]>([]);
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ title: string; message: string; goBack?: boolean } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [plans, current] = await Promise.all([getStorePlans(), getSubscriptionStatus()]);
      setStatus(current);
      setOffers(await billing.getPlanOffers(plans));
    } catch (e: any) {
      // Raw store errors ('Failed to query product') mean nothing to a listener.
      setError(e?.detail || 'Could not load plans from Google Play. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleSubscribe = async (offer: PlanOffer) => {
    if (payingPlanId) return;
    setPayingPlanId(offer.plan.id);
    try {
      const outcome = await billing.subscribe(offer);
      if (outcome.status === 'granted') {
        await load();
        setNotice({ title: 'Subscribed!', message: 'You can now listen to every subscriber audiobook.', goBack: true });
      } else if (outcome.status === 'pending') {
        setNotice({ title: 'Payment pending', message: "We'll unlock your subscription as soon as Google Play confirms the payment." });
      } else if (outcome.status === 'failed') {
        setNotice({ title: 'Subscription failed', message: outcome.message });
      }
    } finally {
      setPayingPlanId(null);
    }
  };

  const handleManage = () => {
    billing
      .manageSubscription(status?.play_product_id)
      .catch(() => setNotice({ title: 'Could not open Google Play', message: 'Open Play Store, then Profile, then Payments & subscriptions.' }));
  };

  const closeNotice = () => {
    const back = notice?.goBack;
    setNotice(null);
    if (back) navigation.goBack();
  };

  let body: React.ReactNode;
  if (loading) {
    body = (
      <View style={styles.content}>
        <Skeleton height={96} />
        <Skeleton height={96} />
      </View>
    );
  } else if (error) {
    body = <ErrorState message={error} onRetry={load} />;
  } else {
    body = (
      <View style={styles.content}>
        {status?.is_active ? (
          <Card style={styles.active}>
            <View style={styles.statusRow}>
              <Icon name="checkmark-circle" size="lg" color="accent" />
              <View style={styles.flex}>
                <Text variant="heading">{status.plan_name ? `${status.plan_name}: active` : 'Subscription active'}</Text>
                {status.expires_at ? (
                  <Text variant="caption" color="muted">
                    {status.auto_renewing ? `Renews on ${formatDate(status.expires_at)}` : `Ends on ${formatDate(status.expires_at)}. Auto-renew is off.`}
                  </Text>
                ) : null}
                {status.status === 'grace_period' ? (
                  <Text variant="caption" color="danger">
                    Your last payment failed. Update your payment method in Google Play to keep listening.
                  </Text>
                ) : null}
              </View>
            </View>
            <Button label="Manage in Google Play" variant="outline" onPress={handleManage} />
          </Card>
        ) : (
          <>
            <Text variant="body" color="soft">
              Listen to every subscriber audiobook. Renews automatically through Google Play. Cancel anytime in Play Store.
            </Text>
            {offers.length === 0 ? (
              <EmptyState icon="star-outline" title="No plans yet" message="No subscription plans are available right now." />
            ) : (
              offers.map((offer) => (
                <Card key={offer.plan.id} style={styles.plan}>
                  <View style={styles.flex}>
                    <Text variant="heading">{offer.plan.name}</Text>
                    <Text variant="body" color="soft">
                      {offer.displayPrice} / {PERIOD_LABELS[offer.plan.billing_period] ?? offer.plan.billing_period}
                    </Text>
                    {offer.plan.description ? (
                      <Text variant="caption" color="muted">
                        {offer.plan.description}
                      </Text>
                    ) : null}
                  </View>
                  <Button
                    label="Subscribe"
                    fullWidth={false}
                    loading={payingPlanId === offer.plan.id}
                    disabled={payingPlanId !== null}
                    onPress={() => handleSubscribe(offer)}
                  />
                </Card>
              ))
            )}
          </>
        )}
      </View>
    );
  }

  return (
    <Screen header={{ title: 'Subscription', onBack: () => navigation.goBack() }}>
      {body}
      <Dialog
        visible={notice !== null}
        title={notice?.title ?? ''}
        message={notice?.message}
        confirm={{ label: notice?.goBack ? 'Start listening' : 'OK', onPress: closeNotice }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: pagePadding, gap: space.md },
  flex: { flex: 1, gap: space.xs },
  active: { gap: space.md, borderWidth: 1, borderColor: color.accent },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  plan: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
