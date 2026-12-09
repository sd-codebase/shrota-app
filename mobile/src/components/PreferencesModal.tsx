import React, { useState, useEffect } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Genre, Language } from '../types';
import { fetchGenres, fetchLanguages } from '../services/api';
import { saveUserPreferences } from '../services/preferencesService';
import { PREFERENCES_CONFIG } from '../constants/preferences';
import { color, pagePadding, radius, space } from '../theme';
import { Button, ButtonRow, Chip, Screen, Skeleton, Text } from '../ui';

interface PreferencesModalProps {
  visible: boolean;
  onComplete: () => void;
  onClose?: () => void;
  initialGenreIds?: string[];
  initialLanguageIds?: string[];
  isEditing?: boolean;
  initialStep?: 'genres' | 'languages';
}

export function PreferencesModal({
  visible,
  onComplete,
  onClose,
  initialGenreIds = [],
  initialLanguageIds = [],
  isEditing = false,
  initialStep = 'genres',
}: PreferencesModalProps) {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>(initialGenreIds);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<'genres' | 'languages'>('genres');

  useEffect(() => {
    if (visible) {
      setSelectedGenres(initialGenreIds);
      setSelectedLanguages([]); // clear old selection before loadData sets Marathi
      setStep(initialStep);
      loadData();
    }
  }, [visible, initialGenreIds, initialStep]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [genresData, languagesData] = await Promise.all([
        fetchGenres(),
        fetchLanguages(),
      ]);
      setGenres(genresData);
      const marathiOnly = languagesData.filter(l => l.code === 'mr');
      setLanguages(marathiOnly);
      if (marathiOnly.length > 0) setSelectedLanguages([marathiOnly[0].id]);
    } catch (e) {
      console.error('PreferencesModal loadData error:', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleGenre = (genreId: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId) ? prev.filter((id) => id !== genreId) : [...prev, genreId]
    );
  };

  const toggleLanguage = (languageId: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(languageId) ? prev.filter((id) => id !== languageId) : [...prev, languageId]
    );
  };

  const handleNext = () => {
    if (step === 'genres' && selectedGenres.length >= PREFERENCES_CONFIG.MIN_GENRES) {
      if (isEditing) {
        handleSave();
      } else {
        setStep('languages');
      }
    }
  };

  const handleBack = () => {
    if (step === 'languages') setStep('genres');
  };

  const handleSave = async () => {
    if (selectedGenres.length === 0 || selectedLanguages.length === 0) return;
    try {
      setSaving(true);
      await saveUserPreferences(selectedGenres, selectedLanguages);
      onComplete();
    } catch {
      // Ignore save errors
    } finally {
      setSaving(false);
    }
  };

  const canProceed = step === 'genres'
    ? selectedGenres.length >= PREFERENCES_CONFIG.MIN_GENRES
    : selectedLanguages.length >= PREFERENCES_CONFIG.MIN_LANGUAGES;

  const title =
    step === 'genres'
      ? isEditing ? 'Edit Your Genres' : 'Select Your Favorite Genres'
      : isEditing ? 'Edit Your Language' : 'Select Your Language';
  const selectedCount = step === 'genres' ? selectedGenres.length : selectedLanguages.length;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={isEditing ? onClose : undefined}>
      <Screen
        scroll={false}
        header={{ title, onBack: isEditing && onClose ? onClose : undefined, backLabel: 'Close' }}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text variant="body" color="muted">
            {step === 'genres'
              ? `Select at least ${PREFERENCES_CONFIG.MIN_GENRES} genres you enjoy`
              : 'Select your preferred language'}
          </Text>
          <Text variant="bodyStrong" color="accent" style={styles.counter}>
            {selectedCount} selected
          </Text>

          {loading ? (
            <View style={styles.chips}>
              {[96, 120, 80, 140, 100, 90, 130, 110].map((w, i) => (
                <Skeleton key={i} width={w} height={38} radiusSize={radius.pill} />
              ))}
            </View>
          ) : (
            <View style={styles.chips}>
              {step === 'genres'
                ? genres.map((genre) => {
                    const selected = selectedGenres.includes(genre.id);
                    return (
                      <Chip
                        key={genre.id}
                        size="lg"
                        fullWidth
                        label={genre.short_name || genre.name}
                        icon={selected ? 'checkmark' : undefined}
                        selected={selected}
                        onPress={() => toggleGenre(genre.id)}
                      />
                    );
                  })
                : languages.map((language) => {
                    const selected = selectedLanguages.includes(language.id);
                    return (
                      <Chip
                        key={language.id}
                        size="lg"
                        fullWidth
                        label={language.name}
                        icon={selected ? 'checkmark' : undefined}
                        selected={selected}
                        onPress={() => toggleLanguage(language.id)}
                      />
                    );
                  })}
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <ButtonRow>
            {step === 'languages' && !isEditing ? <Button label="Back" variant="outline" icon="arrow-back" onPress={handleBack} /> : null}
            <Button
              label={
                isEditing ? 'Save Changes' : step === 'genres' ? 'Next' : 'Get Started'
              }
              onPress={step === 'genres' ? handleNext : handleSave}
              loading={saving}
              disabled={!canProceed || loading}
            />
          </ButtonRow>
          {/* Progress dots: onboarding only */}
          {!isEditing ? (
            <View style={styles.dots} accessibilityLabel={`Step ${step === 'genres' ? 1 : 2} of 2`}>
              <View style={[styles.dot, step === 'genres' && styles.dotOn]} />
              <View style={[styles.dot, step === 'languages' && styles.dotOn]} />
            </View>
          ) : null}
        </View>
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: pagePadding, paddingBottom: space.xxl },
  counter: { marginTop: space.xs, marginBottom: space.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  footer: { paddingHorizontal: pagePadding, paddingTop: space.md, paddingBottom: space.lg, borderTopWidth: 1, borderTopColor: color.border, gap: space.md },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: color.border },
  dotOn: { backgroundColor: color.accent },
});
