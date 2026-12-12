import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { features } from "@/config/features";
import { MyLuna } from "@/features/rewards/MyLuna";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  fmtCm,
  fmtWeight,
  pregnancyInfo,
  WEEKS,
} from "@/features/tools/pregnancy";
import { clampWeek } from "@/features/tools/weeks";
import { brandGradient, fonts, palette } from "@/theme/tokens";
import { FruitArt } from "@/features/tools/FruitArt";
import { toISODate } from '@/features/onboarding/model';

const openWeek = (w: number, share?: boolean) =>
  router.push({
    pathname: "/tools/week/[n]",
    params: share ? { n: String(w), share: "1" } : { n: String(w) },
  });

/**
 * Bebeğim (Figma FR1 "Bebeğin bu hafta" hero + doğuma kalan; 05 partner & çift alanı).
 * ⚕️ Ölçüler ortalama değerlerdir; jinekolog onayı gerekir.
 */
export function PregnancyHome({ lmp, lunaSays, section = 'all' }: { lmp: string | null; lunaSays?: string | null; /** Ana sayfa hiyerarşisi: hero → bugünkü kayıt → araçlar/partner. */ section?: 'all' | 'hero' | 'tools' }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "tr" ? "tr-TR" : "en-GB";
  const [now] = useState(() => Date.now());
  const [kickInfo, setKickInfo] = useState(false);
  if (!lmp) {
    if (section === 'tools') return null;
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/tools/start-pregnancy")}
        style={[styles.wrap, styles.card]}
      >
        <Text style={styles.cardTitle}>🤰 {t("pregHome.setDate")}</Text>
        <Text style={styles.muted}>{t("pregHome.setDateSub")}</Text>
      </Pressable>
    );
  }
  const info = pregnancyInfo(lmp, new Date(now));
  const week = clampWeek(info.week);
  // ⚕️ Gebelik haftası son adet tarihinden sayılır: 1–2. hafta döllenme öncesi, 3. hafta döllenme, 4. hafta yerleşme.
  // İlk boy kartı (haşhaş tohumu) 4. haftadır; 1–3. haftada 4. haftanın meyvesini "bu hafta" diye göstermeyiz.
  const early = info.week < 4;
  const fruit = t(`tools.fruit.${info.card.fruit}`);
  const chip = (w: number) => {
    const c = WEEKS[clampWeek(w)];
    return c
      ? { w: clampWeek(w), emoji: c.emoji, name: t(`tools.fruit.${c.fruit}`) }
      : null;
  };
  const prev = week > 4 ? chip(week - 1) : null;
  const next = week < 40 ? chip(week + 1) : null;
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1);

  const showHero = section !== 'tools';
  const showTools = section !== 'hero';
  return (
    <View style={styles.wrap}>
      {showHero && (<>
      <LinearGradient
        colors={brandGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Text style={styles.kicker}>
          {t("pregHome.kicker", { tri: info.trimester, w: info.week })}
        </Text>
        {early ? (
          <View style={styles.heroTop}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.heroLabel}>{t("pregHome.earlyLabel")}</Text>
              <Text style={styles.heroTitle}>
                {t(`pregHome.early${Math.max(1, info.week)}`)}
              </Text>
              <Text style={styles.earlySub}>
                {t("pregHome.earlySub", { n: Math.max(1, 28 - info.days) })}
              </Text>
            </View>
            <View style={styles.fruit}>
              <Text style={styles.fruitEmoji}>🌱</Text>
            </View>
          </View>
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              onPress={() => openWeek(week)}
              style={styles.heroTop}
            >
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.heroLabel}>{t("pregHome.thisWeek")}</Text>
                <Text style={styles.heroTitle}>
                  {cap(t("pregHome.size", { fruit }))}
                </Text>
                <View style={styles.metrics}>
                  <Text style={styles.metric}>
                    📏 ~{fmtCm(info.card.cm)} cm
                  </Text>
                  <Text style={styles.metric}>
                    ⚖️ {info.card.g > 0 ? "~" : ""}
                    {fmtWeight(info.card.g)}
                  </Text>
                </View>
              </View>
              <View style={styles.fruit}>
                <FruitArt
                  fruit={info.card.fruit}
                  emoji={info.card.emoji}
                  size={84}
                  label={fruit}
                />
              </View>
            </Pressable>
            <View style={styles.weeks}>
              {prev ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("tools.week.title", { w: prev.w })}
                  onPress={() => openWeek(prev.w)}
                  style={styles.week}
                >
                  <Text style={styles.weekText}>
                    ‹ {t("pregHome.weekChip", { w: prev.w })}
                  </Text>
                </Pressable>
              ) : (
                <View style={styles.weekGhost} />
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("tools.week.title", { w: week })}
                onPress={() => openWeek(week)}
                style={[styles.week, styles.weekOn]}
              >
                <Text
                  style={[styles.weekText, styles.weekTextOn]}
                  numberOfLines={1}
                >
                  {info.card.emoji} {t("pregHome.weekChip", { w: week })}
                </Text>
              </Pressable>
              {next ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("tools.week.title", { w: next.w })}
                  onPress={() => openWeek(next.w)}
                  style={styles.week}
                >
                  <Text style={styles.weekText}>
                    {t("pregHome.weekChip", { w: next.w })} ›
                  </Text>
                </Pressable>
              ) : (
                <View style={styles.weekGhost} />
              )}
            </View>
          </>
        )}
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => openWeek(week)}
            style={styles.explore}
          >
            <Text style={styles.exploreText}>
              {early ? t("pregHome.peekWeek4") : t("tools.week.explore")}
            </Text>
          </Pressable>
          {!early && (
            <Pressable
              accessibilityRole="button"
              onPress={() => openWeek(week, true)}
              style={styles.share}
            >
              <Text style={styles.shareText}>↗ {t("tools.week.share")}</Text>
            </Pressable>
          )}
        </View>
        {/* Luna her modda: gebelik halinde, kartın altında tek satırla. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <MyLuna size={44} look="pregnancy" />
          {lunaSays ? (
            <Pressable accessibilityRole="button" onPress={() => router.push("/luna")} hitSlop={6} style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: palette.white }} numberOfLines={2}>
                {lunaSays} <Text style={{ fontFamily: fonts.extrabold, textDecorationLine: 'underline' }}>{t('today.lunaAsk')} ›</Text>
              </Text>
            </Pressable>
          ) : null}
        </View>
      </LinearGradient>

      <View style={styles.countdown}>
        <View>
          <Text style={styles.cdLabel}>{t("pregHome.left")}</Text>
          <Text style={styles.cdValue}>
            {t("pregHome.days", { n: info.daysLeft })}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.cdLabel}>{t("pregHome.due")}</Text>
          <Text style={styles.cdValue}>
            {info.due.toLocaleDateString(locale, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </Text>
        </View>
      </View>

      </>)}
      {showTools && (<>
      {/* Madde 7: gebelik araçları satırı */}
      <View style={styles.tools}>
        <ToolTile
          emoji="👶"
          label={t("pregTools.kicks")}
          sub={info.week >= 28 ? t("pregTools.kicksOn") : t("pregTools.kicksLocked", { w: 28 })}
          locked={info.week < 28}
          onPress={() => (info.week >= 28 ? router.push("/tools/kicks") : setKickInfo(true))}
        />
        <ToolTile
          emoji="⏱️"
          label={t("pregTools.contractions")}
          sub={info.week >= 28 ? t("pregTools.contractionsSub") : t("labor.contractionsLater")}
          locked={info.week < 28}
          onPress={() => router.push("/tools/contractions")}
        />
        <ToolTile emoji="📅" label={t("pregTools.appointments")} sub={t(`pregTools.test.${nextTest(info.week)}`)} onPress={() => router.push("/tools/appointments")} />
        <ToolTile emoji="⚖️" label={t("pregTools.weightBp")} sub={t("pregTools.weightBpSub")} onPress={() => router.push({ pathname: "/log/[date]", params: { date: toISODate(new Date(now)) } })} />
      </View>
      {kickInfo && (
        <Pressable accessibilityRole="button" onPress={() => setKickInfo(false)} style={styles.kickInfo}>
          <Text style={styles.kickInfoText}>ℹ️ {t("pregTools.kicksInfo")}</Text>
        </Pressable>
      )}

      {/* Madde 7: partner kartı açık temada; +18 oyunlar ana ekrandan kaldırıldı (Partner sayfasında, yaş onaylı). */}
      {features.partner && <View style={styles.partner}>
        <View style={styles.partnerHead}>
          <Text style={styles.partnerPill}>{t("pregHome.partnerKicker")}</Text>
        </View>
        <Text style={styles.partnerTip}>“{t("pregHome.partnerTip")}”</Text>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => router.push("/partner")} style={styles.codeBtn}>
            <Feather name="share-2" size={13} color={palette.violet600} />
            <Text style={styles.codeText}>{t("pregHome.shareCode")}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push("/partner")} style={styles.codeBtn}>
            <Feather name="eye" size={13} color={palette.violet600} />
            <Text style={styles.codeText}>{t("pregHome.partnerSees")}</Text>
          </Pressable>
        </View>
      </View>}
      </>)}
    </View>
  );
}

