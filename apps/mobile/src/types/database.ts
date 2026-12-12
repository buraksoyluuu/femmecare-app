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
  show_fertility_chance?: boolean | null;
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
  notif_private: boolean;
  notif_muted: string[];
  luna_consent_at?: string | null;
  luna_consent_version?: string | null;
  consent_version: string | null;
  consent_accepted_at: string | null;
  age_confirmed: boolean;
  avatar: string | null;
  luna_style?: { color?: string; bg?: string; home?: boolean } | null;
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

export type ContentStatus = 'draft' | 'review' | 'published' | 'archived';
export type Article = {
  status?: ContentStatus;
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
  approved_at?: string | null;
  published_at: string | null;
};

export type StorySlide = { text: string; emoji?: string; bg?: string };
export type Medication = {
  id: string;
  user_id: string;
  kind: 'hrt' | 'med' | 'supplement';
  name: string;
  dose: string | null;
  time_of_day: string | null;
  remind: boolean;
  active: boolean;
  created_at: string;
};
export type Story = {
  status?: ContentStatus;
  id: string;
  topic: string;
  locale: 'tr' | 'en';
  modes: TrackingMode[];
  title: string;
  slides: StorySlide[];
  article_id: string | null;
  sort: number;
  approved_by: string | null;
  approved_at?: string | null;
  published_at: string | null;
};
export type StoryView = { user_id: string; story_id: string; viewed_at: string };

export type MergeResult =
  | { merged: true; daily_logs: number; cycles: number }
  | { merged: false; reason: 'invalid_or_expired' | 'not_anonymous_source' };

// --- Platform (20261125010000) ---------------------------------------------------------
export type PostStatus = 'pending' | 'published' | 'held' | 'removed' | 'crisis_hold';
export type CommunityGroup = { id: string; slug: string; title_tr: string; title_en: string; emoji: string; modes: TrackingMode[]; sensitive: boolean; sort: number; active: boolean };
export type GroupListItem = Omit<CommunityGroup, 'active'> & {
  description_tr: string | null; description_en: string | null;
  member_count: number; active_count: number; my_status: 'member' | 'pending' | null; notify: boolean | null; new_count: number;
};
export type ActivityItem = { kind: 'reply'; post_id: string; at: string; who: string | null } | { kind: 'likes'; post_id: string; at: string; count: number };
export type Author = { anonymous: true } | { anonymous: false; alias: string | null; avatar: string | null; role: string | null; title: string | null; sample?: boolean };
export type FeedPost = {
  id: string; group_id: string; body: string; status: PostStatus; created_at: string; reply_count: number; like_count: number;
  author: Author | null; mine: boolean; liked: boolean;
};
export type ReplyItem = { id: string; body: string; status: PostStatus; created_at: string; author: Author | null; mine: boolean };
export type PostDetail = Omit<FeedPost, 'body' | 'author'> & { body: string | null; author: Author | null; deleted: boolean; replies: ReplyItem[] };
export type GateCode =
  | 'auth' | 'account_required' | 'verify_email' | 'rules' | 'banned' | 'muted' | 'level' | 'rate' | 'group' | 'not_found'
  | 'too_short' | 'too_long' | 'pii';
export type WriteResult =
  | { ok: true; id: string; status: PostStatus; code: 'crisis' | 'medical_name' | 'emergency' | null; http: number }
  | { ok: false; code: GateCode; http: number; until?: string; level?: number };
