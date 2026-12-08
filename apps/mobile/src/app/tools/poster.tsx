import { LinearGradient } from 'expo-linear-gradient';
import * as MediaLibrary from 'expo-media-library/legacy';
import * as Sharing from 'expo-sharing';
import { type ComponentRef, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { Luna } from '@/components/fc/Luna';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useBirthRecord } from '@/features/tools/birth';
import { FruitArt } from '@/features/tools/FruitArt';
import { WEEKS } from '@/features/tools/pregnancy';
import { fonts, palette } from '@/theme/tokens';

const POSTER_W = 330;
const PRINT_W = 2480; // A4 genişliği ≈300 dpi

/** FR3 "40 haftalık yolculuk posteri": doğum kaydından sonra açılır; baskıya uygun yüksek çözünürlüklü PNG. */
export default function Poster() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const birth = useBirthRecord();
  const shot = useRef<ComponentRef<typeof View>>(null);
  const weeks = Object.keys(WEEKS).map(Number).sort((a, b) => a - b);
  const b = birth.data;

  const capture = async () => (shot.current ? captureRef(shot.current as never, { format: 'png', quality: 1, width: PRINT_W }) : null);
  const share = async () => {
    const uri = await capture();
    if (uri) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('tools.journeyPoster.title') });
  };
  const save = async () => {
    // Android: galeri izni istemeden paylaşım sayfası açılır (Play fotoğraf/video izin politikası); kullanıcı oradan kaydeder.
    if (Platform.OS === 'android') {
      const u = await capture();
      if (u) await Sharing.shareAsync(u, { mimeType: 'image/png', dialogTitle: t('tools.journeyPoster.title') });
      return;
    }
    const perm = await MediaLibrary.requestPermissionsAsync(true, ['photo']);
    if (!perm.granted) return Alert.alert(t('tools.week.saveDenied'));
    const uri = await capture();
    if (!uri) return;
    await MediaLibrary.saveToLibraryAsync(uri);
    Alert.alert(t('tools.week.saved'));
  };

  if (!b) {
    return (
      <SafeAreaView style={styles.screen}>
        <ScreenHeader title={t('tools.journeyPoster.title')} />
        <View style={styles.locked}>
          <Text style={{ fontSize: 40 }}>🖼️</Text>
          <Text style={styles.lockedText}>{t('tools.journeyPoster.locked')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const date = new Date(b.date + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.journeyPoster.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <View ref={shot} collapsable={false} style={{ alignSelf: 'center' }}>
          <LinearGradient colors={['#FFF7F2', '#F3ECFD']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.poster}>
            <Text style={styles.kicker}>{t('tools.journeyPoster.kicker')}</Text>
            <Text style={styles.name}>{b.baby ? t('tools.journeyPoster.named', { name: b.baby }) : t('tools.journeyPoster.unnamed')}</Text>
            <Text style={styles.date}>{t('tools.journeyPoster.born', { date })}</Text>
            <View style={styles.grid}>
              {weeks.map((w) => (
                <View key={w} style={styles.cell}>
                  <FruitArt fruit={WEEKS[w].fruit} emoji={WEEKS[w].emoji} size={30} />
                  <Text style={styles.week}>{w}</Text>
                </View>
              ))}
              <View style={styles.cell}>
                <Text style={{ fontSize: 22 }}>👶</Text>
                <Text style={[styles.week, { color: '#E1566E' }]}>♥</Text>
              </View>
            </View>
            <View style={styles.brand}>
              <Luna size={22} bg="transparent" />
              <Text style={styles.brandText}>FemmeCare & Pair</Text>
            </View>
          </LinearGradient>
        </View>
        <View style={styles.row}>
          <Pressable accessibilityRole="button" onPress={share} style={styles.ghost}>
            <Text style={styles.ghostText}>↗ {t('tools.week.share')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={save} style={styles.cta}>
            <Text style={styles.ctaText}>⬇️ {t('tools.week.save')}</Text>
          </Pressable>
        </View>
        <Text style={styles.note}>{t('tools.journeyPoster.note')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 14, paddingBottom: 40 },
  locked: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 30 },
  lockedText: { fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 20, color: palette.ink700, textAlign: 'center' },
  poster: { width: POSTER_W, borderRadius: 18, padding: 18, alignItems: 'center', gap: 4 },
  kicker: { fontFamily: fonts.extrabold, fontSize: 12.5, letterSpacing: 1, color: '#7C3AED' },
  name: { fontFamily: fonts.extrabold, fontSize: 19, color: palette.ink800, textAlign: 'center' },
  date: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 8 },
  cell: { width: (POSTER_W - 36) / 6, alignItems: 'center', gap: 1 },
  week: { fontFamily: fonts.bold, fontSize: 8, color: '#62687C' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  brandText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.ink700 },
  row: { flexDirection: 'row', gap: 10 },
  ghost: { flex: 1, height: 44, borderRadius: 18, borderWidth: 1.5, borderColor: '#DDE0E8', backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  ghostText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  cta: { flex: 1, height: 44, borderRadius: 18, backgroundColor: '#E1566E', alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.white },
  note: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', textAlign: 'center' },
});
