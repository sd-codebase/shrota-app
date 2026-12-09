import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { color, radius, size, space } from '../theme';
import { BottomSheet, Icon, ListGroup, ListRow, Text, Touchable } from '../ui';

export interface CountryCode {
  code: string;
  name: string;
  dial: string;
}

export const COUNTRY_CODES: CountryCode[] = [
  { code: 'IN', name: 'India', dial: '91' },
  { code: 'US', name: 'United States', dial: '1' },
  { code: 'GB', name: 'United Kingdom', dial: '44' },
  { code: 'AE', name: 'UAE', dial: '971' },
  { code: 'SA', name: 'Saudi Arabia', dial: '966' },
  { code: 'CA', name: 'Canada', dial: '1' },
  { code: 'AU', name: 'Australia', dial: '61' },
  { code: 'NP', name: 'Nepal', dial: '977' },
  { code: 'BD', name: 'Bangladesh', dial: '880' },
  { code: 'LK', name: 'Sri Lanka', dial: '94' },
  { code: 'PK', name: 'Pakistan', dial: '92' },
  { code: 'SG', name: 'Singapore', dial: '65' },
  { code: 'MY', name: 'Malaysia', dial: '60' },
  { code: 'DE', name: 'Germany', dial: '49' },
  { code: 'FR', name: 'France', dial: '33' },
  { code: 'KE', name: 'Kenya', dial: '254' },
  { code: 'ZA', name: 'South Africa', dial: '27' },
  { code: 'NG', name: 'Nigeria', dial: '234' },
];

export const DEFAULT_COUNTRY_CODE = '91';

interface CountryCodePickerProps {
  value: string;
  onChange: (code: string) => void;
}

/** "+91 v" field that opens the country list in a bottom sheet. Sized to sit beside a TextField. */
export function CountryCodePicker({ value, onChange }: CountryCodePickerProps) {
  const [visible, setVisible] = useState(false);

  const handleSelect = (item: CountryCode) => {
    onChange(item.dial);
    setVisible(false);
  };

  return (
    <>
      <Touchable
        onPress={() => setVisible(true)}
        accessibilityLabel={`Country code plus ${value}. Change`}
        style={styles.picker}
      >
        <Text variant="bodyLarge">+{value}</Text>
        <Icon name="chevron-down" size="sm" color="muted" />
      </Touchable>

      <BottomSheet visible={visible} onClose={() => setVisible(false)} title="Select Country">
        <ListGroup>
          {COUNTRY_CODES.map((item) => (
            <ListRow
              key={item.code}
              title={item.name}
              onPress={() => handleSelect(item)}
              right={
                <>
                  <Text variant="body" color="muted">
                    +{item.dial}
                  </Text>
                  {item.dial === value ? <Icon name="checkmark" size="sm" color="accent" /> : null}
                </>
              }
            />
          ))}
        </ListGroup>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  picker: {
    height: size.input,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
});
