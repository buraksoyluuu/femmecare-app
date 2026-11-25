/**
 * Günlük kayıt 2.0 kataloğu (Figma bölüm 17: K1 Siklus tam liste, K4 Gebelik, K5 Perimenopoz).
 * Öğe kimlikleri veritabanında daily_logs.entries anahtarıdır; değişmez.
 * ⚕️ "warning" işaretli öğeler K3 uyarı ekranını açar; metinleri jinekolog onayına tabidir.
 */
import type { FlowLevel } from '@/types/database';

import type { Mode } from '../onboarding/model';

export type LogItem = { id: string; emoji: string; warning?: boolean };
export type Category = {
  id: string;
  emoji: string;
  items: LogItem[];
  single?: boolean; // tek seçim (regl akışı)
  hidden?: boolean; // gizli kategori, "Göster" ile açılır (cinsel sağlık)
  modes?: Mode[]; // yoksa tüm modlar
};

export const FLOW_ITEMS: { id: FlowLevel; emoji: string; warning?: boolean }[] = [
  { id: 'none', emoji: '🚫' },
  { id: 'spotting', emoji: '🔸' },
  { id: 'light', emoji: '💧' },
  { id: 'medium', emoji: '🩸' },
  { id: 'heavy', emoji: '🌊' },
  { id: 'very_heavy', emoji: '⚠️', warning: true },
];

const cycleModes: Mode[] = ['cycle', 'ttc'];

export const CATEGORIES: Category[] = [
  { id: 'flowExtra', emoji: '🩸', modes: cycleModes, items: [{ id: 'clots', emoji: '🔴' }] },
  {
    id: 'mood',
    emoji: '😊',
    items: ['calm', 'happy', 'energetic', 'sensitive', 'moodSwings', 'irritable', 'anxious', 'sad', 'stressed', 'unmotivated'].map((id, i) => ({
      id: `mood.${id}`,
      emoji: ['😌', '😊', '⚡', '🥺', '🎢', '😠', '😟', '😢', '😩', '😶'][i],
    })),
  },
  {
    id: 'pain',
    emoji: '🤕',
    items: [
      { id: 'cramp', emoji: '😣' },
      { id: 'backPain', emoji: '🦴' },
      { id: 'headache', emoji: '🤕' },
      { id: 'migraine', emoji: '🌀' },
      { id: 'breastTenderness', emoji: '💗' },
      { id: 'jointPain', emoji: '💪' },
      { id: 'painDuringSex', emoji: '💔' },
      { id: 'ovulationPain', emoji: '🎯' },
    ],
  },
  {
    id: 'digestion',
    emoji: '🍽️',
    items: [
      { id: 'bloating', emoji: '🎈' },
      { id: 'gas', emoji: '💨' },
      { id: 'constipation', emoji: '🧱' },
      { id: 'diarrhea', emoji: '🚽' },
      { id: 'nausea', emoji: '🤢' },
      { id: 'appetiteUp', emoji: '🍔' },
      { id: 'cravings', emoji: '🍫' },
      { id: 'appetiteDown', emoji: '🥄' },
      { id: 'heartburn', emoji: '🔥' },
    ],
  },
  {
    id: 'skin',
    emoji: '✨',
    items: [
      { id: 'acne', emoji: '🔴' },
      { id: 'oilySkin', emoji: '💦' },
      { id: 'drySkin', emoji: '🌵' },
      { id: 'hairLoss', emoji: '💇' },
    ],
  },
  {
    id: 'energy',
    emoji: '😴',
    items: [
      { id: 'fatigue', emoji: '🥱' },
      { id: 'sleep', emoji: '🌙' },
      { id: 'sleptWell', emoji: '😴' },
      { id: 'daytimeSleepy', emoji: '💤' },
      { id: 'brainFog', emoji: '🌫️' },
    ],
  },
  {
    id: 'discharge',
    emoji: '💧',
    modes: [...cycleModes, 'pregnancy'],
    items: [
      { id: 'discharge.none', emoji: '🚫' },
      { id: 'discharge.creamy', emoji: '🥛' },
      { id: 'discharge.eggWhite', emoji: '🥚' },
      { id: 'discharge.watery', emoji: '💧' },
      { id: 'discharge.sticky', emoji: '🍯' },
      { id: 'discharge.unusual', emoji: '⚠️', warning: true },
    ],
  },
  {
    id: 'sexual',
    emoji: '🔒',
    hidden: true,
    items: [
      { id: 'sex.protected', emoji: '🛡️' },
      { id: 'sex.unprotected', emoji: '❤️' },
      { id: 'sex.highLibido', emoji: '🔥' },
      { id: 'sex.lowLibido', emoji: '🧊' },
    ],
  },
  {
    id: 'tests',
    emoji: '💊',
    items: [
      { id: 'test.ovulation', emoji: '🧪', },
      { id: 'test.pregnancy', emoji: '🤰' },
      { id: 'med.painkiller', emoji: '💊' },
      { id: 'med.pill', emoji: '📅' },
    ],
  },
  {
    id: 'pregnancy',
    emoji: '🤰',
    modes: ['pregnancy'],
    items: [
      { id: 'preg.kicks', emoji: '👣' },
      { id: 'preg.swelling', emoji: '🦶' },
      { id: 'preg.contractions', emoji: '⏱️' },
      { id: 'preg.bleeding', emoji: '🩸', warning: true },
      { id: 'preg.severePain', emoji: '⚠️', warning: true },
    ],
  },
  {
    id: 'peri',
    emoji: '🔥',
    modes: ['perimenopause'],
    items: [
      { id: 'hotFlash', emoji: '🔥' },
      { id: 'nightSweats', emoji: '💦' },
      { id: 'irregularPeriod', emoji: '📆' },
      { id: 'vaginalDryness', emoji: '🌵' },
      { id: 'palpitations', emoji: '💓' },
    ],
  },
  {
    id: 'other',
    emoji: '🩹',
    items: [
      { id: 'dizziness', emoji: '💫' },
      { id: 'fever', emoji: '🌡️' },
      { id: 'palpitations', emoji: '💓' },
      { id: 'hotFlash', emoji: '🔥' },
    ],
  },
];

