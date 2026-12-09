import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { color, radius, space } from '../theme';
import { Button, ButtonRow } from './Button';
import { Text } from './Text';

export interface DialogAction {
  label: string;
  onPress: () => void;
}

export interface DialogProps {
  visible: boolean;
  title: string;
  message?: string;
  /** The right-hand, highlighted action. Set `destructive` for delete / sign out style actions. */
  confirm: DialogAction & { destructive?: boolean; loading?: boolean };
  /** Left-hand action. Omit to show a single button. */
  cancel?: DialogAction;
  children?: React.ReactNode;
}

/** Centered confirmation. For anything with more than two choices use BottomSheet. */
export function Dialog({ visible, title, message, confirm, cancel, children }: DialogProps) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={cancel?.onPress ?? confirm.onPress} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: color.scrim }]} onPress={cancel?.onPress} accessibilityElementsHidden />
        <View style={styles.box} accessibilityViewIsModal>
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          {message ? (
            <Text variant="body" color="soft" style={styles.message}>
              {message}
            </Text>
          ) : null}
          {children}
          <View style={styles.actions}>
            <ButtonRow>
              {cancel ? <Button label={cancel.label} variant="outline" size="md" onPress={cancel.onPress} /> : null}
              <Button
                label={confirm.label}
                variant={confirm.destructive ? 'danger' : 'primary'}
                loading={confirm.loading}
                onPress={confirm.onPress}
              />
            </ButtonRow>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', paddingHorizontal: space.xxxl - 4 },
  box: { backgroundColor: color.floating, borderRadius: radius.xl, padding: space.xl + 2, borderWidth: 1, borderColor: color.borderStrong },
  message: { paddingTop: space.sm, paddingBottom: space.xs },
  actions: { paddingTop: space.lg + 2 },
});
