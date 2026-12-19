import { DEFAULT_FILTERS, parseBrief } from './utils';
import type { Filters } from './utils';

const SYSTEM = `You convert an ad-planner brief into JSON filters for an Indian inventory explorer.
Return ONLY valid JSON (no markdown) with these optional keys:
platforms: array of "Android","iOS","Web","CTV/Smart TV"
mediaTypes: array of "Video","Display"
environments: array of "OTT","CTV","Web/mWeb","App"
geographies: array of "Top 8 metros","National"
categories: array of "Sports","News","Kids","Entertainment","Music","Regional","Finance","Lifestyle","Gaming","Education","Shopping","Utilities"
languages: array of "Hindi","English","Tamil","Telugu","Kannada","Malayalam","Bengali","Marathi","Gujarati","Punjabi","Odia"
floorMin: number (INR)
floorMax: number (INR)
affinities: array of "Cricket fans","Movie buffs","Auto intenders","Young parents","News followers","Business & finance","Food & dining","Fashion & beauty","Tech enthusiasts","Fitness & wellness","Gamers","Music lovers","Travel seekers","Value shoppers"
genders: array of "Female","Male"
ages: array of "18-24","25-34","35-44","45-54","55+"
incomes: array of "Premium (₹1,00,000+)","Upper-Middle (₹60,000-99,999)","Middle (₹30,000-59,999)","Lower-Middle (₹15,000-29,999)","Value (under ₹15,000)"
Rules: "premium video" => mediaTypes includes Video and environments includes OTT,CTV. "metros"/top cities => geographies includes "Top 8 metros". "under X CPM" => floorMax X. Only include keys you are confident about.`;

function clean<T>(arr: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(arr)) return [];
  return arr.filter((v): v is T => (allowed as readonly unknown[]).includes(v));
}

const PLATFORMS = ['Android', 'iOS', 'Web', 'CTV/Smart TV'] as const;
const MEDIA = ['Video', 'Display'] as const;
const ENVS = ['OTT', 'CTV', 'Web/mWeb', 'App'] as const;
const GEOS = ['Top 8 metros', 'National'] as const;
const CATS = ['Sports','News','Kids','Entertainment','Music','Regional','Finance','Lifestyle','Gaming','Education','Shopping','Utilities'] as const;
const LANGS = ['Hindi','English','Tamil','Telugu','Kannada','Malayalam','Bengali','Marathi','Gujarati','Punjabi','Odia'] as const;
const AFFS = ['Cricket fans','Movie buffs','Auto intenders','Young parents','News followers','Business & finance','Food & dining','Fashion & beauty','Tech enthusiasts','Fitness & wellness','Gamers','Music lovers','Travel seekers','Value shoppers'] as const;
const GENDERS = ['Female', 'Male'] as const;
const AGES = ['18-24','25-34','35-44','45-54','55+'] as const;
const INCOMES = ['Premium (₹1,00,000+)','Upper-Middle (₹60,000-99,999)','Middle (₹30,000-59,999)','Lower-Middle (₹15,000-29,999)','Value (under ₹15,000)'] as const;

function coerce(parsed: unknown): Partial<Filters> {
  const out: Partial<Filters> = {};
  const data = typeof parsed === 'object' && parsed !== null ? parsed as Record<string, unknown> : {};
  const platforms = clean(data.platforms, PLATFORMS); if (platforms.length) out.platforms = platforms as string[];
  const mediaTypes = clean(data.mediaTypes, MEDIA); if (mediaTypes.length) out.mediaTypes = mediaTypes as string[];
  const environments = clean(data.environments, ENVS); if (environments.length) out.environments = environments as string[];
  const geographies = clean(data.geographies, GEOS); if (geographies.length) out.geographies = geographies as string[];
  const categories = clean(data.categories, CATS); if (categories.length) out.categories = categories as string[];
  const languages = clean(data.languages, LANGS); if (languages.length) out.languages = languages as string[];
  const affinities = clean(data.affinities, AFFS); if (affinities.length) out.affinities = affinities as string[];
  const genders = clean(data.genders, GENDERS); if (genders.length) out.genders = genders as string[];
  const ages = clean(data.ages, AGES); if (ages.length) out.ages = ages as string[];
  const incomes = clean(data.incomes, INCOMES); if (incomes.length) out.incomes = incomes as string[];
  if (typeof data.floorMin === 'number' && isFinite(data.floorMin)) out.floorMin = Math.max(0, data.floorMin);
  if (typeof data.floorMax === 'number' && isFinite(data.floorMax)) out.floorMax = Math.max(0, data.floorMax);
  return out;
}

export async function parseBriefSmart(text: string): Promise<{ filters: Filters; source: 'groq' | 'local' }> {
  const local = { ...DEFAULT_FILTERS, ...parseBrief(text) };
  const key = import.meta.env.VITE_GROQ_API_KEY as string | undefined;
  if (!key) return { filters: local, source: 'local' };
  const model = (import.meta.env.VITE_GROQ_MODEL as string | undefined) || 'llama-3.3-70b-versatile';
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: text }
        ],
        response_format: { type: 'json_object' }
      })
    });
    if (!res.ok) return { filters: local, source: 'local' };
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return { filters: local, source: 'local' };
    const parsed = JSON.parse(content);
    const merged = { ...DEFAULT_FILTERS, ...coerce(parsed) };
    // if model returned nothing useful, fall back
    const hasAny = merged.platforms.length || merged.mediaTypes.length || merged.environments.length || merged.geographies.length || merged.categories.length || merged.languages.length || merged.affinities.length || merged.genders.length || merged.ages.length || merged.incomes.length || merged.floorMin !== DEFAULT_FILTERS.floorMin || merged.floorMax !== DEFAULT_FILTERS.floorMax;
    return { filters: hasAny ? merged : local, source: hasAny ? 'groq' : 'local' };
  } catch {
    return { filters: local, source: 'local' };
  }
}