export type CommunityStatus = {
  account: boolean; email_verified: boolean; level: number; alias: string | null; rules_accepted: boolean; approved_count: number;
  muted_until: string | null; banned: boolean;
  sanctions: { id: string; level: number; reason: string; created_at: string; expires_at: string | null; appeal_status: string; seen_at: string | null }[];
};
export type LunaMessage = { id: number; user_id: string; role: 'user' | 'assistant'; content: string; safety: boolean; created_at: string; thread_id: string | null };
export type LunaPrompt = { id: string; locale: 'tr' | 'en'; modes: TrackingMode[]; text: string; sort: number; active: boolean };
export type LunaQuota = { pro: boolean; limit: number | null; used: number; bonus_available: boolean; max_chars: number };
export type Entitlements = { pro: boolean; own: boolean; expires_at: string | null; partner: boolean };
export type PartnerSnapshot = {
  name: string | null; avatar: string | null; mode: TrackingMode;
  my_share: { cycle: boolean; mood: boolean; symptoms: boolean };
  shares: { cycle: boolean; mood: boolean; symptoms: boolean };
  cycle: { avg_cycle_length: number | null; avg_period_length: number | null; regularity: CycleRegularity | null; pregnancy_lmp: string | null; periods: { start: string; end: string | null }[] } | null;
  recent: { date: string; entries: Record<string, number> }[] | null;
};
export type Appointment = { id: string; user_id: string; starts_at: string; title: string; place: string | null; note: string | null; remind_min: number; created_at: string };
export type KickSession = { id: string; user_id: string; started_at: string; ended_at: string | null; kicks: number };
export type Contraction = { id: string; user_id: string; started_at: string; ended_at: string | null };
export type PeriEvent = { id: string; user_id: string; kind: 'hot_flash' | 'night_sweat' | 'sleep_check'; at: string; intensity: number; duration_sec: number | null; trigger_tag: string | null; wakeups: number | null; quality: number | null };
export type UserBadge = { user_id: string; badge: string; earned_at: string };
export type ExpertQuestion = {
  id: string; user_id: string; topic: string; body: string; context: Record<string, unknown>; status: 'open' | 'claimed' | 'answered' | 'closed';
  attachments?: string[];
  answer: string | null; answered_by: string | null; answered_at: string | null; seen_at: string | null; created_at: string;
};
export type AppSetting = { key: string; value: Record<string, unknown>; updated_at: string };

