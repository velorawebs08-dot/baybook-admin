export type ServiceId = 'general' | 'washing' | 'ac' | 'repair';

export interface ServiceOption {
  id: ServiceId;
  name: string;
  subtitle: string;
  durationLabel: string;
  priceInr: number | null;
  priceLabel: string;
  highlights: string[];
}

export type BayId = number;

export interface BayMetadata {
  id: BayId;
  code: string;
  label: string;
  specialty: string;
}

export type BayStatus = 'free' | 'hold' | 'booked' | 'in_service' | 'closed';

export interface BaySlotState {
  bayId: BayId;
  status: BayStatus;
  holdExpiresAt?: number;
  heldByCurrentUser?: boolean;
  label?: string;
}

export type BookingStatusStage =
  | 'Booked'
  | 'Arrived'
  | 'Servicing'
  | 'Washing'
  | 'Ready';

export type BookingRawStatus =
  | 'booked'
  | 'confirmed'
  | 'arrived'
  | 'servicing'
  | 'washing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type CancellationReasonCode =
  | 'change_of_plan'
  | 'time_not_suitable'
  | 'car_not_available'
  | 'booked_elsewhere'
  | 'price'
  | 'other';

export interface Car {
  id: string;
  brand: string;
  model: string;
  registrationNumber: string;
  needsVerification?: boolean;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  firstName: string;
  email: string;
  mobile: string | null;
  whatsappConsent: boolean;
  cars: Car[];
  createdAt: string;
}

export interface BookingRecord {
  id: string;
  referenceCode: string;
  userId: string;
  userFirstName: string;
  carId: string;
  carLabel: string;
  carRegistration: string;
  carNeedsVerification?: boolean;
  serviceId: ServiceId;
  serviceName: string;
  priceLabel: string;
  durationLabel: string;
  dateISO: string; // YYYY-MM-DD
  dateDisplay: string;
  time24: string; // HH:mm
  rawTime: string; // exact time string from time_slots
  timeDisplay: string;
  reportStart: string;
  reportEnd: string;
  bayId: BayId;
  bayCode: string;
  rawStatus: BookingRawStatus;
  stage: BookingStatusStage;
  state: 'active' | 'completed' | 'cancelled';
  createdAt: string;
  cancelledAt?: string;
}

export interface ActiveHold {
  dateISO: string;
  time24: string;
  bayId: BayId;
  expiresAt: number;
}

export interface TimeSlotDefinition {
  time24: string;
  rawTime: string;
  timeDisplay: string;
}

export interface TimeSlotOption {
  time24: string;
  rawTime: string;
  timeDisplay: string;
  isPast: boolean;
  freeCount: number;
  totalBays: number;
  bays: BaySlotState[];
}
