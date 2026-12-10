export interface CarBrandEntry {
  brand: string;
  aliases: string[];
  models: string[];
}

export const CAR_CATALOG: CarBrandEntry[] = [
  {
    brand: 'Maruti Suzuki',
    aliases: ['maruti', 'suzuki', 'marutisuzuki'],
    models: [
      'Swift',
      'Baleno',
      'Dzire',
      'Brezza',
      'Ertiga',
      'Wagon R',
      'Alto K10',
      'Fronx',
      'Grand Vitara',
      'Jimny',
    ],
  },
  {
    brand: 'Tata Motors',
    aliases: ['tata', 'tatamotors'],
    models: [
      'Nexon',
      'Punch',
      'Harrier',
      'Safari',
      'Tiago',
      'Tigor',
      'Altroz',
      'Curvv',
      'Hexa',
      'Zest',
    ],
  },
  {
    brand: 'Mahindra',
    aliases: [],
    models: [
      'Scorpio',
      'Scorpio-N',
      'Thar',
      'Thar Roxx',
      'XUV 3XO',
      'XUV700',
      'XUV500',
      'Bolero',
      'Bolero Neo',
      'XUV400',
    ],
  },
  {
    brand: 'Hyundai',
    aliases: [],
    models: [
      'Creta',
      'Venue',
      'Verna',
      'i20',
      'Grand i10 Nios',
      'Exter',
      'Alcazar',
      'Tucson',
      'Aura',
      'Santro',
    ],
  },
  {
    brand: 'Kia',
    aliases: [],
    models: [
      'Seltos',
      'Sonet',
      'Carens',
      'Carnival',
      'EV6',
      'EV9',
      'Syros',
      'Carens Clavis',
      'Sportage',
      'Rio',
    ],
  },
  {
    brand: 'Toyota',
    aliases: [],
    models: [
      'Fortuner',
      'Innova Crysta',
      'Innova Hycross',
      'Glanza',
      'Urban Cruiser Hyryder',
      'Urban Cruiser Taisor',
      'Hilux',
      'Camry',
      'Rumion',
      'Land Cruiser',
    ],
  },
  {
    brand: 'Honda',
    aliases: [],
    models: [
      'City',
      'Amaze',
      'Elevate',
      'Jazz',
      'WR-V',
      'BR-V',
      'Civic',
      'Accord',
      'Brio',
      'CR-V',
    ],
  },
  {
    brand: 'MG Motor',
    aliases: ['mg', 'mgmotor'],
    models: [
      'Hector',
      'Hector Plus',
      'Astor',
      'Gloster',
      'Comet EV',
      'ZS EV',
      'Windsor EV',
      'M9',
      'Marvel R',
      'MG 4 EV',
    ],
  },
  {
    brand: 'Renault',
    aliases: [],
    models: [
      'Kwid',
      'Kiger',
      'Triber',
      'Duster',
      'Captur',
      'Lodgy',
      'Scala',
      'Fluence',
      'Koleos',
      'Pulse',
    ],
  },
  {
    brand: 'Nissan',
    aliases: [],
    models: [
      'Magnite',
      'X-Trail',
      'Kicks',
      'Sunny',
      'Micra',
      'Terrano',
      'Teana',
      'Evalia',
      'GT-R',
      'Patrol',
    ],
  },
  {
    brand: 'Volkswagen',
    aliases: ['vw'],
    models: [
      'Polo',
      'Virtus',
      'Taigun',
      'Tiguan',
      'Vento',
      'T-Roc',
      'Ameo',
      'Passat',
      'Jetta',
      'Beetle',
    ],
  },
  {
    brand: 'Skoda',
    aliases: [],
    models: [
      'Slavia',
      'Kushaq',
      'Kylaq',
      'Kodiaq',
      'Octavia',
      'Superb',
      'Rapid',
      'Fabia',
      'Laura',
      'Yeti',
    ],
  },
  {
    brand: 'Citroen',
    aliases: [],
    models: [
      'C3',
      'C3 Aircross',
      'Basalt',
      'C5 Aircross',
      'eC3',
      'C4',
      'C4 Cactus',
      'C4 Picasso',
      'C5',
      'C6',
    ],
  },
  {
    brand: 'Jeep',
    aliases: [],
    models: [
      'Compass',
      'Meridian',
      'Wrangler',
      'Grand Cherokee',
      'Renegade',
      'Cherokee',
      'Commander',
      'Avenger',
      'Gladiator',
      'Grand Wagoneer',
    ],
  },
  {
    brand: 'BYD',
    aliases: [],
    models: [
      'Atto 3',
      'Seal',
      'e6',
      'Sealion 7',
      'Dolphin',
      'Han',
      'Tang',
      'Yuan Plus',
      'Qin Plus',
      'Song Plus',
    ],
  },
  {
    brand: 'Isuzu',
    aliases: [],
    models: [
      'D-Max',
      'V-Cross',
      'MU-X',
      'S-CAB',
      'Hi-Lander',
      'D-Max S-CAB Z',
      'D-Max Regular Cab',
      'D-Max Space Cab',
      'D-Max Crew Cab',
      'MU-7',
    ],
  },
  {
    brand: 'Force Motors',
    aliases: ['force', 'forcemotors'],
    models: [
      'Gurkha',
      'Gurkha 5-Door',
      'Trax Cruiser',
      'Urbania',
      'Traveller',
      'Citiline',
      'Traveller School Bus',
      'Traveller Ambulance',
      'Trax Toofan',
      'Trax Judo',
    ],
  },
  {
    brand: 'VinFast',
    aliases: [],
    models: [
      'VF 6',
      'VF 7',
      'VF 3',
      'VF 5',
      'VF 8',
      'VF 9',
      'VF e34',
      'Limo Green',
      'VF Wild',
      'VF 9 Plus',
    ],
  },
  {
    brand: 'Tesla',
    aliases: [],
    models: [
      'Model Y',
      'Model 3',
      'Model S',
      'Model X',
      'Cybertruck',
      'Roadster',
      'Model Y Performance',
      'Model 3 Performance',
      'Model S Plaid',
      'Model X Plaid',
    ],
  },
  {
    brand: 'Mercedes-Benz',
    aliases: ['mercedes', 'benz', 'mercedesbenz'],
    models: [
      'A-Class',
      'C-Class',
      'E-Class',
      'S-Class',
      'GLA',
      'GLB',
      'GLC',
      'GLE',
      'GLS',
      'G-Class',
    ],
  },
  {
    brand: 'BMW',
    aliases: [],
    models: [
      '2 Series',
      '3 Series',
      '5 Series',
      '7 Series',
      'X1',
      'X3',
      'X5',
      'X6',
      'X7',
      'M4',
    ],
  },
  {
    brand: 'Audi',
    aliases: [],
    models: ['A3', 'A4', 'A6', 'A8', 'Q3', 'Q5', 'Q7', 'Q8', 'e-tron', 'RS Q8'],
  },
  {
    brand: 'Land Rover / Range Rover',
    aliases: ['land rover', 'landrover', 'range rover', 'rangerover'],
    models: [
      'Range Rover',
      'Range Rover Sport',
      'Range Rover Velar',
      'Range Rover Evoque',
      'Defender 90',
      'Defender 110',
      'Defender 130',
      'Discovery',
      'Discovery Sport',
      'Range Rover SV',
    ],
  },
  {
    brand: 'Volvo',
    aliases: [],
    models: ['XC40', 'XC60', 'XC90', 'EX30', 'EX40', 'EX90', 'S90', 'V40', 'S60', 'V90'],
  },
  {
    brand: 'Lexus',
    aliases: [],
    models: ['ES', 'LS', 'NX', 'RX', 'LX', 'LM', 'LC', 'UX', 'IS', 'GX'],
  },
  {
    brand: 'MINI',
    aliases: [],
    models: [
      'Cooper',
      'Cooper S',
      'Countryman',
      'Countryman Electric',
      'Convertible',
      'Clubman',
      'John Cooper Works',
      'Cooper SE',
      'Paceman',
      'Coupe',
    ],
  },
  {
    brand: 'Porsche',
    aliases: [],
    models: [
      '911',
      'Cayenne',
      'Macan',
      'Panamera',
      'Taycan',
      '718 Cayman',
      '718 Boxster',
      'Macan Electric',
      'Cayenne Coupe',
      '911 GT3',
    ],
  },
];

