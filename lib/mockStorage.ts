import { DEFAULT_BRAND_SETTINGS, DEFAULT_PIPELINE_STAGES } from "@/constants";
import {
  MOCK_ACTIVITIES,
  MOCK_CALLING_CONNECTIONS,
  MOCK_CALL_LOGS,
  MOCK_CUSTOMERS,
  MOCK_FOLLOW_UPS,
  MOCK_LEAD_ATTACHMENTS,
  MOCK_LEAD_SOURCES,
  MOCK_LEAD_SUB_SOURCES,
  MOCK_LEADS,
  MOCK_MANAGED_USERS,
  MOCK_NOTIFICATIONS,
  MOCK_PORTAL_OVERVIEW,
  MOCK_SAVED_VIEWS,
  MOCK_SERVICE_CATEGORIES,
  MOCK_STAGE_HISTORY,
  MOCK_TASKS,
  MOCK_TAX_SERVICES,
} from "@/data";

const SEED_VERSION = "taxbeam_crm_v3";

export const TB_STORAGE_KEYS = {
  SEEDED: "taxbeam_seeded",
  SESSION_USER: "taxbeam_session_user",
  USERS: "taxbeam_users",
  LEADS: "taxbeam_leads",
  SERVICE_CATEGORIES: "taxbeam_service_categories",
  TAX_SERVICES: "taxbeam_tax_services",
  LEAD_SOURCES: "taxbeam_lead_sources",
  LEAD_SUB_SOURCES: "taxbeam_lead_sub_sources",
  SAVED_VIEWS: "taxbeam_saved_lead_views",
  LEAD_ATTACHMENTS: "taxbeam_lead_attachments",
  CUSTOMERS: "taxbeam_customers",
  STAGES: "taxbeam_pipeline_stages",
  STAGE_HISTORY: "taxbeam_stage_history",
  CALL_LOGS: "taxbeam_call_logs",
  CALLING_CONNECTIONS: "taxbeam_calling_connections",
  TASKS: "taxbeam_tasks",
  FOLLOW_UPS: "taxbeam_follow_ups",
  NOTIFICATIONS: "taxbeam_notifications",
  ACTIVITIES: "taxbeam_activities",
  BRANDING: "taxbeam_branding",
  PORTAL_OVERVIEW: "taxbeam_portal_overview",
} as const;

export function ensureMockDataSeeded(force = false): void {
  if (typeof window === "undefined") return;
  const current = window.localStorage.getItem(TB_STORAGE_KEYS.SEEDED);
  if (!force && current === SEED_VERSION) return;

  window.localStorage.setItem(TB_STORAGE_KEYS.USERS, JSON.stringify(MOCK_MANAGED_USERS));
  window.localStorage.setItem(TB_STORAGE_KEYS.LEADS, JSON.stringify(MOCK_LEADS));
  window.localStorage.setItem(TB_STORAGE_KEYS.SERVICE_CATEGORIES, JSON.stringify(MOCK_SERVICE_CATEGORIES));
  window.localStorage.setItem(TB_STORAGE_KEYS.TAX_SERVICES, JSON.stringify(MOCK_TAX_SERVICES));
  window.localStorage.setItem(TB_STORAGE_KEYS.LEAD_SOURCES, JSON.stringify(MOCK_LEAD_SOURCES));
  window.localStorage.setItem(TB_STORAGE_KEYS.LEAD_SUB_SOURCES, JSON.stringify(MOCK_LEAD_SUB_SOURCES));
  window.localStorage.setItem(TB_STORAGE_KEYS.SAVED_VIEWS, JSON.stringify(MOCK_SAVED_VIEWS));
  window.localStorage.setItem(TB_STORAGE_KEYS.LEAD_ATTACHMENTS, JSON.stringify(MOCK_LEAD_ATTACHMENTS));
  window.localStorage.setItem(TB_STORAGE_KEYS.CUSTOMERS, JSON.stringify(MOCK_CUSTOMERS));
  window.localStorage.setItem(TB_STORAGE_KEYS.STAGES, JSON.stringify(DEFAULT_PIPELINE_STAGES));
  window.localStorage.setItem(TB_STORAGE_KEYS.STAGE_HISTORY, JSON.stringify(MOCK_STAGE_HISTORY));
  window.localStorage.setItem(TB_STORAGE_KEYS.CALL_LOGS, JSON.stringify(MOCK_CALL_LOGS));
  window.localStorage.setItem(TB_STORAGE_KEYS.CALLING_CONNECTIONS, JSON.stringify(MOCK_CALLING_CONNECTIONS));
  window.localStorage.setItem(TB_STORAGE_KEYS.TASKS, JSON.stringify(MOCK_TASKS));
  window.localStorage.setItem(TB_STORAGE_KEYS.FOLLOW_UPS, JSON.stringify(MOCK_FOLLOW_UPS));
  window.localStorage.setItem(TB_STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(MOCK_NOTIFICATIONS));
  window.localStorage.setItem(TB_STORAGE_KEYS.ACTIVITIES, JSON.stringify(MOCK_ACTIVITIES));
  window.localStorage.setItem(TB_STORAGE_KEYS.BRANDING, JSON.stringify(DEFAULT_BRAND_SETTINGS));
  window.localStorage.setItem(TB_STORAGE_KEYS.PORTAL_OVERVIEW, JSON.stringify(MOCK_PORTAL_OVERVIEW));
  window.localStorage.setItem(TB_STORAGE_KEYS.SEEDED, SEED_VERSION);
}

export function readStorageJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  ensureMockDataSeeded();
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorageJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}
