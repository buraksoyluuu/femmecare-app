/**
 * Supabase şema tipleri. Şimdilik elle yazıldı; Supabase CLI bağlanınca şu komutla üretilecek:
 *   npx supabase gen types typescript --project-id uprttltlpjciwizmsvsi > src/types/database.ts
 */
export type TrackingMode = 'cycle' | 'ttc' | 'pregnancy' | 'perimenopause';
export type FlowLevel = 'none' | 'spotting' | 'light' | 'medium' | 'heavy' | 'very_heavy';
export type CycleRegularity = 'regular' | 'irregular' | 'unsure' | 'pcos';
export type PeriLastPeriod = 'lt1m' | '1to3m' | '3to12m' | 'gt12m';
export type NotifSlot = 'morning' | 'noon' | 'evening';

type Timestamps = { created_at: string; updated_at: string };

export type Profile = Timestamps & {
  id: string;
  display_name: string | null;
  language: 'tr' | 'en';
  mode: TrackingMode;
  birth_year: number | null;
  avg_cycle_length: number | null;
  avg_period_length: number | null;
  onboarding_completed_at: string | null;
  regularity: CycleRegularity | null;
  last_period_unknown: boolean;
  lengths_estimated: boolean;
  pregnancy_lmp: string | null;
  peri_last_period: PeriLastPeriod | null;
  favorite_symptoms: string[];
  notif_enabled: boolean;
  notif_slot: NotifSlot;
  notif_lead_days: number;
  consent_version: string | null;
  consent_accepted_at: string | null;
  age_confirmed: boolean;
};

export type Cycle = Timestamps & {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string | null;
};

export type DailyLog = Timestamps & {
  id: string;
  user_id: string;
  log_date: string;
  flow: FlowLevel | null;
  entries: Record<string, number>;
  note: string | null;
  bbt: number | null;
  weight: number | null;
  water: number | null;
  intermenstrual: boolean;
};

export type Article = {
  id: string;
  slug: string;
  locale: 'tr' | 'en';
  category: string;
  modes: TrackingMode[];
  title: string;
  summary: string | null;
  body: string;
  read_minutes: number | null;
  cover_emoji: string | null;
  approved_by: string | null;
  published_at: string | null;
};

export type StorySlide = { text: string; emoji?: string; bg?: string };
export type Story = {
  id: string;
  topic: string;
  locale: 'tr' | 'en';
  modes: TrackingMode[];
  title: string;
  slides: StorySlide[];
  article_id: string | null;
  sort: number;
  approved_by: string | null;
  published_at: string | null;
};
export type StoryView = { user_id: string; story_id: string; viewed_at: string };

export type MergeResult =
  | { merged: true; daily_logs: number; cycles: number }
  | { merged: false; reason: 'invalid_or_expired' | 'not_anonymous_source' };

type Table<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, 'id'>;
      cycles: Table<Cycle, 'user_id' | 'start_date'>;
      daily_logs: Table<DailyLog, 'user_id' | 'log_date'>;
      articles: Table<Article, 'slug' | 'locale' | 'category' | 'title' | 'body'>;
      stories: Table<Story, 'topic' | 'locale' | 'title' | 'slides'>;
      story_views: Table<StoryView, 'user_id' | 'story_id'>;
    };
    Views: Record<string, never>;
    Functions: {
      create_merge_token: { Args: Record<string, never>; Returns: string };
      claim_merge_token: { Args: { p_token: string }; Returns: MergeResult };
      complete_onboarding: { Args: { payload: Record<string, unknown> }; Returns: undefined };
      delete_my_account: { Args: Record<string, never>; Returns: undefined };
      save_periods: { Args: { p_from: string; p_to: string; p_periods: { start: string; end: string }[] }; Returns: undefined };
    };
    Enums: {
      tracking_mode: TrackingMode;
      flow_level: FlowLevel;
      cycle_regularity: CycleRegularity;
      peri_last_period: PeriLastPeriod;
      notif_slot: NotifSlot;
    };
    CompositeTypes: Record<string, never>;
  };
};
