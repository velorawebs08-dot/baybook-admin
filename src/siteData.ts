import { BayMetadata, BookingStatusStage, ServiceOption } from './types';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const SITE_DATA = {
  businessName: 'BayBook',
  atelierName: 'BayBook Service Centre',
  tagline: 'Car Service & Care',
  address: '14 Indiranagar Service Lane, Bengaluru',
  hoursLabel: '09:00 AM – 08:30 PM Daily',
  conciergePhone: '+91 80 4123 8910',
  bayCount: 4,
  holdDurationMs: 5 * 60 * 1000, // 5 minutes
  reportWindowStartMins: 30,
  reportWindowEndMins: 15,
  dailyTimeSlots: ['09:00', '11:00', '13:30', '15:30', '17:30', '19:30'],
  images: {
    logo: 'https://i.postimg.cc/gjndwXs9/image.png',
    welcome:
      'https://i.postimg.cc/HnkyN22L/Gemini-Generated-Image-ifzk1eifzk1eifzk.png',
    login:
      'https://www.image2url.com/r2/default/images/1796703955193-062735a4-8643-4aeb-92c9-2bb0494e2590.png',
    loading:
      'https://i.postimg.cc/3RK4yBzF/Gemini-Generated-Image-qo30z4qo30z4qo30.png',
    home:
      'https://i.postimg.cc/wv0tDNpY/Gemini-Generated-Image-d8jstbd8jstbd8js.png',
    noBookings:
      'https://i.postimg.cc/MHLvF8Hf/Gemini-Generated-Image-py7xxapy7xxapy7x.png',
    confirmed:
      'https://i.postimg.cc/Y2DG9QR0/Gemini-Generated-Image-uhna22uhna22uhna.png',
    carReceived:
      'https://i.postimg.cc/yYJJSWpX/Gemini-Generated-Image-vy4csvy4csvy4csv.png',
    inService:
      'https://i.postimg.cc/mr4hqjL3/Gemini-Generated-Image-h4pbprh4pbprh4pb.png',
    ready:
      'https://i.postimg.cc/yYJJSWpX/Gemini-Generated-Image-vy4csvy4csvy4csv.png',
    thankYou:
      'https://i.postimg.cc/mr4hqjL3/Gemini-Generated-Image-h4pbprh4pbprh4pb.png',
    cancelled:
      'https://i.postimg.cc/Vv2kFBZ2/Gemini-Generated-Image-jl3zegjl3zegjl3z.png',
    help:
      'https://i.postimg.cc/q7pMQ7wQ/Gemini-Generated-Image-chc1zvchc1zvchc1.png',
  },
  bays: [
    {
      id: 1,
      code: 'BAY 01',
      label: 'Bay 01',
      specialty: 'Lift & Diagnostics',
    },
    {
      id: 2,
      code: 'BAY 02',
      label: 'Bay 02',
      specialty: 'Mechanical & Suspension',
    },
    {
      id: 3,
      code: 'BAY 03',
      label: 'Bay 03',
      specialty: 'Washing & Detailing',
    },
    {
      id: 4,
      code: 'BAY 04',
      label: 'Bay 04',
      specialty: 'AC & Electrical Care',
    },
  ] as BayMetadata[],
  services: [
    {
      id: 'general',
      name: 'General Service',
      subtitle: 'Complete multi-point inspection, fluids, and calibration',
      durationLabel: '90 min',
      priceInr: 2999,
      priceLabel: formatINR(2999),
      highlights: ['Synthetic oil & filter renewal', '42-point chassis inspection', 'Brake & fluid balance'],
    },
    {
      id: 'repair',
      name: 'Repair',
      subtitle: 'Targeted mechanical diagnostics and factory-spec restoration',
      durationLabel: '120 min',
      priceInr: null,
      priceLabel: 'Price after inspection',
      highlights: ['Computerised fault analysis', 'Suspension & brake tuning', 'Technician sign-off'],
    },
    {
      id: 'washing',
      name: 'Washing and Detailing',
      subtitle: 'pH-neutral hand wash, clay treatment, and cabin conditioning',
      durationLabel: '90 min',
      priceInr: 699,
      priceLabel: formatINR(699),
      highlights: ['Two-bucket hand wash & dry', 'Interior care & glass seal', 'Wheel & caliper finish'],
    },
    {
      id: 'ac',
      name: 'AC Service',
      subtitle: 'Climate system recharge, antibacterial mist, and airflow check',
      durationLabel: '60 min',
      priceInr: 1499,
      priceLabel: formatINR(1499),
      highlights: ['Refrigerant pressure balance', 'Cabin micro-filter care', 'Airflow freshness check'],
    },
  ] as ServiceOption[],
  bookingStages: [
    'Booked',
    'Arrived',
    'Servicing',
    'Washing',
    'Ready',
  ] as BookingStatusStage[],
};
