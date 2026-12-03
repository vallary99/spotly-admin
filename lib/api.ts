const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// Package display names — kept separate from the underlying tier enum
// values (STARTER/GROWTH/PREMIUM), which stay as-is in the API/DB.
// Mirrors spotly-web's app/dashboard/page.tsx tierLabel() — renaming
// the enum itself would mean a migration touching every business's
// `tier` column plus every Payment/trial row that references it, for a
// purely cosmetic rename.
export function tierLabel(tier: string): string {
  switch (tier) {
    case "STARTER":
      return "Free";
    case "GROWTH":
      return "Featured";
    case "PREMIUM":
      return "Premium";
    default:
      return tier;
  }
}


// Deliberately separate storage key from spotly-web's "spotly_token" —
// this is a genuinely different access point per the earlier decision,
// so an admin and a regular session on the same machine/browser don't
// collide or get confused with each other.
const TOKEN_KEY = "spotly_admin_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const { auth = true, ...init } = options;
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(init.headers as any) };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (res.status === 401 || res.status === 403) {
    // A 401/403 on an admin-gated endpoint means the session is dead or
    // was never actually an admin session — clear it and let the app
    // redirect to login, same instinct as spotly-web's unauthorized
    // handling but scoped to this app's own token.
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("spotly-admin:unauthorized"));
    }
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new ApiError(body.message || "Something went wrong.", res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface AdminCategory {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNeighborhood {
  id: string;
  name: string;
  city: string | null;
  description: string | null;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminQuickFilterGroup {
  id: string;
  label: string;
  icon: string | null;
  sortOrder: number;
  categories: AdminCategory[];
  createdAt: string;
  updatedAt: string;
}

export interface MaxCategoriesSetting {
  maxCategories: number;
}

export interface GoLiveReminderSettings {
  reminderIntervalDays: number;
  reminderCount: number;
}

export interface TierLimit {
  priceKes: number;
  photos: number;
  videos: number;
  videoMaxSeconds: number;
  concurrentExperiences: number | null;
  monthlyExperiencesIncluded: number | null;
  extraFeatures: string[];
  experienceAddonPriceKes: number;
}

export interface AnalyticsSummary {
  totalBusinesses: number;
  totalUsers: number;
  registeredUsers: number;
  businessOwners: number;
  activeBusinesses: number;
  suspendedBusinesses: number;
  tierBreakdown: Record<string, number>;
  needsAttention: {
    pendingMadeInKenya: number;
    moderationQueueCount: number;
    stuckPayments: number;
  };
}

export interface UsagePoint {
  date: string;
  views: number;
  saves: number;
}

export interface AdminBusiness {
  id: string;
  name: string;
  category: string;
  city: string;
  neighborhood: string | null;
  tier: string;
  type: "VENUE" | "EXPERIENCE_HOST" | "MADE_IN_KENYA";
  approvalStatus: "APPROVED" | "PENDING" | "REJECTED";
  madeInKenyaCategory: string | null;
  listingStatus: "PENDING" | "ACTIVE" | "INACTIVE" | "DORMANT";
  subscriptionStatus: string;
  profileViews: number;
  savesCount: number;
  isSuspended: boolean;
  publishPaused?: boolean;
  recapSkips?: number;
  suspendedUntil: string | null;
  isBetaPartner: boolean;
  isGrandfathered: boolean;
  discountPercent: number;
  isTrialing: boolean;
  trialOfferTier: string | null;
  ownerEmail: string;
  ownerName: string;
  createdAt: string;
}

export interface AdminBusinessDetail {
  id: string;
  name: string;
  type: string;
  madeInKenyaCategory: string | null;
  categories: string[];
  budgetMin: number | null;
  budgetMax: number | null;
  description: string | null;
  callPhone: string | null;
  whatsappPhone: string | null;
  email: string | null;
  address: string | null;
  website: string | null;
  city: string;
  neighborhood: string | null;
  tier: string;
  subscriptionStatus: string;
  isGrandfathered: boolean;
  // Named to match what getDetail() actually returns (a raw entity
  // spread) — unlike the businesses list, which explicitly renames this
  // to isBetaPartner (see AdminBusinessService.findAll).
  firstCohortPremiumTrial: boolean;
  discountPercent: number;
  trialOfferTier: string | null;
  trialOfferDays: number | null;
  trialEndsAt: string | null;
  isTrialing: boolean;
  isSuspended: boolean;
  suspendedUntil: string | null;
  suspensionReason: string | null;
  gracePeriodEndsAt: string | null;
  listingStatus: "PENDING" | "ACTIVE" | "INACTIVE" | "DORMANT";
  wentLiveAt: string | null;
  profileViews: number;
  savesCount: number;
  sharesCount: number;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
    lastLoginAt: string | null;
    reviewsSuspended: boolean;
  } | null;
  reviewsSummary: { count: number; average: number };
}

export interface AdminReview {
  id: string;
  rating: number;
  text: string | null;
  createdAt: string;
  reviewerId: string;
  reviewerName: string;
  reviewerEmail: string;
  reviewerSuspended: boolean;
}

export interface BusinessFilters {
  search?: string;
  city?: string;
  neighborhood?: string;
  category?: string;
  tier?: string;
  listingStatus?: "PENDING" | "ACTIVE" | "INACTIVE" | "DORMANT";
  type?: "VENUE" | "EXPERIENCE_HOST" | "MADE_IN_KENYA";
  approvalStatus?: "APPROVED" | "PENDING" | "REJECTED";
  isSuspended?: boolean;
  firstCohortPremiumTrial?: boolean;
  registeredAfter?: string;
  registeredBefore?: string;
  minProfileViews?: number;
  minSavesCount?: number;
  sortBy?: "createdAt" | "profileViews" | "savesCount" | "name";
  sortOrder?: "ASC" | "DESC";
  limit?: number;
  offset?: number;
}

export interface UnverifiedUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  verificationExpiresAt: string | null;
  expired: boolean;
}

export interface BetaOverview {
  partnerLimit: number;
  trialDays: number;
  endedAt: string | null;
  graceDays: number;
  graceEndsAt: string | null;
  status: "ACTIVE" | "GRACE_PERIOD" | "ENDED";
  partners: number;
  trialing: number;
  awaitingActivation: number;
  notified?: number;
}

export interface ModerationItem {
  id: string;
  reason: string;
  createdAt: string;
  media: { id: string; url: string; type: string; status: string; businessId: string; businessName?: string } | null;
}

export interface EmailTemplate {
  id: string;
  // Only the built-in templates have one — null for anything an admin
  // creates from scratch. Used to identify the templates that now fire
  // automatically from a real action (the two welcome emails, discount/
  // trial offers) rather than being manually broadcast — see the
  // AUTOMATIC_ONLY_KEYS list in app/emails/page.tsx.
  key: string | null;
  name: string;
  subject: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailSendLog {
  id: string;
  templateId: string | null;
  templateName: string;
  subject: string;
  businessId: string | null;
  businessName: string | null;
  recipientEmail: string | null;
  filters: Record<string, unknown>;
  recipientCount: number;
  businessIds: string[];
  sentByAdminId: string | null;
  createdAt: string;
}

export interface Transaction {
  id: string;
  businessId: string;
  businessName?: string;
  provider: string;
  purpose: string;
  amount: number;
  currency: string;
  status: string;
  mpesaReceiptNumber: string | null;
  createdAt: string;
}

export interface TransactionFilters {
  status?: string;
  purpose?: string;
  businessId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

function toQueryString(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export interface AdminHighlight {
  id: string;
  businessId: string;
  businessName: string;
  businessCity: string | null;
  caption: string | null;
  status: string;
  rejectReason: string | null;
  likeCount: number;
  reportCount: number;
  reportReasons: string | null;
  videoUrl: string;
  posterUrl: string | null;
  durationSeconds: number | null;
  createdAt: string;
}

export const api = {
  beta: {
    get: () => request<BetaOverview>("/admin/beta"),
    update: (partnerLimit: number, trialDays: number) =>
      request<BetaOverview>("/admin/beta", { method: "PUT", body: JSON.stringify({ partnerLimit, trialDays }) }),
    end: (graceDays: number) =>
      request<BetaOverview>("/admin/beta/end", { method: "POST", body: JSON.stringify({ graceDays }) }),
    reopen: () => request<BetaOverview>("/admin/beta/reopen", { method: "POST" }),
  },
  highlights: {
    counts: () => request<Record<string, number>>("/admin/highlights/counts"),
    list: (status: string) => request<AdminHighlight[]>(`/admin/highlights?status=${status}`),
    approve: (id: string) => request(`/admin/highlights/${id}/approve`, { method: "PUT" }),
    reject: (id: string, reason?: string) => request(`/admin/highlights/${id}/reject`, { method: "PUT", body: JSON.stringify({ reason }) }),
    remove: (id: string) => request(`/admin/highlights/${id}/remove`, { method: "PUT" }),
  },
  unverifiedUsers: {
    list: () => request<UnverifiedUser[]>("/admin/unverified-users"),
    delete: (id: string) => request<{ deleted: boolean }>(`/admin/unverified-users/${id}`, { method: "DELETE" }),
  },
  auth: {
    login: (email: string, password: string) =>
      request<{ accessToken: string; user: { id: string; email: string; name: string; role: string } }>(
        "/auth/login",
        { method: "POST", body: JSON.stringify({ email, password }), auth: false },
      ),
    forgotPassword: (email: string) =>
      request<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email, resetUrlBase: typeof window !== "undefined" ? window.location.origin : "" }),
        auth: false,
      }),
    resetPassword: (token: string, newPassword: string) =>
      request<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, newPassword }),
        auth: false,
      }),
  },
  categories: {
    list: () => request<string[]>("/businesses/categories", { auth: false }),
  },
  analytics: {
    summary: () => request<AnalyticsSummary>("/admin/analytics/summary"),
    usage: (granularity: "day" | "week" | "month", days: number) =>
      request<UsagePoint[]>(`/admin/analytics/usage${toQueryString({ granularity, days })}`),
  },
  businesses: {
    list: (filters: BusinessFilters) =>
      request<{ total: number; results: AdminBusiness[] }>(`/admin/businesses${toQueryString(filters as Record<string, unknown>)}`),
    getDetail: (id: string) => request<AdminBusinessDetail>(`/admin/businesses/${id}`),
    getReviews: (id: string, limit = 20, offset = 0) =>
      request<{ total: number; results: AdminReview[] }>(`/admin/businesses/${id}/reviews${toQueryString({ limit, offset })}`),
    resetRecap: (id: string) => request<{ reset: boolean }>(`/admin/businesses/${id}/recap-reset`, { method: "POST" }),
    suspend: (id: string, reason?: string, until?: string) =>
      request(`/admin/businesses/${id}/suspend`, { method: "PUT", body: JSON.stringify({ reason, until }) }),
    // "Deactivate" in the UI — same underlying suspend mechanism, just
    // no reason required (the backend defaults it to "Deactivated by
    // admin."). Kept as its own named method so call sites read clearly
    // rather than every deactivate button needing to remember to pass
    // undefined explicitly.
    deactivate: (id: string) => request(`/admin/businesses/${id}/suspend`, { method: "PUT", body: JSON.stringify({}) }),
    unsuspend: (id: string) => request(`/admin/businesses/${id}/unsuspend`, { method: "PUT" }),
    discountCampaign: (filters: BusinessFilters, discountPercent: number) =>
      request<{ affected: number; excludedStarterCount?: number; message?: string }>("/admin/businesses/discount-campaign", {
        method: "POST",
        body: JSON.stringify({ ...filters, discountPercent }),
      }),
    trialCampaign: (filters: BusinessFilters, trialTier: "GROWTH" | "PREMIUM", days: number) =>
      request<{ affected: number; message?: string }>("/admin/businesses/trial-campaign", {
        method: "POST",
        body: JSON.stringify({ ...filters, trialTier, days }),
      }),
    grantDiscount: (id: string, discountPercent: number) =>
      request(`/admin/businesses/${id}/discount`, { method: "PUT", body: JSON.stringify({ discountPercent }) }),
    grantTrialOffer: (id: string, tier: "GROWTH" | "PREMIUM", days: number) =>
      request(`/admin/businesses/${id}/trial-offer`, { method: "PUT", body: JSON.stringify({ tier, days }) }),
    approveMadeInKenya: (id: string) => request(`/admin/businesses/${id}/approve-made-in-kenya`, { method: "PUT" }),
    rejectMadeInKenya: (id: string, reason?: string) =>
      request(`/admin/businesses/${id}/reject-made-in-kenya`, { method: "PUT", body: JSON.stringify({ reason }) }),
  },
  reviews: {
    delete: (id: string) => request(`/admin/reviews/${id}`, { method: "DELETE" }),
  },
  users: {
    setReviewSuspension: (id: string, suspended: boolean) =>
      request(`/admin/users/${id}/review-suspension`, { method: "PUT", body: JSON.stringify({ suspended }) }),
  },
  moderation: {
    list: () => request<ModerationItem[]>("/admin/moderation-queue"),
    resolve: (id: string, action: "approve" | "reject") =>
      request(`/admin/moderation-queue/${id}/resolve`, { method: "PUT", body: JSON.stringify({ action }) }),
  },
  email: {
    listTemplates: () => request<EmailTemplate[]>("/admin/email-templates"),
    getTemplate: (id: string) => request<EmailTemplate>(`/admin/email-templates/${id}`),
    createTemplate: (dto: { name: string; subject: string; body: string }) =>
      request<EmailTemplate>("/admin/email-templates", { method: "POST", body: JSON.stringify(dto) }),
    updateTemplate: (id: string, dto: Partial<{ name: string; subject: string; body: string }>) =>
      request<EmailTemplate>(`/admin/email-templates/${id}`, { method: "PUT", body: JSON.stringify(dto) }),
    deleteTemplate: (id: string) => request(`/admin/email-templates/${id}`, { method: "DELETE" }),
    preview: (subject: string, body: string, filters: BusinessFilters) =>
      request<{ matchCount: number; usingSampleData: boolean; subject: string; body: string; sampleBusiness: string }>(
        "/admin/email-templates/preview",
        { method: "POST", body: JSON.stringify({ subject, body, filters }) },
      ),
    send: (dto: { templateId?: string; subject?: string; body?: string; filters: BusinessFilters }) =>
      request<{ queued: number; totalMatched: number }>("/admin/email-templates/send", {
        method: "POST",
        body: JSON.stringify(dto),
      }),
    sendManual: (dto: { templateId?: string; subject?: string; body?: string; emails: string[] }) =>
      request<{ queued: number }>("/admin/email-templates/send-manual", {
        method: "POST",
        body: JSON.stringify(dto),
      }),
    sendHistory: (filters: { templateName?: string; from?: string; to?: string; limit?: number; offset?: number } = {}) =>
      request<{ results: EmailSendLog[]; total: number }>(`/admin/email-sends${toQueryString(filters as Record<string, unknown>)}`),
    sendHistoryTemplateNames: () => request<string[]>("/admin/email-sends/template-names"),
  },
  transactions: {
    list: (filters: TransactionFilters) =>
      request<{ total: number; successTotalAmount: number; results: Transaction[] }>(
        `/admin/transactions${toQueryString(filters as Record<string, unknown>)}`,
      ),
    recheck: (id: string) =>
      request<{ resultCode: string; resultDesc: string } | { skipped: string }>(`/admin/transactions/${id}/recheck`, {
        method: "PUT",
      }),
  },
  tierConfigs: {
    list: () => request<Record<string, TierLimit>>("/admin/tier-configs"),
    update: (tier: string, dto: Partial<TierLimit>) =>
      request<TierLimit>(`/admin/tier-configs/${tier}`, { method: "PUT", body: JSON.stringify(dto) }),
  },
  config: {
    categories: {
      list: () => request<AdminCategory[]>("/admin/categories"),
      create: (dto: { name: string; description?: string }) =>
        request<AdminCategory>("/admin/categories", { method: "POST", body: JSON.stringify(dto) }),
      update: (id: string, dto: { name?: string; description?: string }) =>
        request<AdminCategory>(`/admin/categories/${id}`, { method: "PUT", body: JSON.stringify(dto) }),
      remove: (id: string) => request(`/admin/categories/${id}`, { method: "DELETE" }),
    },
    neighborhoods: {
      list: () => request<AdminNeighborhood[]>("/admin/neighborhoods"),
      create: (dto: { name: string; city?: string; description?: string }) =>
        request<AdminNeighborhood>("/admin/neighborhoods", { method: "POST", body: JSON.stringify(dto) }),
      update: (id: string, dto: { name?: string; city?: string; description?: string; isHidden?: boolean }) =>
        request<AdminNeighborhood>(`/admin/neighborhoods/${id}`, { method: "PUT", body: JSON.stringify(dto) }),
      remove: (id: string) => request(`/admin/neighborhoods/${id}`, { method: "DELETE" }),
    },
    quickFilterGroups: {
      list: () => request<AdminQuickFilterGroup[]>("/admin/quick-filter-groups"),
      create: (dto: { label: string; icon?: string; sortOrder?: number; categoryIds?: string[] }) =>
        request<AdminQuickFilterGroup>("/admin/quick-filter-groups", { method: "POST", body: JSON.stringify(dto) }),
      update: (id: string, dto: { label?: string; icon?: string; sortOrder?: number; categoryIds?: string[] }) =>
        request<AdminQuickFilterGroup>(`/admin/quick-filter-groups/${id}`, { method: "PUT", body: JSON.stringify(dto) }),
      remove: (id: string) => request(`/admin/quick-filter-groups/${id}`, { method: "DELETE" }),
      mapCategories: (id: string, categoryIds: string[]) =>
        request<AdminQuickFilterGroup>(`/admin/quick-filter-groups/${id}/categories`, {
          method: "PUT",
          body: JSON.stringify({ categoryIds }),
        }),
    },
    settings: {
      getMaxCategories: () => request<MaxCategoriesSetting>("/admin/settings/max-categories"),
      setMaxCategories: (maxCategories: number) =>
        request<MaxCategoriesSetting>("/admin/settings/max-categories", {
          method: "PUT",
          body: JSON.stringify({ maxCategories }),
        }),
      getGoLiveReminders: () => request<GoLiveReminderSettings>("/admin/settings/go-live-reminders"),
      setGoLiveReminders: (dto: GoLiveReminderSettings) =>
        request<GoLiveReminderSettings>("/admin/settings/go-live-reminders", {
          method: "PUT",
          body: JSON.stringify(dto),
        }),
    },
  },
};