export function categoriesFor(mode: Mode): Category[] {
  return CATEGORIES.filter((c) => !c.modes || c.modes.includes(mode)).map((c) =>
    // Aynı öğe birden çok kategoride görünmesin (moda özel kategori önceliklidir).
    c.id === 'other' && mode === 'perimenopause' ? { ...c, items: c.items.filter((i) => i.id !== 'hotFlash' && i.id !== 'palpitations') } : c,
  );
}

export const ALL_ITEMS: Record<string, LogItem> = Object.fromEntries(CATEGORIES.flatMap((c) => c.items.map((i) => [i.id, i])));

export const MAX_SEVERITY = 3;

/** Dokunma: seçili değilse 1'e, seçiliyse kaldırır. Uzun basma (K2): 1→2→3→1. */
export function toggleEntry(entries: Record<string, number>, id: string): Record<string, number> {
  const next = { ...entries };
  if (next[id]) delete next[id];
  else next[id] = 1;
  return next;
}

/** K2: şiddeti doğrudan ayarla (1 hafif · 2 orta · 3 şiddetli; 0 kaldırır). */
export function setSeverity(entries: Record<string, number>, id: string, level: number): Record<string, number> {
  const next = { ...entries };
  if (level <= 0) delete next[id];
  else next[id] = Math.min(MAX_SEVERITY, Math.round(level));
  return next;
}

export function cycleSeverity(entries: Record<string, number>, id: string): Record<string, number> {
  const cur = entries[id] ?? 0;
  return { ...entries, [id]: cur >= MAX_SEVERITY ? 1 : cur + 1 };
}

/** Kaydet butonundaki sayı ("Kaydet · 9 kayıt"). */
export function entryCount(log: { flow: FlowLevel | null; entries: Record<string, number>; note?: string | null; bbt?: number | null; weight?: number | null; water?: number | null }): number {
  return (
    (log.flow ? 1 : 0) +
    Object.keys(log.entries).length +
    (log.note?.trim() ? 1 : 0) +
    (log.bbt != null ? 1 : 0) +
    (log.weight != null ? 1 : 0) +
    (log.water ? 1 : 0)
  );
}

/** K3: bu seçim uyarı ekranını açmalı mı? */
export const needsWarning = (flow: FlowLevel | null, addedId?: string) =>
  flow === 'very_heavy' || Boolean(addedId && ALL_ITEMS[addedId]?.warning);
