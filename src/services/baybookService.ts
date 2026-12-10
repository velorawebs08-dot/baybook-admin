import type { User as AuthUser } from '@supabase/supabase-js';
import { formatINR, SITE_DATA } from '../siteData';
import {
  ActiveHold,
  BayId,
  BayMetadata,
  BaySlotState,
  BayStatus,
  BookingRawStatus,
  BookingRecord,
  BookingStatusStage,
  CancellationReasonCode,
  Car,
  ServiceId,
  ServiceOption,
  TimeSlotDefinition,
  TimeSlotOption,
  UserProfile,
} from '../types';
import { getSupabaseClient } from './supabaseClient';

export interface CatalogData {
  services: ServiceOption[];
  bays: BayMetadata[];
  timeSlots: TimeSlotDefinition[];
}

export const CANCELLATION_REASONS: Array<{
  code: CancellationReasonCode;
  label: string;
}> = [
  { code: 'change_of_plan', label: 'Change of plan' },
  { code: 'time_not_suitable', label: 'Time not suitable' },
  { code: 'car_not_available', label: 'Car not available' },
  { code: 'booked_elsewhere', label: 'Booked elsewhere' },
  { code: 'price', label: 'Price' },
  { code: 'other', label: 'Other' },
];

export function getGreetingByTime(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateDisplay(dateISO: string): string {
  if (!dateISO || !dateISO.includes('-')) return dateISO;
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const todayISO = formatDateISO(new Date());
  const tomorrowDt = new Date();
  tomorrowDt.setDate(tomorrowDt.getDate() + 1);
  const tomorrowISO = formatDateISO(tomorrowDt);

  const short = dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  if (dateISO === todayISO) {
    return `Today, ${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  }
  if (dateISO === tomorrowISO) {
    return `Tomorrow, ${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  }
  return short;
}

export function normalizeTime24(rawTime: string): string {
  const trimmed = String(rawTime || '').trim();
  const parts = trimmed.split(':');
  if (parts.length >= 2) {
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
  }
  return trimmed.slice(0, 5);
}

export function formatTimeHHMMSS(rawTime: string): string {
  const clean = normalizeTime24(rawTime);
  if (/^\d{2}:\d{2}$/.test(clean)) {
    return `${clean}:00`;
  }
  return `${clean.slice(0, 5)}:00`;
}

export function formatTime12(time24: string): string {
  const clean = normalizeTime24(time24);
  const [hStr, mStr] = clean.split(':');
  let h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${period}`;
}

export function computeReportingWindow(time24: string): {
  reportStart: string;
  reportEnd: string;
} {
  const clean = normalizeTime24(time24);
  const [h, m] = clean.split(':').map(Number);
  const slotTotalMins = h * 60 + m;
  const startMins = slotTotalMins - SITE_DATA.reportWindowStartMins;
  const endMins = slotTotalMins - SITE_DATA.reportWindowEndMins;

  const fmt = (mins: number) => {
    const normalized = ((mins % 1440) + 1440) % 1440;
    const hh = Math.floor(normalized / 60);
    const mm = normalized % 60;
    return formatTime12(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
  };

  return {
    reportStart: fmt(startMins),
    reportEnd: fmt(endMins),
  };
}

export function isSlotInPast(dateISO: string, time24: string): boolean {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = normalizeTime24(time24).split(':').map(Number);
  const slotDate = new Date(y, m - 1, d, hh, mm, 0, 0);
  // Require at least 10 mins lead time so reporting window makes sense
  return slotDate.getTime() <= Date.now() + 10 * 60 * 1000;
}

export function isDateBeforeToday(dateISO: string): boolean {
  return dateISO < formatDateISO(new Date());
}

export function getUpcomingDates(days = 7): Array<{
  dateISO: string;
  dayName: string;
  dayNum: string;
  monthLabel: string;
  isToday: boolean;
}> {
  const list = [];
  const base = new Date();
  for (let i = 0; i < days; i++) {
    const dt = new Date(base);
    dt.setDate(base.getDate() + i);
    list.push({
      dateISO: formatDateISO(dt),
      dayName: i === 0 ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(dt.getDate()),
      monthLabel: dt.toLocaleDateString('en-US', { month: 'short' }),
      isToday: i === 0,
    });
  }
  return list;
}

export function validateAndFormatIndianMobile(raw: string): {
  valid: boolean;
  formatted?: string;
  error?: string;
} {
  let digits = raw.replace(/[\s\-().+]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (!/^\d{10}$/.test(digits)) {
    return {
      valid: false,
      error: 'Please enter a valid 10-digit Indian mobile number.',
    };
  }

  return {
    valid: true,
    formatted: `+91${digits}`,
  };
}

export function formatMobileForDisplay(mobile: string | null): string {
  if (!mobile) return '';
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    const local = digits.slice(2);
    return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
  }
  return mobile;
}

export function extractMobileInputDigits(mobile: string | null): string {
  if (!mobile) return '';
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(-10);
}

// --- Error Translation ---

function mapAuthErrorMessage(err: { message?: string; status?: number }, mode?: 'new' | 'returning'): string {
  const msg = err.message || 'Unable to complete authentication.';
  const lower = msg.toLowerCase();

  if (
    mode === 'returning' &&
    (lower.includes('signups not allowed') ||
      lower.includes('user not found') ||
      lower.includes('no user') ||
      lower.includes('not registered'))
  ) {
    return 'No account matches that email yet. Switch to New visitor to register in seconds.';
  }

  if (lower.includes('rate limit') || lower.includes('security purposes') || err.status === 429) {
    return 'Please wait a few seconds before requesting another verification code.';
  }

  if (lower.includes('invalid') && lower.includes('email')) {
    return 'Please enter a valid email address.';
  }

  if (lower.includes('expired') || lower.includes('invalid') || lower.includes('token')) {
    return 'That code is invalid or expired. Please check the 6 digits or resend a new code.';
  }

  return msg;
}

// --- Supabase Auth ---

export async function sendEmailOtp(params: {
  mode: 'new' | 'returning';
  email: string;
  fullName?: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const cleanEmail = params.email.trim().toLowerCase();

  const { error } =
    params.mode === 'new'
      ? await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            shouldCreateUser: true,
            data: {
              full_name: (params.fullName || '').trim(),
            },
          },
        })
      : await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            shouldCreateUser: false,
          },
        });

  if (error) {
    throw new Error(mapAuthErrorMessage(error, params.mode));
  }
}

export async function verifyEmailOtp(params: {
  email: string;
  token: string;
}): Promise<AuthUser> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: params.email.trim().toLowerCase(),
    token: params.token.trim(),
    type: 'email',
  });

  if (error || !data.user) {
    throw new Error(
      error
        ? mapAuthErrorMessage(error)
        : 'Unable to verify that code. Please try again.'
    );
  }

  return data.user;
}

export async function logoutUser(): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

// --- Profile & Cars ---

function mapCarRow(row: Record<string, unknown>): Car {
  return {
    id: String(row.id ?? ''),
    brand: String(row.brand ?? ''),
    model: String(row.model ?? ''),
    registrationNumber: String(row.reg_number ?? row.registration_number ?? ''),
    needsVerification: Boolean(row.needs_verification),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function loadUserProfile(authUser: AuthUser): Promise<UserProfile> {
  const supabase = getSupabaseClient();

  const [profileRes, carsRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, mobile, whatsapp_consent, created_at')
      .eq('id', authUser.id)
      .maybeSingle(),
    supabase
      .from('cars')
      .select('id, brand, model, reg_number, needs_verification, created_at')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false }),
  ]);

  if (profileRes.error) {
    throw new Error(profileRes.error.message);
  }
  if (carsRes.error) {
    throw new Error(carsRes.error.message);
  }

  const profileRow = profileRes.data as Record<string, unknown> | null;
  const metadataName =
    typeof authUser.user_metadata?.full_name === 'string'
      ? authUser.user_metadata.full_name
      : '';
  const email = authUser.email ?? '';
  const rawFullName =
    (typeof profileRow?.full_name === 'string' && profileRow.full_name.trim()) ||
    metadataName.trim() ||
    email.split('@')[0] ||
    'Guest';

  const firstName = rawFullName.split(/\s+/)[0] || 'Guest';

  return {
    id: authUser.id,
    fullName: rawFullName,
    firstName,
    email,
    mobile:
      typeof profileRow?.mobile === 'string' && profileRow.mobile.trim()
        ? profileRow.mobile.trim()
        : null,
    whatsappConsent: Boolean(profileRow?.whatsapp_consent),
    cars: Array.isArray(carsRes.data) ? carsRes.data.map(mapCarRow) : [],
    createdAt: String(
      profileRow?.created_at ?? authUser.created_at ?? new Date().toISOString()
    ),
  };
}

export async function updateProfile(
  userId: string,
  updates: {
    fullName?: string;
    mobile?: string | null;
    whatsappConsent?: boolean;
  }
): Promise<{
  fullName: string;
  firstName: string;
  mobile: string | null;
  whatsappConsent: boolean;
}> {
  const supabase = getSupabaseClient();
  const payload: {
    full_name?: string;
    mobile?: string | null;
    whatsapp_consent?: boolean;
  } = {};

  if (updates.fullName !== undefined) {
    payload.full_name = updates.fullName.trim();
  }
  if (updates.mobile !== undefined) {
    payload.mobile = updates.mobile;
  }
  if (updates.whatsappConsent !== undefined) {
    payload.whatsapp_consent = updates.whatsappConsent;
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('full_name, mobile, whatsapp_consent')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const fullName = String(data.full_name ?? updates.fullName ?? 'Guest').trim() || 'Guest';
  return {
    fullName,
    firstName: fullName.split(/\s+/)[0] || 'Guest',
    mobile:
      typeof data.mobile === 'string' && data.mobile.trim()
        ? data.mobile.trim()
        : null,
    whatsappConsent: Boolean(data.whatsapp_consent),
  };
}

export async function addCarToUser(carInput: {
  brand: string;
  model: string;
  registrationNumber: string;
  needsVerification?: boolean;
}): Promise<Car> {
  const supabase = getSupabaseClient();
  const regNumber = carInput.registrationNumber
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();

  const { data, error } = await supabase
    .from('cars')
    .insert({
      brand: carInput.brand.trim(),
      model: carInput.model.trim(),
      reg_number: regNumber,
      needs_verification: Boolean(carInput.needsVerification),
    })
    .select('id, brand, model, reg_number, needs_verification, created_at')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapCarRow(data as Record<string, unknown>);
}

export async function removeCarFromUser(carId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('cars').delete().eq('id', carId);

  if (error) {
    const msg = error.message.toLowerCase();
    if (
      error.code === '23503' ||
      msg.includes('foreign key') ||
      msg.includes('constraint') ||
      msg.includes('bookings')
    ) {
      throw new Error(
        'This vehicle cannot be removed because it has existing or past bookings.'
      );
    }
    throw new Error(error.message);
  }
}

// --- Catalog (services, bays, time_slots) ---

export function getFallbackCatalog(): CatalogData {
  return {
    services: SITE_DATA.services,
    bays: SITE_DATA.bays,
    timeSlots: SITE_DATA.dailyTimeSlots.map((time24) => ({
      time24,
      rawTime: time24,
      timeDisplay: formatTime12(time24),
    })),
  };
}

export async function fetchCatalog(): Promise<CatalogData> {
  const supabase = getSupabaseClient();
  const fallback = getFallbackCatalog();

  const [servicesRes, baysRes, slotsRes] = await Promise.all([
    supabase.from('services').select('*'),
    supabase.from('bays').select('*'),
    supabase.from('time_slots').select('*'),
  ]);

  if (servicesRes.error) {
    throw new Error(servicesRes.error.message);
  }
  if (baysRes.error) {
    throw new Error(baysRes.error.message);
  }
  if (slotsRes.error) {
    throw new Error(slotsRes.error.message);
  }

  const serviceRows = (servicesRes.data ?? []) as Array<Record<string, unknown>>;
  const services: ServiceOption[] =
    serviceRows.length > 0
      ? serviceRows
          .slice()
          .sort((a, b) => {
            const ao = Number(a.sort_order ?? a.display_order ?? 99);
            const bo = Number(b.sort_order ?? b.display_order ?? 99);
            if (!Number.isNaN(ao) && !Number.isNaN(bo) && ao !== bo) return ao - bo;
            const order: ServiceId[] = ['general', 'repair', 'washing', 'ac'];
            return (
              order.indexOf(String(a.id) as ServiceId) -
              order.indexOf(String(b.id) as ServiceId)
            );
          })
          .map((row) => {
            const rawId = String(row.id ?? 'general');
            const id = (
              ['general', 'washing', 'ac', 'repair'].includes(rawId) ? rawId : 'general'
            ) as ServiceId;
            const fb = fallback.services.find((s) => s.id === id) ?? fallback.services[0];
            const rawPrice = row.price_inr;
            const priceInr =
              rawPrice === null || rawPrice === undefined || rawPrice === ''
                ? null
                : Number(rawPrice);
            const durationMins = row.duration_mins ?? row.duration_minutes;
            const durationLabel =
              typeof row.duration_label === 'string' && row.duration_label.trim()
                ? row.duration_label.trim()
                : durationMins !== undefined && durationMins !== null
                  ? `${durationMins} min`
                  : fb.durationLabel;

            return {
              id,
              name: String(row.name ?? row.title ?? fb.name),
              subtitle: String(row.subtitle ?? row.description ?? fb.subtitle),
              durationLabel,
              priceInr,
              priceLabel:
                priceInr === null || Number.isNaN(priceInr)
                  ? 'Price after inspection'
                  : formatINR(priceInr),
              highlights: Array.isArray(row.highlights)
                ? (row.highlights as string[])
                : fb.highlights,
            };
          })
      : fallback.services;

  const bayRows = (baysRes.data ?? []) as Array<Record<string, unknown>>;
  const bays: BayMetadata[] =
    bayRows.length > 0
      ? bayRows
          .slice()
          .sort((a, b) => Number(a.sort_order ?? a.id ?? 0) - Number(b.sort_order ?? b.id ?? 0))
          .map((row) => {
            const id = Number(row.id);
            const fb = fallback.bays.find((b) => b.id === id);
            return {
              id,
              code: String(row.code ?? row.bay_code ?? fb?.code ?? `BAY 0${id}`),
              label: String(row.label ?? row.name ?? fb?.label ?? `Bay 0${id}`),
              specialty: String(
                row.specialty ?? row.description ?? fb?.specialty ?? 'Service Bay'
              ),
            };
          })
      : fallback.bays;

  const slotRows = (slotsRes.data ?? []) as Array<Record<string, unknown>>;
  const timeSlots: TimeSlotDefinition[] =
    slotRows.length > 0
      ? slotRows
          .filter((row) => row.is_active !== false && row.active !== false)
          .map((row) => {
            const rawTime = String(
              row.slot_time ?? row.time ?? row.time_24 ?? row.id ?? ''
            ).trim();
            const time24 = normalizeTime24(rawTime);
            const timeDisplay =
              typeof row.label === 'string' && row.label.trim()
                ? row.label.trim()
                : typeof row.display_label === 'string' && row.display_label.trim()
                  ? row.display_label.trim()
                  : formatTime12(time24);
            return {
              time24,
              rawTime: rawTime || time24,
              timeDisplay,
              sortOrder: Number(row.sort_order ?? Number.MAX_SAFE_INTEGER),
            };
          })
          .sort((a, b) =>
            a.sortOrder !== b.sortOrder
              ? a.sortOrder - b.sortOrder
              : a.time24.localeCompare(b.time24)
          )
          .map(({ time24, rawTime, timeDisplay }) => ({
            time24,
            rawTime,
            timeDisplay,
          }))
      : fallback.timeSlots;

  return { services, bays, timeSlots };
}

// --- Bay States & Holds (RPCs) ---

function parseTimestampMs(raw: unknown): number | undefined {
  if (typeof raw === 'number' && !Number.isNaN(raw)) {
    return raw < 1e12 ? raw * 1000 : raw;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    // Treat naive Postgres timestamps (no Z or offset) as UTC
    const hasTz = /(Z|[+-]\d{2}(:?\d{2})?)$/i.test(trimmed);
    const isoCandidate =
      /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(trimmed) && !hasTz
        ? `${trimmed.replace(' ', 'T')}Z`
        : trimmed;
    const ms = new Date(isoCandidate).getTime();
    return Number.isNaN(ms) ? undefined : ms;
  }
  return undefined;
}

function mapRpcBayState(rawState: string | null | undefined, expiresAtMs?: number): BayStatus {
  const s = String(rawState ?? 'free').toLowerCase();
  if (s === 'on_hold' || s === 'hold') {
    if (expiresAtMs && expiresAtMs <= Date.now()) {
      return 'free';
    }
    return 'hold';
  }
  if (s === 'booked') return 'booked';
  if (s === 'in_service') return 'in_service';
  if (s === 'closed') return 'closed';
  return 'free';
}

export async function fetchBayStatesForDate(params: {
  dateISO: string;
  catalog: CatalogData;
  currentUserId?: string;
}): Promise<TimeSlotOption[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_bay_states', {
    p_date: params.dateISO,
  });

  if (error) {
    throw new Error(error.message);
  }

  const rows = Array.isArray(data) ? (data as Array<Record<string, unknown>>) : [];
  const stateMap = new Map<
    string,
    { status: BayStatus; holdExpiresAt?: number; heldByCurrentUser?: boolean }
  >();

  for (const row of rows) {
    const slotTime24 = normalizeTime24(String(row.slot_time ?? row.time ?? ''));
    const bayId = Number(row.bay_id);
    if (!slotTime24 || Number.isNaN(bayId)) continue;

    const validExpiry = parseTimestampMs(row.hold_expires_at);
    const status = mapRpcBayState(row.state as string | undefined, validExpiry);

    const heldByUserField =
      row.held_by_me === true ||
      row.is_mine === true ||
      (typeof row.user_id === 'string' &&
        Boolean(params.currentUserId) &&
        row.user_id === params.currentUserId) ||
      (typeof row.held_by === 'string' &&
        Boolean(params.currentUserId) &&
        row.held_by === params.currentUserId);

    stateMap.set(`${slotTime24}:${bayId}`, {
      status,
      holdExpiresAt: status === 'hold' ? validExpiry : undefined,
      heldByCurrentUser: status === 'hold' ? Boolean(heldByUserField) : false,
    });
  }

  return params.catalog.timeSlots.map((slotDef) => {
    const bays: BaySlotState[] = params.catalog.bays.map((bayMeta) => {
      const found = stateMap.get(`${slotDef.time24}:${bayMeta.id}`);
      if (found) {
        return {
          bayId: bayMeta.id,
          status: found.status,
          holdExpiresAt: found.holdExpiresAt,
          heldByCurrentUser: found.heldByCurrentUser,
        };
      }
      return {
        bayId: bayMeta.id,
        status: 'free',
      };
    });

    const freeCount = bays.filter((b) => b.status === 'free').length;
    return {
      time24: slotDef.time24,
      rawTime: slotDef.rawTime,
      timeDisplay: slotDef.timeDisplay,
      isPast: isSlotInPast(params.dateISO, slotDef.time24),
      freeCount,
      totalBays: params.catalog.bays.length,
      bays,
    };
  });
}

function parseExpiryTimestamp(data: unknown): number {
  const fallback = Date.now() + SITE_DATA.holdDurationMs;
  if (!data) return fallback;

  const target = Array.isArray(data) ? data[0] : data;
  let parsedMs = parseTimestampMs(target);

  if (parsedMs === undefined && typeof target === 'object' && target !== null) {
    const obj = target as Record<string, unknown>;
    const candidateKey = Object.keys(obj).find((k) => k.toLowerCase().includes('expir'));
    const raw =
      obj.hold_expires_at ??
      obj.expires_at ??
      obj.expiry ??
      obj.hold_slot ??
      (candidateKey ? obj[candidateKey] : null);
    parsedMs = parseTimestampMs(raw);
  }

  // A freshly acquired hold cannot already be expired unless clock skew occurred
  if (parsedMs === undefined || parsedMs <= Date.now() + 5000) {
    return fallback;
  }

  return parsedMs;
}

export async function holdSlotRpc(params: {
  bayId: BayId;
  dateISO: string;
  rawTime: string;
  time24: string;
}): Promise<ActiveHold> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('hold_slot', {
    p_bay: params.bayId,
    p_date: params.dateISO,
    p_time: formatTimeHHMMSS(params.rawTime || params.time24),
  });

  if (error) {
    throw new Error(error.message);
  }

  return {
    dateISO: params.dateISO,
    time24: params.time24,
    bayId: params.bayId,
    expiresAt: parseExpiryTimestamp(data),
  };
}

export async function findNextFreeSlot(params: {
  catalog: CatalogData;
  currentUserId?: string;
}): Promise<{
  dateISO: string;
  dateDisplay: string;
  time24: string;
  rawTime: string;
  timeDisplay: string;
  freeCount: number;
  firstFreeBayId: BayId;
} | null> {
  const dates = getUpcomingDates(7);
  for (const d of dates) {
    const slots = await fetchBayStatesForDate({
      dateISO: d.dateISO,
      catalog: params.catalog,
      currentUserId: params.currentUserId,
    });
    for (const slot of slots) {
      if (!slot.isPast && slot.freeCount > 0) {
        const freeBay = slot.bays.find((b) => b.status === 'free');
        if (freeBay) {
          return {
            dateISO: d.dateISO,
            dateDisplay: formatDateDisplay(d.dateISO),
            time24: slot.time24,
            rawTime: slot.rawTime,
            timeDisplay: slot.timeDisplay,
            freeCount: slot.freeCount,
            firstFreeBayId: freeBay.bayId,
          };
        }
      }
    }
  }
  return null;
}

// --- Bookings (read-only table + RPCs) ---

function mapBookingStatus(raw: string | null | undefined): {
  rawStatus: BookingRawStatus;
  stage: BookingStatusStage;
  state: 'active' | 'completed' | 'cancelled';
} {
  const s = String(raw ?? 'booked').toLowerCase() as BookingRawStatus;
  switch (s) {
    case 'cancelled':
      return { rawStatus: 'cancelled', stage: 'Booked', state: 'cancelled' };
    case 'completed':
      return { rawStatus: 'completed', stage: 'Ready', state: 'completed' };
    case 'ready':
      return { rawStatus: 'ready', stage: 'Ready', state: 'active' };
    case 'washing':
      return { rawStatus: 'washing', stage: 'Washing', state: 'active' };
    case 'servicing':
      return { rawStatus: 'servicing', stage: 'Servicing', state: 'active' };
    case 'arrived':
      return { rawStatus: 'arrived', stage: 'Arrived', state: 'active' };
    case 'confirmed':
      return { rawStatus: 'confirmed', stage: 'Booked', state: 'active' };
    case 'booked':
    default:
      return { rawStatus: 'booked', stage: 'Booked', state: 'active' };
  }
}

function mapBookingRow(
  row: Record<string, unknown>,
  user: UserProfile,
  catalog: CatalogData
): BookingRecord {
  const carId = String(row.car_id ?? '');
  const matchedCar = user.cars.find((c) => c.id === carId);
  const carLabel = matchedCar
    ? `${matchedCar.brand} ${matchedCar.model}`
    : typeof row.car_label === 'string'
      ? row.car_label
      : row.car_brand && row.car_model
        ? `${row.car_brand} ${row.car_model}`
        : 'Vehicle';
  const carRegistration = matchedCar
    ? matchedCar.registrationNumber
    : String(row.car_reg_number ?? row.reg_number ?? '');

  const rawServiceId = String(row.service_id ?? 'general') as ServiceId;
  const service =
    catalog.services.find((s) => s.id === rawServiceId) ??
    SITE_DATA.services.find((s) => s.id === rawServiceId) ??
    catalog.services[0];

  const bayId = Number(row.bay_id ?? 1);
  const bayMeta = catalog.bays.find((b) => b.id === bayId);

  const dateISO = String(
    row.booking_date ?? row.slot_date ?? row.date ?? ''
  ).slice(0, 10);
  const rawTime = String(row.slot_time ?? row.booking_time ?? row.time ?? '09:00');
  const time24 = normalizeTime24(rawTime);
  const { reportStart, reportEnd } = computeReportingWindow(time24);
  const { rawStatus, stage, state } = mapBookingStatus(row.status as string | undefined);

  const bookingId = String(row.id ?? '');
  const referenceCode = String(
    row.code ?? row.booking_code ?? (bookingId ? bookingId.slice(0, 8).toUpperCase() : 'BB')
  );

  return {
    id: bookingId,
    referenceCode,
    userId: String(row.user_id ?? user.id),
    userFirstName: user.firstName,
    carId,
    carLabel,
    carRegistration,
    carNeedsVerification: matchedCar?.needsVerification ?? Boolean(row.needs_verification),
    serviceId: service.id,
    serviceName: service.name,
    priceLabel: service.priceLabel,
    durationLabel: service.durationLabel,
    dateISO,
    dateDisplay: formatDateDisplay(dateISO),
    time24,
    rawTime,
    timeDisplay: formatTime12(time24),
    reportStart,
    reportEnd,
    bayId,
    bayCode: bayMeta?.code ?? `BAY 0${bayId}`,
    rawStatus,
    stage,
    state,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    cancelledAt:
      typeof row.cancelled_at === 'string' ? row.cancelled_at : undefined,
  };
}

export async function fetchUserBookings(
  user: UserProfile,
  catalog: CatalogData
): Promise<BookingRecord[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const rows = Array.isArray(data) ? (data as Array<Record<string, unknown>>) : [];
  return rows.map((r) => mapBookingRow(r, user, catalog));
}

export function splitUserBookings(bookings: BookingRecord[]): {
  upcomingBookings: BookingRecord[];
  pastBookings: BookingRecord[];
} {
  const upcomingBookings: BookingRecord[] = [];
  const pastBookings: BookingRecord[] = [];

  for (const b of bookings) {
    if (b.state === 'completed' || b.state === 'cancelled') {
      pastBookings.push(b);
    } else if (
      (b.rawStatus === 'booked' || b.rawStatus === 'confirmed') &&
      isDateBeforeToday(b.dateISO)
    ) {
      pastBookings.push(b);
    } else {
      upcomingBookings.push(b);
    }
  }

  return { upcomingBookings, pastBookings };
}

export async function createBookingRpc(params: {
  user: UserProfile;
  catalog: CatalogData;
  carId: string;
  serviceId: ServiceId;
  bayId: BayId;
  dateISO: string;
  rawTime: string;
  time24: string;
}): Promise<BookingRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('create_booking', {
    p_car: params.carId,
    p_service: params.serviceId,
    p_bay: params.bayId,
    p_date: params.dateISO,
    p_time: formatTimeHHMMSS(params.rawTime || params.time24),
  });

  if (error) {
    throw new Error(error.message);
  }

  const target = Array.isArray(data) ? data[0] : data;
  const returnedId =
    typeof target === 'string'
      ? target
      : typeof target === 'object' && target !== null
        ? String(
            (target as Record<string, unknown>).id ??
              (target as Record<string, unknown>).booking_id ??
              ''
          )
        : '';
  const returnedCode =
    typeof target === 'object' && target !== null
      ? String((target as Record<string, unknown>).code ?? '')
      : '';

  const bookings = await fetchUserBookings(params.user, params.catalog);
  const created =
    bookings.find(
      (b) =>
        (returnedId && b.id === returnedId) ||
        (returnedCode && b.referenceCode === returnedCode)
    ) ??
    bookings.find(
      (b) =>
        b.state === 'active' &&
        b.carId === params.carId &&
        b.bayId === params.bayId &&
        b.dateISO === params.dateISO &&
        b.time24 === params.time24
    ) ??
    bookings[0];

  if (!created) {
    throw new Error('Booking was created, but details could not be loaded. Check My Bookings.');
  }

  return created;
}

export async function cancelBookingRpc(params: {
  bookingId: string;
  reason: CancellationReasonCode;
  note?: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('cancel_booking', {
    p_booking: params.bookingId,
    p_reason: params.reason,
    p_note: params.note?.trim() || null,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function requestHelpRpc(params: {
  bookingId: string;
  message: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('request_help', {
    p_booking: params.bookingId,
    p_message: params.message.trim(),
  });

  if (error) {
    throw new Error(error.message);
  }
}

// --- Live Realtime Subscriptions ---

export function subscribeLiveUpdates(params: {
  userId: string;
  onSlotSignalsChange: () => void;
  onBookingsChange: () => void;
}): () => void {
  const supabase = getSupabaseClient();

  const channel = supabase
    .channel(`baybook-live-${params.userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'slot_signals',
      },
      () => {
        params.onSlotSignalsChange();
      }
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'bookings',
        filter: `user_id=eq.${params.userId}`,
      },
      () => {
        params.onBookingsChange();
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function buildWhatsAppPreviewText(booking: BookingRecord): string {
  return `Hi ${booking.userFirstName}, your ${booking.carLabel} service is confirmed for ${booking.dateDisplay}, ${booking.timeDisplay}. Please report between ${booking.reportStart} and ${booking.reportEnd}.`;
}