/** ⚕️ Haftaya göre sıradaki rutin test (genel takvim; hekimin planı esastır). */
export function nextTest(week: number): "double" | "triple" | "anatomy" | "ogtt" | "gbs" | "visits" {
  if (week < 11) return "double";
  if (week <= 14) return "double";
  if (week <= 18) return "triple";
  if (week <= 22) return "anatomy";
  if (week <= 28) return "ogtt";
  if (week <= 37) return "gbs";
  return "visits";
}

function ToolTile({ emoji, label, sub, onPress, locked }: { emoji: string; label: string; sub: string; onPress: () => void; locked?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${sub}`} onPress={onPress} style={[styles.tool, locked && styles.toolLocked]}>
      <Text style={styles.toolEmoji}>{locked ? "🔒" : emoji}</Text>
      <Text style={styles.toolLabel} numberOfLines={2}>{label}</Text>
      <Text style={styles.toolSub} numberOfLines={2}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tool: { width: "48.5%", backgroundColor: palette.white, borderRadius: 18, padding: 12, gap: 3 },
  toolLocked: { backgroundColor: "#F4F2F8" },
  toolEmoji: { fontSize: 22 },
  toolLabel: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800 },
  toolSub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink700, lineHeight: 17 },
  kickInfo: { backgroundColor: palette.violet50, borderRadius: 14, padding: 12 },
  kickInfoText: { fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 19, color: palette.ink800 },
  wrap: { marginHorizontal: 15, gap: 12 },
  card: {
    backgroundColor: palette.white,
    borderRadius: 18,
    padding: 14,
    gap: 6,
  },
  cardTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: palette.ink800,
  },
  muted: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: palette.ink500,
    lineHeight: 19,
  },
  hero: { borderRadius: 24, padding: 18, gap: 12 },
  kicker: {
    alignSelf: "flex-start",
    fontFamily: fonts.bold,
    fontSize: 12.5,
    color: palette.white,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    overflow: "hidden",
  },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  heroLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: "rgba(255,255,255,0.85)",
  },
  heroTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 22,
    lineHeight: 27,
    color: palette.white,
  },
  metrics: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  metric: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    color: palette.white,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    overflow: "hidden",
  },
  fruit: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  fruitEmoji: { fontSize: 59, lineHeight: 70 },
  weeks: { flexDirection: "row", gap: 6 },
  week: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  weekGhost: { flex: 1 },
  weekOn: { backgroundColor: palette.white },
  weekText: {
    fontFamily: fonts.extrabold,
    fontSize: 13.5,
    color: palette.white,
  },
  earlySub: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(255,255,255,0.92)",
  },
  weekTextOn: { color: "#6D28D9" },
  actions: { flexDirection: "row", gap: 8 },
  explore: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: palette.white,
    alignItems: "center",
    justifyContent: "center",
  },
  exploreText: { fontFamily: fonts.extrabold, fontSize: 13, color: "#6D28D9" },
  share: {
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  shareText: {
    fontFamily: fonts.extrabold,
    fontSize: 13,
    color: palette.white,
  },
  countdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: palette.white,
    borderRadius: 18,
    padding: 14,
  },
  cdLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: palette.ink500,
  },
  cdValue: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: palette.ink800,
    marginTop: 2,
  },
  partner: {
    backgroundColor: palette.white,
    borderRadius: 22,
    padding: 15,
    gap: 10,
  },
  partnerHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  partnerPill: {
    fontFamily: fonts.extrabold,
    fontSize: 12,
    letterSpacing: 0.4,
    color: palette.violet600,
    backgroundColor: palette.violet50,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    overflow: "hidden",
  },
  partnerLink: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: palette.white,
    textDecorationLine: "underline",
    paddingVertical: 12,
  },
  partnerTip: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: palette.ink800,
  },
  codeBtn: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    gap: 6,
    borderRadius: 12,
    backgroundColor: palette.violet50,
    alignItems: "center",
    justifyContent: "center",
  },
  codeText: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600 },
  gamesBtn: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    gap: 6,
    borderRadius: 12,
    backgroundColor: "#E11D48",
    alignItems: "center",
    justifyContent: "center",
  },
  gamesText: {
    fontFamily: fonts.extrabold,
    fontSize: 12.5,
    color: palette.white,
  },
});