export const UNKNOWN_BRAND_ERROR =
  "We couldn't find this car brand. Please check and retry.";
export const UNKNOWN_MODEL_ERROR =
  "This model doesn't match the selected brand. Please retry.";

export function normalizeCarToken(value: string): string {
  return value.toLowerCase().replace(/[\s/-]+/g, '').trim();
}

export function resolveBrand(input: string): CarBrandEntry | null {
  const norm = normalizeCarToken(input);
  if (!norm) return null;

  for (const entry of CAR_CATALOG) {
    if (normalizeCarToken(entry.brand) === norm) {
      return entry;
    }
    if (entry.aliases.some((alias) => normalizeCarToken(alias) === norm)) {
      return entry;
    }
  }
  return null;
}

export function findBrandSuggestions(query: string): CarBrandEntry[] {
  const norm = normalizeCarToken(query);
  if (!norm) return CAR_CATALOG;

  return CAR_CATALOG.filter((entry) => {
    if (normalizeCarToken(entry.brand).includes(norm)) return true;
    return entry.aliases.some((alias) => normalizeCarToken(alias).includes(norm));
  });
}

export function resolveModel(
  brandEntry: CarBrandEntry | null,
  modelInput: string
): string | null {
  if (!brandEntry) return null;
  const norm = normalizeCarToken(modelInput);
  if (!norm) return null;

  return brandEntry.models.find((m) => normalizeCarToken(m) === norm) ?? null;
}

export function findModelSuggestions(
  brandEntry: CarBrandEntry | null,
  query: string
): string[] {
  if (!brandEntry) return [];
  const norm = normalizeCarToken(query);
  if (!norm) return brandEntry.models;

  return brandEntry.models.filter((m) => normalizeCarToken(m).includes(norm));
}

export function validateAndFormatRegistration(raw: string): {
  valid: boolean;
  formatted: string;
  error?: string;
} {
  const collapsed = raw.replace(/\s+/g, '').toUpperCase();
  if (!collapsed) {
    return {
      valid: false,
      formatted: '',
      error: 'Please enter a valid registration number (e.g. MH 10 AB 1234 or 22 BH 1234 AA).',
    };
  }

  const standardStatePattern = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}$/;
  const bhSeriesPattern = /^\d{2}BH\d{4}[A-Z]{1,2}$/;

  if (!standardStatePattern.test(collapsed) && !bhSeriesPattern.test(collapsed)) {
    return {
      valid: false,
      formatted: collapsed,
      error: 'Please enter a valid registration number (e.g. MH 10 AB 1234 or 22 BH 1234 AA).',
    };
  }

  // Format cleanly in capitals preserving single spaces if typed, or normalized spacing
  const formatted = raw.trim().replace(/\s+/g, ' ').toUpperCase();
  return {
    valid: true,
    formatted,
  };
}