type Table<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type AppNotification = {
  id: string;
  user_id: string;
  type: 'expert' | 'community' | 'moderation' | 'partner' | 'announcement';
  title: string;
  body: string;
  deeplink: string | null;
  scheduled_at: string;
  status: 'planned' | 'sending' | 'sent' | 'skipped' | 'failed';
  reason: string | null;
  sent_at: string | null;
  read_at: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, 'id'>;
      notifications: Table<AppNotification, 'user_id' | 'type' | 'title' | 'body'>;
      cycles: Table<Cycle, 'user_id' | 'start_date'>;
      daily_logs: Table<DailyLog, 'user_id' | 'log_date'>;
      articles: Table<Article, 'slug' | 'locale' | 'category' | 'title' | 'body'>;
      stories: Table<Story, 'topic' | 'locale' | 'title' | 'slides'>;
      story_views: Table<StoryView, 'user_id' | 'story_id'>;
      community_groups: Table<CommunityGroup, 'slug' | 'title_tr' | 'title_en'>;
      luna_messages: Table<LunaMessage, 'user_id' | 'role' | 'content'>;
      luna_prompts: Table<LunaPrompt, 'locale' | 'text'>;
      appointments: Table<Appointment, 'user_id' | 'starts_at' | 'title'>;
      kick_sessions: Table<KickSession, 'user_id' | 'started_at'>;
      contractions: Table<Contraction, 'user_id' | 'started_at'>;
      peri_events: Table<PeriEvent, 'user_id' | 'kind' | 'at'>;
      user_badges: Table<UserBadge, 'user_id' | 'badge'>;
      app_settings: Table<AppSetting, 'key' | 'value'>;
      expert_questions: Table<ExpertQuestion, 'user_id' | 'topic' | 'body'>;
      article_saves: Table<{ user_id: string; article_id: string; saved_at: string }, 'user_id' | 'article_id'>;
      article_reads: Table<{ user_id: string; article_id: string; read_at: string }, 'user_id' | 'article_id'>;
    };
    Views: Record<string, never>;
    Functions: {
      create_merge_token: { Args: Record<string, never>; Returns: string };
      claim_merge_token: { Args: { p_token: string }; Returns: MergeResult };
      complete_onboarding: { Args: { payload: Record<string, unknown> }; Returns: undefined };
      delete_my_account: { Args: Record<string, never>; Returns: undefined };
      set_luna_consent: { Args: { p_version: string; p_accept: boolean }; Returns: undefined };
      save_periods: { Args: { p_from: string; p_to: string; p_periods: { start: string; end: string }[] }; Returns: undefined };
      get_feed: { Args: { p_group?: string | null; p_before?: string | null; p_limit?: number }; Returns: FeedPost[] };
      get_post: { Args: { p_id: string }; Returns: PostDetail | null };
      create_post: { Args: { p_group: string; p_body: string; p_anonymous?: boolean }; Returns: WriteResult };
      create_reply: { Args: { p_post: string; p_body: string; p_anonymous?: boolean }; Returns: WriteResult };
      toggle_like: { Args: { p_post: string }; Returns: { ok: boolean; liked?: boolean; code?: string } };
      delete_my_content: { Args: { p_type: 'post' | 'reply'; p_id: string }; Returns: undefined };
      report_content: { Args: { p_type: 'post' | 'reply'; p_id: string; p_reason: string; p_note?: string | null }; Returns: { ok: boolean } };
      block_author: { Args: { p_type: 'post' | 'reply'; p_id: string }; Returns: { ok: boolean; code?: string } };
      my_block_count: { Args: Record<string, never>; Returns: number };
      unblock_all: { Args: Record<string, never>; Returns: undefined };
      accept_community_rules: { Args: { p_alias: string }; Returns: { ok: boolean; code?: 'account_required' | 'alias_invalid' | 'alias_taken' } };
      update_community_alias: { Args: { p_alias: string }; Returns: { ok: boolean; code?: 'invalid' | 'taken' | 'too_soon' | 'not_member' | 'auth'; next?: string } };
      my_community_status: { Args: Record<string, never>; Returns: CommunityStatus };
      submit_appeal: { Args: { p_sanction: string; p_text: string }; Returns: { ok: boolean } };
      list_groups: { Args: Record<string, never>; Returns: GroupListItem[] };
      join_group: { Args: { p_group: string }; Returns: { ok: boolean; status?: 'member' | 'pending'; code?: string } };
      leave_group: { Args: { p_group: string }; Returns: undefined };
      set_group_notify: { Args: { p_group: string; p_on: boolean }; Returns: undefined };
      mark_group_seen: { Args: { p_group: string }; Returns: undefined };
      my_activity: { Args: { p_limit?: number }; Returns: ActivityItem[] };
      suggest_group: { Args: { p_title: string; p_description: string }; Returns: { ok: boolean; code?: string } };
      mark_sanctions_seen: { Args: Record<string, never>; Returns: undefined };
      luna_quota: { Args: Record<string, never>; Returns: LunaQuota };
      luna_claim_bonus: { Args: Record<string, never>; Returns: LunaQuota };
      my_entitlements: { Args: Record<string, never>; Returns: Entitlements };
      create_partner_invite: { Args: Record<string, never>; Returns: { ok: boolean; code: string; expires_at?: string } };
      accept_partner_invite: { Args: { p_code: string }; Returns: { ok: boolean; code?: string } };
      unlink_partner: { Args: Record<string, never>; Returns: undefined };
      set_partner_share: { Args: { p_cycle: boolean; p_mood: boolean; p_symptoms: boolean }; Returns: undefined };
      partner_snapshot: { Args: Record<string, never>; Returns: PartnerSnapshot | null };
      expert_quota: { Args: Record<string, never>; Returns: { pro: boolean; limit: number; used: number } };
      ask_expert: { Args: { p_topic: string; p_body: string; p_context?: Record<string, unknown> }; Returns: { ok: boolean; id?: string; code?: string; crisis?: boolean } };
      mark_expert_seen: { Args: { p_id: string }; Returns: undefined };
      check_badges: { Args: Record<string, never>; Returns: { new: string[]; streak: number; days: number } };
      register_push_token: { Args: { p_token: string; p_platform: string }; Returns: undefined };
      unregister_push_token: { Args: { p_token: string }; Returns: undefined };
      mark_notifications_read: { Args: { p_ids: string[] | null }; Returns: undefined };
    };
    Enums: {
      tracking_mode: TrackingMode;
      flow_level: FlowLevel;
      cycle_regularity: CycleRegularity;
      peri_last_period: PeriLastPeriod;
      notif_slot: NotifSlot;
      post_status: PostStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
