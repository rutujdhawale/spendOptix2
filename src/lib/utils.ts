import type { Property } from './types';

export function formatUsers(n: number): string {
  if (n >= 10000000) return `${(n / 10000000).toFixed(n % 10000000 === 0 ? 0 : 1)} Cr`;
  if (n >= 100000) return `${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)} L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)} K`;
  return String(n);
}

export function formatInr(n: number): string {
  return `₹${n.toLocaleString('en-IN')}`;
}

export function pct(n: number): string {
  return `${n}%`;
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function uniq<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

export function median(nums: number[]): number {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function average(nums: number[]): number {
  if (!nums.length) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function matchesMultiSelect(selected: string[], values: string[]): boolean {
  if (selected.length === 0) return true;
  return selected.some(s => values.includes(s));
}

export function includesAny(selected: string[], value: string): boolean {
  if (selected.length === 0) return true;
  return selected.includes(value);
}

export type SortKey = 'name' | 'type' | 'cpmInr' | 'floorCpmInr' | 'monthlyUsers' | 'metroReach' | 'female' | 'male' | 'age25' | 'premiumIncome' | 'matchScore';
export type SortDir = 'asc' | 'desc';

export interface Filters {
  platforms: string[];
  mediaTypes: string[];
  environments: string[];
  geographies: string[];
  categories: string[];
  languages: string[];
  floorMin: number;
  floorMax: number;
  affinities: string[];
  genders: string[]; // Male/Female
  ages: string[];
  incomes: string[];
  search: string;
}

export const DEFAULT_FILTERS: Filters = {
  platforms: [],
  mediaTypes: [],
  environments: [],
  geographies: [],
  categories: [],
  languages: [],
  floorMin: 0,
  floorMax: 400,
  affinities: [],
  genders: [],
  ages: [],
  incomes: [],
  search: '',
};

export function applyFilters(items: Property[], f: Filters): Property[] {
  return items.filter(p => {
    if (p.excluded) return false;
    if (f.search) {
      const q = f.search.toLowerCase();
      const hay = [p.name, p.canonicalName, p.type, ...p.languages, ...p.contentCategories, ...p.affinities, p.environment].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (!matchesMultiSelect(f.platforms, p.platforms)) return false;
    if (!matchesMultiSelect(f.mediaTypes, p.mediaTypes)) return false;
    if (f.environments.length) {
      const envOk = f.environments.some(e => {
        if (e === p.environment) return true;
        if (e === 'CTV') return p.type === 'CTV' || p.platforms.includes('CTV/Smart TV');
        if (e === 'OTT') return p.type === 'OTT';
        if (e === 'Web/mWeb') return p.type === 'Web' || p.environment === 'Web/mWeb';
        if (e === 'App') return p.type === 'App' || p.environment === 'App';
        return false;
      });
      if (!envOk) return false;
    }
    // Geography: if Top 8 metros selected, property must have Top 8 metros or National (national serves metros). Named states would match named states.
    if (f.geographies.length) {
      const geoOk = f.geographies.some(g => p.geography.includes(g) || (g === 'Top 8 metros' && p.geography.includes('National')));
      // Also allow National selection to match National
      const natOk = f.geographies.includes('National') && p.geography.includes('National');
      const metroOk = f.geographies.includes('Top 8 metros') && (p.geography.includes('Top 8 metros') || p.geography.includes('National'));
      if (!(geoOk || natOk || metroOk)) return false;
    }
    if (!matchesMultiSelect(f.categories, p.contentCategories)) return false;
    if (!matchesMultiSelect(f.languages, p.languages)) return false;
    if (p.floorCpmInr < f.floorMin || p.floorCpmInr > f.floorMax) return false;
    if (!matchesMultiSelect(f.affinities, p.affinities)) return false;
    // Audience filters: interpret as "property is suitable for this audience segment".
    // Gender: if Female selected, property must have meaningful female share (>=20%). Male similar.
    if (f.genders.length) {
      const genderOk = f.genders.some(g => {
        if (g === 'Female') return p.genderSplit.female >= 20;
        if (g === 'Male') return p.genderSplit.male >= 20;
        return true;
      });
      if (!genderOk) return false;
    }
    // Age: property must have >= 15% in any selected age band (meaningful reach)
    if (f.ages.length) {
      const ageOk = f.ages.some(a => (p.ageBands.find(b => b.band === a)?.pct ?? 0) >= 12);
      if (!ageOk) return false;
    }
    // Income: property must have >= 10% in selected band
    if (f.incomes.length) {
      const incOk = f.incomes.some(i => (p.income.find(b => b.band === i)?.pct ?? 0) >= 8);
      if (!incOk) return false;
    }
    return true;
  });
}

export function sortProperties(items: Property[], key: SortKey, dir: SortDir, f: Filters): Property[] {
  const mul = dir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    const av = sortValue(a, key, f);
    const bv = sortValue(b, key, f);
    if (typeof av === 'string' && typeof bv === 'string') return av.localeCompare(bv) * mul;
    return ((av as number) - (bv as number)) * mul;
  });
}

function sortValue(p: Property, key: SortKey, f: Filters): number | string {
  switch (key) {
    case 'name': return p.name.toLowerCase();
    case 'type': return p.type;
    case 'cpmInr': return p.cpmInr;
    case 'floorCpmInr': return p.floorCpmInr;
    case 'monthlyUsers': return p.monthlyUsers;
    case 'metroReach': return metroReach(p);
    case 'female': return p.genderSplit.female;
    case 'male': return p.genderSplit.male;
    case 'age25': return p.ageBands.find(b => b.band === '25-34')?.pct ?? 0;
    case 'premiumIncome': return p.income.find(b => b.band.startsWith('Premium'))?.pct ?? 0;
    case 'matchScore': return matchScore(p, f);
  }
}

export function metroReach(p: Property): number {
  return Math.round(p.monthlyUsers * p.metroReachShare);
}

export function filteredReach(p: Property, f: Filters): number {
  // Start with metro reach if metro filter active, else total
  const base = f.geographies.includes('Top 8 metros') && !f.geographies.includes('National')
    ? metroReach(p)
    : p.monthlyUsers;
  let factor = 1;
  // apply gender filter proportionally if selected
  if (f.genders.length > 0) {
    let g = 0;
    if (f.genders.includes('Female')) g += p.genderSplit.female;
    if (f.genders.includes('Male')) g += p.genderSplit.male;
    factor *= g / 100;
  }
  // age
  if (f.ages.length > 0) {
    const a = f.ages.reduce((sum, band) => sum + (p.ageBands.find(b => b.band === band)?.pct ?? 0), 0);
    factor *= a / 100;
  }
  // income
  if (f.incomes.length > 0) {
    const i = f.incomes.reduce((sum, band) => sum + (p.income.find(b => b.band === band)?.pct ?? 0), 0);
    factor *= i / 100;
  }
  // if no audience filters, factor stays 1
  return Math.round(base * factor);
}

export function matchScore(p: Property, f: Filters): number {
  // simple relevance score for sorting
  let score = 0;
  if (f.languages.length) score += f.languages.filter(l => p.languages.includes(l)).length * 2;
  if (f.categories.length) score += f.categories.filter(c => p.contentCategories.includes(c)).length * 2;
  if (f.affinities.length) score += f.affinities.filter(a => p.affinities.includes(a)).length;
  if (f.genders.includes('Female')) score += p.genderSplit.female / 20;
  if (f.ages.includes('25-34')) score += (p.ageBands.find(b => b.band === '25-34')?.pct ?? 0) / 10;
  if (f.geographies.includes('Top 8 metros')) score += p.metroReachShare * 10;
  // lower CPM better when under budget
  score += Math.max(0, (300 - p.cpmInr) / 100);
  return score;
}

export function estimateImpressions(budgetInr: number, cpmInr: number): number {
  if (cpmInr <= 0) return 0;
  return Math.round((budgetInr / cpmInr) * 1000);
}

export function estimateReachFromBudget(budgetInr: number, cpmInr: number, frequency = 3): number {
  return Math.round(estimateImpressions(budgetInr, cpmInr) / frequency);
}

export function parseBrief(text: string): Partial<Filters> {
  const t = text.toLowerCase();
  const f: Partial<Filters> = {};
  // genders
  const genders: string[] = [];
  if (/\bwomen|female|girls\b/.test(t)) genders.push('Female');
  if (/\bmen|male|boys\b/.test(t) && !/\bwomen\b/.test(t)) genders.push('Male');
  if (genders.length) f.genders = genders;
  // ages
  const ages: string[] = [];
  if (/18\s*[-–to]+\s*24|18-24/.test(t)) ages.push('18-24');
  if (/25\s*[-–to]+\s*34|25-34|young professionals/.test(t)) ages.push('25-34');
  if (/35\s*[-–to]+\s*44|35-44/.test(t)) ages.push('35-44');
  if (/45\s*[-–to]+\s*54|45-54/.test(t)) ages.push('45-54');
  if (/55\+|55\s*plus|seniors/.test(t)) ages.push('55+');
  if (ages.length) f.ages = ages;
  // metros
  if (/\bmetro|metros|top 8|top cities|mumbai|delhi|bengaluru|bangalore|hyderabad|chennai|kolkata|pune|ahmedabad\b/.test(t)) {
    f.geographies = ['Top 8 metros'];
  }
  // languages
  const langs: string[] = [];
  const langMap: Record<string, string> = { hindi:'Hindi', english:'English', tamil:'Tamil', telugu:'Telugu', kannada:'Kannada', malayalam:'Malayalam', bengali:'Bengali', marathi:'Marathi', gujarati:'Gujarati', punjabi:'Punjabi', odia:'Odia' };
  for (const [k, v] of Object.entries(langMap)) { if (t.includes(k)) langs.push(v); }
  if (langs.length) f.languages = langs;
  // media type
  const media: string[] = [];
  if (/\bvideo\b/.test(t)) media.push('Video');
  if (/\bdisplay|banner\b/.test(t)) media.push('Display');
  if (media.length) f.mediaTypes = media;
  // platform
  const platforms: string[] = [];
  if (/\bandroid\b/.test(t)) platforms.push('Android');
  if (/\bios\b/.test(t)) platforms.push('iOS');
  if (/\bctv|smart tv|connected tv\b/.test(t)) platforms.push('CTV/Smart TV');
  if (/\bweb\b/.test(t) && !/\bweb series\b/.test(t)) platforms.push('Web');
  if (platforms.length) f.platforms = platforms;
  // environment
  const envs: string[] = [];
  if (/\bott\b/.test(t)) envs.push('OTT');
  if (/\bctv|connected tv|smart tv\b/.test(t)) envs.push('CTV');
  if (/\bweb|mweb\b/.test(t)) envs.push('Web/mWeb');
  if (/\bapp\b/.test(t) && !/\bhappy\b/.test(t)) envs.push('App');
  if (envs.length) f.environments = envs;
  // categories
  const cats: string[] = [];
  const catMap: Record<string,string> = { sports:'Sports', news:'News', kids:'Kids', entertainment:'Entertainment', music:'Music', regional:'Regional', finance:'Finance', lifestyle:'Lifestyle', gaming:'Gaming', education:'Education', shopping:'Shopping', utilities:'Utilities', movie:'Movies', movies:'Movies' };
  for (const [k,v] of Object.entries(catMap)) { if (t.includes(k)) cats.push(v); }
  if (cats.length) f.categories = [...new Set(cats)];
  // affinity
  const affs: string[] = [];
  const affMap: Record<string,string> = { cricket:'Cricket fans', movie:'Movie buffs', auto:'Auto intenders', parent:'Young parents', news:'News followers', business:'Business & finance', finance:'Business & finance', food:'Food & dining', fashion:'Fashion & beauty', tech:'Tech enthusiasts', fitness:'Fitness & wellness', gamer:'Gamers', gaming:'Gamers', music:'Music lovers', travel:'Travel seekers', shopper:'Value shoppers' };
  for (const [k,v] of Object.entries(affMap)) { if (t.includes(k)) affs.push(v); }
  if (affs.length) f.affinities = [...new Set(affs)];
  // CPM
  const under = t.match(/under\s*₹?\s*(\d+)/) || t.match(/below\s*₹?\s*(\d+)/) || t.match(/<\s*₹?\s*(\d+)/);
  const above = t.match(/above\s*₹?\s*(\d+)/) || t.match(/>\s*₹?\s*(\d+)/) || t.match(/min\s*₹?\s*(\d+)/);
  if (under) f.floorMax = Number(under[1]);
  if (above) f.floorMin = Number(above[1]);
  // premium signal
  if (/\bpremium\b/.test(t)) {
    // premium video usually means OTT/CTV quality inventory
    if (!f.environments?.length) f.environments = ['OTT','CTV'];
    if (!f.mediaTypes?.length) f.mediaTypes = ['Video'];
  }
  return f;
}

export function csvEscape(v: unknown): string {
  const s = String(v ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportCsv(rows: Property[], f: Filters): string {
  const headers = [
    'Property','Type','CPM (INR)','Floor CPM (INR)','Monthly Users','Metro Reach (Top 8)','Reach in Current Filters',
    'Platforms','Media Types','Environment','Geography','Content Categories','Languages',
    'Male %','Female %','Unknown %','Age 18-24 %','Age 25-34 %','Age 35-44 %','Age 45-54 %','Age 55+ %',
    'Income Premium %','Income Upper-Middle %','Income Middle %','Income Lower-Middle %','Income Value %',
    'Affinities','Quality Flags','Confidence (audience)','Estimation Notes'
  ];
  const lines = [headers.join(',')];
  for (const p of rows) {
    const age = (band: string) => p.ageBands.find(b => b.band === band)?.pct ?? 0;
    const inc = (prefix: string) => p.income.find(b => b.band.startsWith(prefix))?.pct ?? 0;
    const vals = [
      p.name, p.type, p.cpmInr, p.floorCpmInr, p.monthlyUsers, metroReach(p), filteredReach(p,f),
      p.platforms.join(' | '), p.mediaTypes.join(' | '), p.environment, p.geography.join(' | '),
      p.contentCategories.join(' | '), p.languages.join(' | '),
      p.genderSplit.male, p.genderSplit.female, p.genderSplit.unknown,
      age('18-24'), age('25-34'), age('35-44'), age('45-54'), age('55+'),
      inc('Premium'), inc('Upper-Middle'), inc('Middle'), inc('Lower-Middle'), inc('Value'),
      p.affinities.join(' | '), p.qualityFlags.join(' || '), p.meta.gender.confidence, p.notes
    ];
    lines.push(vals.map(csvEscape).join(','));
  }
  return lines.join('\n');
}
