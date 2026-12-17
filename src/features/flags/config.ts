/**
 * Feature flag key definitions.
 * These string values must match the flag names created in the Flagsmith dashboard.
 * The static tier gating in src/config/features.ts acts as the first gate;
 * Flagsmith provides the dynamic on/off switch for remote rollout.
 */

export const FEATURE_FLAGS = {
  // Core — always on for all tiers
  KUNDLI: 'kundli',
  PRASHNA: 'prashna',
  MATCHMAKING: 'matchmaking',
  PANCHANG: 'panchang',

  // Registered tier
  FAMILY_PROFILES: 'family_profiles',
  PDF_EXPORT: 'pdf_export',
  CHART_HISTORY: 'chart_history',
  EXPORT_DATA: 'export_data',

  // Premium tier
  DASHA_TIMELINE: 'dasha_timeline',
  TRANSIT_ALERTS: 'transit_alerts',
  ADVANCED_PDF: 'advanced_pdf',
  UNLIMITED_PDF: 'unlimited_pdf',

  // Practitioner / Enterprise
  CLIENT_CRM: 'client_crm',
  CONSULTATION_NOTES: 'consultation_notes',
  WHITE_LABEL: 'white_label',

  // Experimental
  KP_SYSTEM: 'kp_system',
  ASHTAKAVARGA_V2: 'ashtakavarga_v2',
  NEW_UI: 'new_ui',

  // Arudha surface — owner approved 2026-12-06; flip default then run npm run flags:gen
  ARUDHA_IMAGE_AXIS: 'arudha_image_axis',
} as const;

export type FeatureFlag = (typeof FEATURE_FLAGS)[keyof typeof FEATURE_FLAGS];

/**
 * Coarse kill switches (W17). These are not tier features — they are pulled by an
 * operator to cut a whole surface. The names must match the Flagsmith flags and
 * the rows seeded in `kill_switches` (migration 20261026130000) and the names in
 * `supabase/functions/_shared/killSwitch.ts`.
 */
export const KILL_SWITCH_FLAGS = {
  API: 'killswitch.api',
  EDGE: 'killswitch.edge',
  TELEMETRY: 'killswitch.telemetry',
} as const;

export type KillSwitchFlag = (typeof KILL_SWITCH_FLAGS)[keyof typeof KILL_SWITCH_FLAGS];

// ── Flag lifecycle metadata ───────────────────────────────────────────────────

/**
 * Lifecycle record for a feature flag.
 * `promoteBy` is the target date to flip the flag on in production.
 * `killBy` is the deadline to delete the flag and its guarded code paths.
 */
export interface FeatureFlagMeta {
  since: string;
  owner: string;
  promoteBy: string;
  killBy: string;
}

export const FLAG_META: Readonly<Record<string, FeatureFlagMeta>> = {
  ARUDHA_IMAGE_AXIS: {
    since: '2026-12-03',
    owner: 'CRAJKUMARSINGH',
    promoteBy: '2027-02-01',
    killBy: '2027-03-01',
  },
};
