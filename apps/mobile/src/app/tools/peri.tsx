import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { useIsPro } from "@/features/platform/api";
import { openPaywall } from "@/features/pro/paywall";
import { useToolList } from "@/features/tools/api";
import { hotFlashStats, PERI_ICON, periReportSummary, splitTags, TRIGGER_EMOJI } from "@/features/tools/peri";
import { fonts, palette } from "@/theme/tokens";

const RANGES = [14, 30, 90] as const;

/** PM5 Sıcak basması analizi: dönem seçimi, özet, günlük sayı, gün içi dağılım, tetikleyiciler, öneriler. ⚕️ */
export default function PeriAnalysis() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "tr" ? "tr-TR" : "en-GB";
  const events = useToolList("peri_events", { limit: 1000 });
  const pro = useIsPro();
  const [days, setDays] = useState<(typeof RANGES)[number]>(14);
  const [now] = useState(() => new Date());
  const s = hotFlashStats(events.data ?? [], days, now);
  const sum = periReportSummary(events.data ?? [], now);
  const max = Math.max(1, ...s.daily.map((d) => d.count));
  const chart =
    days === 14
      ? s.daily
      : s.daily.filter(
          (_, i) => (s.daily.length - 1 - i) % Math.ceil(days / 14) === 0,
        );
  const tips = [
    s.triggers.some((x) => x.tag === "coffee" || x.tag === "hotDrink")
      ? "coffee"
      : null,
    s.peak && s.total >= 5 && s.peak.pct >= 35 ? "peak" : null,
    "stress",
  ].filter(Boolean) as string[];

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t("tools.peri.analysisTitle")} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.ranges} accessibilityRole="tablist">
          {RANGES.map((r) => (
            <Pressable
              key={r}
              accessibilityRole="tab"
              accessibilityState={{ selected: days === r }} aria-selected={days === r}
              onPress={() => setDays(r)}
              style={[styles.range, days === r && styles.rangeOn]}
            >
              <Text
                style={[styles.rangeText, days === r && styles.rangeTextOn]}
              >
                {t("tools.peri.days", { n: r })}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.stats}>
          <Stat value={String(s.total)} label={`${t("tools.peri.total")}\n${PERI_ICON.hot_flash} ${s.hotTotal} · ${PERI_ICON.night_sweat} ${s.sweatTotal}`} />
          <Stat
            value={String(s.avg).replace(
              ".",
              i18n.language === "tr" ? "," : ".",
            )}
            label={t("tools.peri.dailyAvg")}
          />
          <Stat
            value={
              s.change == null
                ? "—"
                : `${s.change <= 0 ? "↓" : "↑"} %${Math.abs(s.change)}`
            }
            label={t("tools.peri.vsPrev", { n: days })}
            tone={s.change == null ? undefined : s.change <= 0 ? "good" : "bad"}
          />
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>{t("tools.peri.dailyCount")}</Text>
            <Text style={styles.muted}>
              {t("tools.peri.lastDays", { n: days })}
            </Text>
          </View>
          <View
            style={styles.chart}
            accessibilityLabel={chart
              .map((d) => `${d.date}: ${d.count}`)
              .join(", ")}
          >
            {chart.map((d, i) => (
              <View key={d.date} style={styles.barCol}>
                <View
                  style={[
                    styles.bar,
                    { height: 4 + (d.count / max) * 92 },
                    i >= chart.length - 3 && styles.barRecent,
                  ]}
                />
              </View>
            ))}
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.axis}>
              {new Date(chart[0].date + "T12:00:00").toLocaleDateString(
                locale,
                { day: "numeric", month: "short" },
              )}
            </Text>
            <Text style={styles.axis}>{t("tools.peri.todayShort")}</Text>
          </View>
        </View>

        {/* Öneriler herkese açık; saat dağılımı ve tetikleyici analizi PRO. */}
        {s.total > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("tools.peri.tipsTitle")}</Text>
            {tips.map((k) => (
              <Text key={k} style={styles.tip}>
                {t(`tools.peri.tip.${k}`, {
                  part: s.peak
                    ? t(`tools.peri.part.${s.peak.id}`).toLocaleLowerCase(
                        locale,
                      )
                    : "",
                })}
              </Text>
            ))}
          </View>
        )}

        {pro ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t("tools.peri.whenTitle")}</Text>
              {s.parts.map((p) => (
                <Bar
                  key={p.id}
                  label={`${p.emoji} ${t(`tools.peri.part.${p.id}`)}`}
                  pct={p.pct}
                />
              ))}
            </View>
            {s.triggers.length > 0 && (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>
                    {t("tools.peri.triggersTitle")}
                  </Text>
                  <Text style={styles.muted}>
                    {t("tools.peri.triggersHint")}
                  </Text>
                </View>
                {s.triggers.map((g) => (
                  <Bar
                    key={g.tag}
                    label={`${TRIGGER_EMOJI[g.tag] ?? ""} ${t(`tools.peri.triggers.${g.tag}`)}`}
                    pct={g.pct}
                  />
                ))}
              </View>
            )}
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => openPaywall("peri")}
            style={styles.lock}
          >
            <Text style={styles.lockText}>
              🔒 {t("tools.peri.analysisLocked")}
            </Text>
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/report")}
          style={styles.report}
        >
          <Text style={styles.reportText}>{t("tools.peri.toReport")}</Text>
        </Pressable>

        {sum.sleepAvg != null && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>😴 {t("tools.peri.sleepLink")}</Text>
            <Text style={styles.histText}>
              {t("report.peri.sleep", { avg: sum.sleepAvg, withSweat: sum.sleepWithSweat ?? "—", without: sum.sleepWithout ?? "—" })}
            </Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("tools.history")}</Text>
          {(events.data ?? [])
            .filter((e) => e.kind !== "sleep_check")
            .slice(0, 15)
            .map((e) => (
              <View key={e.id} style={styles.histRow}>
                <Text style={styles.histText}>
                  {PERI_ICON[e.kind] ?? "•"} {t(`periHome.kind.${e.kind}`)} ·{" "}
                  {new Date(e.at).toLocaleString(locale, {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </Text>
                <Text style={styles.histVal}>
                  {t(`log.severity.l${e.intensity}`)}
                  {splitTags(e.trigger_tag)
                    .map((g) => ` · ${t(`tools.peri.triggers.${g}`)}`)
                    .join("")}
                </Text>
              </View>
            ))}
          {!events.data?.length && (
            <Text style={styles.muted}>{t("tools.peri.analysisEmpty")}</Text>
          )}
        </View>
        <Text style={styles.note}>⚕️ {t("tools.peri.note")}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({
  value,
  label,
  tone,
}: {
  value: string;
  label: string;
  tone?: "good" | "bad";
}) {
  return (
    <View style={styles.stat}>
      <Text
        style={[
          styles.statValue,
          tone === "good" && { color: "#0E8F63" },
          tone === "bad" && { color: "#C2410C" },
        ]}
      >
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Bar({ label, pct }: { label: string; pct: number }) {
  return (
    <View style={styles.barRow}>
      <Text style={styles.barLabel} numberOfLines={1}>
        {label}
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.max(3, pct)}%` }]} />
      </View>
      <Text style={styles.pct}>%{pct}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  ranges: { flexDirection: "row", gap: 8 },
  range: {
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 18,
    backgroundColor: "#EEF0F4",
    justifyContent: "center",
  },
  rangeOn: { backgroundColor: "#E1566E" },
  rangeText: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink700 },
  rangeTextOn: { color: palette.white },
  stats: { flexDirection: "row", gap: 8 },
  stat: {
    flex: 1,
    backgroundColor: palette.white,
    borderRadius: 18,
    padding: 12,
    gap: 3,
  },
  statValue: {
    fontFamily: fonts.extrabold,
    fontSize: 16,
    color: palette.ink800,
  },
  statLabel: { fontFamily: fonts.medium, fontSize: 12.5, color: "#62687C" },
  card: {
    backgroundColor: palette.white,
    borderRadius: 22,
    padding: 16,
    gap: 10,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 14,
    color: palette.ink800,
  },
  muted: { fontFamily: fonts.medium, fontSize: 12.5, color: "#62687C" },
  chart: { flexDirection: "row", alignItems: "flex-end", height: 100, gap: 6 },
  barCol: { flex: 1, justifyContent: "flex-end" },
  bar: { borderRadius: 5, backgroundColor: "#F2B97E" },
  barRecent: { backgroundColor: "#D9730D" },
  axis: { fontFamily: fonts.medium, fontSize: 12.5, color: "#62687C" },
  barRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  barLabel: {
    width: 110,
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: palette.ink800,
  },
  track: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EEF0F4",
    overflow: "hidden",
  },
  fill: { height: 8, borderRadius: 4, backgroundColor: "#F2A24E" },
  pct: {
    width: 36,
    textAlign: "right",
    fontFamily: fonts.bold,
    fontSize: 12.5,
    color: palette.ink800,
  },
  tip: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 17,
    color: palette.ink700,
  },
  lock: {
    backgroundColor: "#F3EEFD",
    borderRadius: 18,
    padding: 15,
    alignItems: "center",
  },
  lockText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: "#6D28D9" },
  report: {
    height: 44,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#DDE0E8",
    backgroundColor: palette.white,
    alignItems: "center",
    justifyContent: "center",
  },
  reportText: {
    fontFamily: fonts.extrabold,
    fontSize: 13.5,
    color: palette.ink800,
  },
  histRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  histText: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink700 },
  histVal: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: palette.ink800,
    flexShrink: 1,
    textAlign: "right",
  },
  note: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 15,
    color: "#62687C",
  },
});
