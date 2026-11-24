/**
 * Supabase şema tipleri. Şimdilik elle yazıldı; Supabase CLI bağlanınca şu komutla üretilecek:
 *   npx supabase gen types typescript --project-id uprttltlpjciwizmsvsi > src/types/database.ts
 */
export type TrackingMode = 'cycle' | 'pregnancy' | 'perimenopause';
export type FlowLevel = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';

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
  symptoms: string[];
  moods: string[];
  note: string | null;
};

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
    };
    Views: Record<string, never>;
    Functions: {
      create_merge_token: { Args: Record<string, never>; Returns: string };
      claim_merge_token: { Args: { p_token: string }; Returns: MergeResult };
    };
    Enums: { tracking_mode: TrackingMode; flow_level: FlowLevel };
    CompositeTypes: Record<string, never>;
  };
};
