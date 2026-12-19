export type PropertyType = 'OTT' | 'CTV' | 'Web' | 'App';
export type Platform = 'Android' | 'iOS' | 'Web' | 'CTV/Smart TV';
export type MediaType = 'Display' | 'Video';
export type Environment = 'App' | 'OTT' | 'CTV' | 'Web/mWeb';
export type Geography = 'National' | 'Top 8 metros' | string;
export type Confidence = 'High' | 'Medium' | 'Low';
export type EstimateStatus = 'known' | 'estimated';

export interface FieldMeta {
  status: EstimateStatus;
  method: string;
  confidence: Confidence;
  source?: string;
}

export interface AudienceSplit {
  label: string;
  pct: number;
  users: number;
}

export interface Property {
  id: string;
  name: string;
  canonicalName: string;
  type: PropertyType;
  cpmInr: number;
  floorCpmInr: number;
  monthlyUsers: number;
  platforms: Platform[];
  mediaTypes: MediaType[];
  environment: Environment;
  geography: Geography[];
  contentCategories: string[];
  languages: string[];
  genderSplit: { male: number; female: number; unknown: number };
  ageBands: { band: string; pct: number }[];
  income: { band: string; pct: number }[];
  affinities: string[];
  metroReachShare: number; // share of monthlyUsers in top 8 metros
  metroShares: { metro: string; share: number }[]; // share of total users
  qualityFlags: string[];
  excluded?: boolean;
  excludeReason?: string;
  mergedFrom?: string[];
  sourceName: string;
  sourceUrl: string;
  notes: string;
  meta: {
    platforms: FieldMeta;
    mediaTypes: FieldMeta;
    environment: FieldMeta;
    geography: FieldMeta;
    contentCategories: FieldMeta;
    languages: FieldMeta;
    cpm: FieldMeta;
    floorCpm: FieldMeta;
    monthlyUsers: FieldMeta;
    gender: FieldMeta;
    age: FieldMeta;
    income: FieldMeta;
    affinities: FieldMeta;
    metroReach: FieldMeta;
  };
}

export const TOP_8_METROS = ['Mumbai','Delhi NCR','Bengaluru','Hyderabad','Chennai','Kolkata','Pune','Ahmedabad'] as const;
export const LANGUAGES = ['Hindi','English','Tamil','Telugu','Kannada','Malayalam','Bengali','Marathi','Gujarati','Punjabi','Odia'] as const;
export const CONTENT_CATEGORIES = ['Sports','News','Kids','Entertainment','Music','Regional','Finance','Lifestyle','Gaming','Education','Shopping','Utilities'] as const;
export const AGE_BANDS = ['18-24','25-34','35-44','45-54','55+'] as const;
export const INCOME_BANDS = ['Premium (₹1,00,000+)','Upper-Middle (₹60,000-99,999)','Middle (₹30,000-59,999)','Lower-Middle (₹15,000-29,999)','Value (under ₹15,000)'] as const;
export const AFFINITIES = ['Cricket fans','Movie buffs','Auto intenders','Young parents','News followers','Business & finance','Food & dining','Fashion & beauty','Tech enthusiasts','Fitness & wellness','Gamers','Music lovers','Travel seekers','Value shoppers'] as const;
