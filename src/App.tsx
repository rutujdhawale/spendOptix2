import { useMemo, useState } from 'react';
import './App.css';
import { INVENTORY } from './data/inventory';
import type { Property } from './lib/types';
import { AGE_BANDS, INCOME_BANDS, AFFINITIES, CONTENT_CATEGORIES, LANGUAGES } from './lib/types';
import {
  applyFilters,
  average,
  DEFAULT_FILTERS,
  exportCsv,
  filteredReach,
  formatInr,
  formatUsers,
  median,
  metroReach,
  sortProperties,
} from './lib/utils';
import { parseBriefSmart } from './lib/brief';
import type { Filters, SortDir, SortKey } from './lib/utils';
import { Drawer } from './components/Drawer';

const PLATFORMS = ['Android', 'iOS', 'Web', 'CTV/Smart TV'];
const MEDIA_TYPES = ['Video', 'Display'];
const ENVIRONMENTS = ['OTT', 'CTV', 'Web/mWeb', 'App'];
const GEOGRAPHIES = ['Top 8 metros', 'National'];
const GENDERS = ['Female', 'Male'];

const listFields: Partial<Record<keyof Filters, (p: Property) => readonly string[]>> = {
  languages: p => p.languages,
  platforms: p => p.platforms,
  mediaTypes: p => p.mediaTypes,
  categories: p => p.contentCategories,
  affinities: p => p.affinities,
};

const TEST_BRIEF = 'Reach women 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM.';

function countActiveFilters(f: Filters): number {
  let n = 0;
  if (f.platforms.length) n++;
  if (f.mediaTypes.length) n++;
  if (f.environments.length) n++;
  if (f.geographies.length) n++;
  if (f.categories.length) n++;
  if (f.languages.length) n++;
  if (f.floorMin !== DEFAULT_FILTERS.floorMin || f.floorMax !== DEFAULT_FILTERS.floorMax) n++;
  if (f.affinities.length) n++;
  if (f.genders.length) n++;
  if (f.ages.length) n++;
  if (f.incomes.length) n++;
  if (f.search) n++;
  return n;
}

function toggle(arr: string[], value: string): string[] {
  return arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value];
}

function sortIndicator(active: boolean, dir: SortDir) {
  if (!active) return <span className="sort-ind">↕</span>;
  return <span className="sort-ind active">{dir === 'asc' ? '↑' : '↓'}</span>;
}





function typeClass(t: string) {
  if (t === 'OTT') return 'type-ott';
  if (t === 'CTV') return 'type-ctv';
  if (t === 'Web') return 'type-web';
  return 'type-app';
}

function describeFilters(f: Filters): { key: keyof Filters | 'range'; label: string; value: string }[] {
  const chips: { key: keyof Filters | 'range'; label: string; value: string }[] = [];
  if (f.genders.length) chips.push({ key: 'genders', label: 'Gender', value: f.genders.join(', ') });
  if (f.ages.length) chips.push({ key: 'ages', label: 'Age', value: f.ages.join(', ') });
  if (f.geographies.length) chips.push({ key: 'geographies', label: 'Geography', value: f.geographies.join(', ') });
  if (f.languages.length) chips.push({ key: 'languages', label: 'Language', value: f.languages.join(', ') });
  if (f.mediaTypes.length) chips.push({ key: 'mediaTypes', label: 'Media', value: f.mediaTypes.join(', ') });
  if (f.environments.length) chips.push({ key: 'environments', label: 'Environment', value: f.environments.join(', ') });
  if (f.platforms.length) chips.push({ key: 'platforms', label: 'Platform', value: f.platforms.join(', ') });
  if (f.categories.length) chips.push({ key: 'categories', label: 'Category', value: f.categories.join(', ') });
  if (f.affinities.length) chips.push({ key: 'affinities', label: 'Affinity', value: f.affinities.join(', ') });
  if (f.incomes.length) chips.push({ key: 'incomes', label: 'Income', value: f.incomes.map(i => i.split(' ')[0]).join(', ') });
  if (f.floorMin !== DEFAULT_FILTERS.floorMin || f.floorMax !== DEFAULT_FILTERS.floorMax) {
    chips.push({ key: 'range', label: 'Floor CPM', value: `₹${f.floorMin} – ₹${f.floorMax}` });
  }
  if (f.search) chips.push({ key: 'search', label: 'Search', value: f.search });
  return chips;
}

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [draft, setDraft] = useState<Filters>(DEFAULT_FILTERS);
  const [applied, setApplied] = useState<Filters>(DEFAULT_FILTERS);
  const [sortKey, setSortKey] = useState<SortKey>('matchScore');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [showShortlistOnly, setShowShortlistOnly] = useState(false);
  const [brief, setBrief] = useState('');
  const [briefApplied, setBriefApplied] = useState<string[] | null>(null);
  const [briefParsing, setBriefParsing] = useState(false);
  const [budget, setBudget] = useState<number>(500000);

  const activeCount = countActiveFilters(applied);
  const draftDirty = JSON.stringify(draft) !== JSON.stringify(applied);

  const filtered = useMemo(() => applyFilters(INVENTORY, applied), [applied]);
  const sorted = useMemo(() => sortProperties(filtered, sortKey, sortDir, applied), [filtered, sortKey, sortDir, applied]);
  const visible = showShortlistOnly ? sorted.filter(p => shortlist.includes(p.id)) : sorted;

  const avgCpm = Math.round(average(filtered.map(p => p.cpmInr)));
  const medianCpm = Math.round(median(filtered.map(p => p.cpmInr)));
  const totalReach = filtered.reduce((s, p) => s + p.monthlyUsers, 0);
  const metroReachTotal = filtered.reduce((s, p) => s + metroReach(p, applied), 0);

  const selected = useMemo(() => INVENTORY.find(p => p.id === selectedId) ?? null, [selectedId]);

  function onSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir(key === 'name' || key === 'type' ? 'asc' : 'desc'); }
  }

  function applyNow(next: Filters) {
    setDraft(next);
    setApplied(next);
    setShowShortlistOnly(false);
  }

  function clearAll() {
    setDraft(DEFAULT_FILTERS);
    setApplied(DEFAULT_FILTERS);
    setBriefApplied(null);
    setShowShortlistOnly(false);
  }

  function removeChip(key: keyof Filters | 'range') {
    const next: Filters = { ...applied };
    if (key === 'range') { next.floorMin = DEFAULT_FILTERS.floorMin; next.floorMax = DEFAULT_FILTERS.floorMax; }
    else if (key === 'search') { next.search = ''; }
    else { (next[key] as string[]) = []; }
    applyNow(next);
  }

  async function onParseBrief() {
    if (!brief.trim()) return;
    setBriefParsing(true);
    try {
      const { filters: next } = await parseBriefSmart(brief);
      const labels: string[] = [];
      if (next.genders.length) labels.push(`Gender: ${next.genders.join(', ')}`);
      if (next.ages.length) labels.push(`Age: ${next.ages.join(', ')}`);
      if (next.geographies.length) labels.push(`Geography: ${next.geographies.join(', ')}`);
      if (next.languages.length) labels.push(`Language: ${next.languages.join(', ')}`);
      if (next.mediaTypes.length) labels.push(`Media: ${next.mediaTypes.join(', ')}`);
      if (next.environments.length) labels.push(`Environment: ${next.environments.join(', ')}`);
      if (next.platforms.length) labels.push(`Platform: ${next.platforms.join(', ')}`);
      if (next.categories.length) labels.push(`Category: ${next.categories.join(', ')}`);
      if (next.affinities.length) labels.push(`Affinity: ${next.affinities.join(', ')}`);
      if (next.floorMax !== DEFAULT_FILTERS.floorMax) labels.push(`Floor CPM under ₹${next.floorMax}`);
      if (next.floorMin !== DEFAULT_FILTERS.floorMin) labels.push(`Floor CPM above ₹${next.floorMin}`);
      setBriefApplied(labels.length ? labels : ['No filters detected — try mentioning audience, language, platform, or CPM.']);
      applyNow(next);
    } finally {
      setBriefParsing(false);
    }
  }

  function loadTestBrief() {
    setBrief(TEST_BRIEF);
    const next: Filters = { ...DEFAULT_FILTERS, genders: ['Female'], ages: ['25-34'], geographies: ['Top 8 metros'], languages: ['Hindi', 'English'], mediaTypes: ['Video'], environments: ['OTT', 'CTV'], floorMax: 250 };
    setBriefApplied(['Gender: Female', 'Age: 25-34', 'Geography: Top 8 metros', 'Language: Hindi, English', 'Media: Video', 'Environment: OTT, CTV', 'Floor CPM under ₹250']);
    applyNow(next);
  }

  function toggleShortlist(id: string) {
    setShortlist(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  }

  function onExport() {
    const rows = showShortlistOnly ? visible : sorted;
    const name = showShortlistOnly ? 'spendoptix-shortlist.csv' : 'spendoptix-inventory.csv';
    downloadText(name, exportCsv(rows, applied));
  }

  const chips = describeFilters(applied);

  // option counts based on other applied filters (except the group's own filter) - simplified: based on current applied
  function countFor<K extends keyof Filters>(key: K, value: string): number {
    const probe: Filters = { ...applied, [key]: [] as string[] };
    const base = applyFilters(INVENTORY, probe);
    const listValues = listFields[key];
    if (listValues) {
      return base.filter(p => listValues(p).includes(value)).length;
    }
    if (key === 'environments') return base.filter(p => p.environment === value).length;
    if (key === 'geographies') return base.filter(p => value === 'Top 8 metros' ? (p.geography.includes('Top 8 metros') || p.geography.includes('National')) : p.geography.includes(value)).length;
    if (key === 'genders') return base.filter(p => value === 'Female' ? p.genderSplit.female >= 20 : p.genderSplit.male >= 20).length;
    if (key === 'ages') return base.filter(p => (p.ageBands.find(b => b.band === value)?.pct ?? 0) >= 12).length;
    if (key === 'incomes') return base.filter(p => (p.income.find(b => b.band === value)?.pct ?? 0) >= 8).length;
    return 0;
  }

  const budgetImpressions = (p: Property) => Math.round((budget / p.cpmInr) * 1000);
  const budgetReach = (p: Property) => Math.round(budgetImpressions(p) / 3);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand-row">
          <div className="brand-mark">
            <div className="brand-name">Spend<span>Optix</span></div>
            <div className="brand-sep" aria-hidden="true" />
            <div className="brand-product">Inventory explorer</div>
          </div>
          <p className="brand-tagline">
            <strong>Indian ad inventory, made plannable.</strong> Filter real OTT, CTV, app and web properties by audience, language and CPM — with every estimate explained.
          </p>
        </div>
      </header>

      <section className="brief-bar">
        <div className="brief-card">
          <div className="brief-top">
            <div>
              <div className="brief-title">
                <span className="brief-title-icon" aria-hidden="true">✦</span>
                Plan from a brief
              </div>
              <div className="brief-sub">Paste a campaign brief in plain English. We’ll translate it into filters you can review and adjust.</div>
            </div>
            <button className="brief-example" onClick={loadTestBrief}>Try the sample brief</button>
          </div>
          <div className="brief-input-row">
            <textarea
              className="brief-input"
              rows={2}
              placeholder="e.g. Reach women 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM."
              value={brief}
              onChange={e => setBrief(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) onParseBrief(); }}
            />
            <div className="brief-actions">
              <button className="btn-primary" onClick={onParseBrief} disabled={briefParsing}>{briefParsing ? 'Reading brief…' : 'Apply brief'}</button>
              <button className="btn-secondary" onClick={() => { setBrief(''); setBriefApplied(null); }}>Clear</button>
            </div>
          </div>
          {briefApplied && (
            <div className="brief-applied">
              <span className="brief-applied-label">Filters applied:</span>
              {briefApplied.map((t, i) => <span className="applied-pill" key={i}>{t}</span>)}
            </div>
          )}
        </div>
      </section>

      <div className="workspace">
        <aside className="filters-panel" aria-label="Filters">
          <div className="filters-head">
            <div>
              <div className="filters-title">Filters</div>
              <div className="filters-count">{activeCount === 0 ? 'No filters applied' : `${activeCount} active filter${activeCount === 1 ? '' : 's'}`}{draftDirty ? ' · unapplied changes' : ''}</div>
            </div>
            <button className="link-btn" onClick={clearAll} disabled={activeCount === 0 && !brief}>Clear all</button>
          </div>

          <FilterGroup label="Platform" active={draft.platforms.length > 0} onClear={() => setDraft(d => ({ ...d, platforms: [] }))}>
            {PLATFORMS.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.platforms.includes(v)} onChange={() => setDraft(d => ({ ...d, platforms: toggle(d.platforms, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('platforms', v)}</span>
              </label>
            ))}
          </FilterGroup>

          <FilterGroup label="Media type" active={draft.mediaTypes.length > 0} onClear={() => setDraft(d => ({ ...d, mediaTypes: [] }))}>
            {MEDIA_TYPES.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.mediaTypes.includes(v)} onChange={() => setDraft(d => ({ ...d, mediaTypes: toggle(d.mediaTypes, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('mediaTypes', v)}</span>
              </label>
            ))}
          </FilterGroup>

          <FilterGroup label="Environment" active={draft.environments.length > 0} onClear={() => setDraft(d => ({ ...d, environments: [] }))}>
            {ENVIRONMENTS.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.environments.includes(v)} onChange={() => setDraft(d => ({ ...d, environments: toggle(d.environments, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('environments', v)}</span>
              </label>
            ))}
          </FilterGroup>

          <FilterGroup label="Geography" active={draft.geographies.length > 0} onClear={() => setDraft(d => ({ ...d, geographies: [] }))}>
            {GEOGRAPHIES.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.geographies.includes(v)} onChange={() => setDraft(d => ({ ...d, geographies: toggle(d.geographies, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('geographies', v)}</span>
              </label>
            ))}
          </FilterGroup>

          <FilterGroup label="Content category" active={draft.categories.length > 0} onClear={() => setDraft(d => ({ ...d, categories: [] }))}>
            {CONTENT_CATEGORIES.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.categories.includes(v)} onChange={() => setDraft(d => ({ ...d, categories: toggle(d.categories, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('categories', v)}</span>
              </label>
            ))}
          </FilterGroup>

          <FilterGroup label="Language" active={draft.languages.length > 0} onClear={() => setDraft(d => ({ ...d, languages: [] }))}>
            {LANGUAGES.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.languages.includes(v)} onChange={() => setDraft(d => ({ ...d, languages: toggle(d.languages, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('languages', v)}</span>
              </label>
            ))}
          </FilterGroup>

          <FilterGroup label="Floor CPM (₹)" active={draft.floorMin !== DEFAULT_FILTERS.floorMin || draft.floorMax !== DEFAULT_FILTERS.floorMax} onClear={() => setDraft(d => ({ ...d, floorMin: DEFAULT_FILTERS.floorMin, floorMax: DEFAULT_FILTERS.floorMax }))}>
            <div className="range-row">
              <div className="range-field">
                <label htmlFor="cpm-min">Min</label>
                <input id="cpm-min" type="number" min={0} value={draft.floorMin} onChange={e => setDraft(d => ({ ...d, floorMin: Number(e.target.value) }))} />
              </div>
              <div className="range-sep">to</div>
              <div className="range-field">
                <label htmlFor="cpm-max">Max</label>
                <input id="cpm-max" type="number" min={0} value={draft.floorMax} onChange={e => setDraft(d => ({ ...d, floorMax: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="tiny muted" style={{ marginTop: 10 }}>Floor CPM is the minimum buy rate (₹). It never exceeds the listed CPM.</div>
          </FilterGroup>

          <FilterGroup label="Audience affinity" active={draft.affinities.length > 0} onClear={() => setDraft(d => ({ ...d, affinities: [] }))}>
            {AFFINITIES.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.affinities.includes(v)} onChange={() => setDraft(d => ({ ...d, affinities: toggle(d.affinities, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('affinities', v)}</span>
              </label>
            ))}
          </FilterGroup>

          <FilterGroup label="Gender" active={draft.genders.length > 0} onClear={() => setDraft(d => ({ ...d, genders: [] }))}>
            {GENDERS.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.genders.includes(v)} onChange={() => setDraft(d => ({ ...d, genders: toggle(d.genders, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('genders', v)}</span>
              </label>
            ))}
            <div className="tiny muted" style={{ marginTop: 8 }}>Shows properties with meaningful reach for the selected gender.</div>
          </FilterGroup>

          <FilterGroup label="Age" active={draft.ages.length > 0} onClear={() => setDraft(d => ({ ...d, ages: [] }))}>
            {AGE_BANDS.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.ages.includes(v)} onChange={() => setDraft(d => ({ ...d, ages: toggle(d.ages, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('ages', v)}</span>
              </label>
            ))}
          </FilterGroup>

          <FilterGroup label="Household income" active={draft.incomes.length > 0} onClear={() => setDraft(d => ({ ...d, incomes: [] }))}>
            {INCOME_BANDS.map(v => (
              <label className="filter-option" key={v}>
                <input type="checkbox" checked={draft.incomes.includes(v)} onChange={() => setDraft(d => ({ ...d, incomes: toggle(d.incomes, v) }))} />
                <span className="opt-label">{v}</span>
                <span className="opt-count">{countFor('incomes', v)}</span>
              </label>
            ))}
          </FilterGroup>

          <div className="filters-foot">
            <button className="btn-apply" onClick={() => { setApplied(draft); setShowShortlistOnly(false); }}>
              Apply filters{draftDirty ? ' *' : ''}
            </button>
            <button className="btn-clear" onClick={clearAll} disabled={activeCount === 0 && !draftDirty}>Clear</button>
          </div>
        </aside>

        <main className="results-area">
          <div className="results-top">
            <div>
              <h1 className="results-heading">Inventory</h1>
              <div className="results-meta">
                <span><strong>{visible.length}</strong> {visible.length === 1 ? 'property' : 'properties'}{showShortlistOnly ? ' in shortlist' : ' matching'}</span>
                <span className="meta-dot" aria-hidden="true">·</span>
                <span>Avg CPM <strong>{formatInr(avgCpm || 0)}</strong></span>
                <span className="meta-dot" aria-hidden="true">·</span>
                <span>Median <strong>{formatInr(medianCpm || 0)}</strong></span>
                <span className="meta-dot" aria-hidden="true">·</span>
                <span>Combined reach <strong>{formatUsers(totalReach)}</strong></span>
                <span className="meta-dot" aria-hidden="true">·</span>
                <span>Top-8 metro reach <strong>{formatUsers(metroReachTotal)}</strong></span>
              </div>
            </div>
            <div className="results-actions">
              <button className={`tool-btn ${showShortlistOnly ? 'active' : ''}`} onClick={() => setShowShortlistOnly(v => !v)} title="Show shortlisted properties">
                <span aria-hidden="true">★</span> Shortlist <span className="count-badge">{shortlist.length}</span>
              </button>
              <button className="tool-btn" onClick={onExport} title="Export current view as CSV">
                Export CSV
              </button>
            </div>
          </div>

          <div className="budget-bar">
            <div>
              <div className="budget-bar-label">Budget estimator</div>
              <div className="budget-bar-sub">See estimated impressions for the current view</div>
            </div>
            <div className="budget-input-wrap">
              <span className="budget-prefix">₹</span>
              <input className="budget-input" type="number" min={0} step={10000} value={budget} onChange={e => setBudget(Number(e.target.value))} />
            </div>
            <div className="budget-stat">
              <div className="budget-stat-value">{visible.length ? formatUsers(Math.round(average(visible.map(budgetImpressions)))) : '—'}</div>
              <div className="budget-stat-label">Avg. est. impressions / property</div>
            </div>
            <div className="budget-stat">
              <div className="budget-stat-value">{visible.length ? formatUsers(Math.round(average(visible.map(budgetReach)))) : '—'}</div>
              <div className="budget-stat-label">Avg. est. reach (freq. 3)</div>
            </div>
            <div className="budget-note">Impressions = budget ÷ CPM × 1,000. Reach assumes frequency of 3. Directional planning estimate, not a delivery guarantee.</div>
          </div>

          {chips.length > 0 && (
            <div className="active-filters" aria-label="Active filters">
              {chips.map((c, i) => (
                <span className="filter-chip" key={`${c.key}-${i}`}>
                  <strong>{c.label}:</strong> {c.value}
                  <button onClick={() => removeChip(c.key)} aria-label={`Remove ${c.label} filter`}>×</button>
                </span>
              ))}
              <button className="link-btn" onClick={clearAll}>Clear all</button>
            </div>
          )}

          {showShortlistOnly && (
            <div className="view-banner">
              <span>Showing shortlisted properties only. {shortlist.length === 0 ? 'No properties shortlisted yet — use the star on any row.' : `${shortlist.length} shortlisted.`}</span>
              <button onClick={() => setShowShortlistOnly(false)}>Show all matches</button>
            </div>
          )}

          <div className="table-card">
            {visible.length === 0 ? (
              <EmptyState filters={applied} onClear={clearAll} onLoosen={() => {
                const next = { ...applied };
                // loosen gently: widen CPM, drop income, then affinities
                if (next.incomes.length) next.incomes = [];
                else if (next.affinities.length) next.affinities = [];
                else if (next.floorMax < 400) next.floorMax = 400;
                else if (next.categories.length) next.categories = [];
                else { next.platforms = []; next.environments = []; }
                applyNow(next);
              }} hasShortlistOnly={showShortlistOnly} />
            ) : (
              <div className="table-wrap">
                <table className="inventory-table">
                  <thead>
                    <tr>
                      <th className="center" style={{width: 52}}>Save</th>
                      <th className="sortable" onClick={() => onSort('name')}>Property {sortIndicator(sortKey === 'name', sortDir)}</th>
                      <th className="sortable" onClick={() => onSort('type')}>Type {sortIndicator(sortKey === 'type', sortDir)}</th>
                      <th>Platform</th>
                      <th>Lang.</th>
                      <th className="sortable num" onClick={() => onSort('cpmInr')}>CPM {sortIndicator(sortKey === 'cpmInr', sortDir)}</th>
                      <th className="sortable num" onClick={() => onSort('floorCpmInr')}>Floor CPM {sortIndicator(sortKey === 'floorCpmInr', sortDir)}</th>
                      <th className="sortable num" onClick={() => onSort('monthlyUsers')}>Users / mo {sortIndicator(sortKey === 'monthlyUsers', sortDir)}</th>
                      <th className="sortable num" onClick={() => onSort('metroReach')}>Top-8 reach {sortIndicator(sortKey === 'metroReach', sortDir)}</th>
                      <th className="sortable num" onClick={() => onSort('female')}>Female % {sortIndicator(sortKey === 'female', sortDir)}</th>
                      <th className="sortable num" onClick={() => onSort('age25')}>25–34 % {sortIndicator(sortKey === 'age25', sortDir)}</th>
                      <th className="sortable num" onClick={() => onSort('premiumIncome')}>Premium+ % {sortIndicator(sortKey === 'premiumIncome', sortDir)}</th>
                      <th className="num">Est. reach (budget)</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map(p => {
                      const saved = shortlist.includes(p.id);
                      const metro = metroReach(p, applied);
                      const reach = filteredReach(p, applied);
                      const hasAudienceFilter = applied.genders.length > 0 || applied.ages.length > 0 || applied.incomes.length > 0 || (applied.geographies.includes('Top 8 metros') && !applied.geographies.includes('National'));
                      return (
                        <tr key={p.id} onClick={() => setSelectedId(p.id)} className={selectedId === p.id ? 'selected-row' : ''}>
                          <td className="center" onClick={e => { e.stopPropagation(); toggleShortlist(p.id); }}>
                            <button className={`shortlist-btn ${saved ? 'saved' : ''}`} aria-label={saved ? `Remove ${p.name} from shortlist` : `Add ${p.name} to shortlist`} title={saved ? 'Remove from shortlist' : 'Add to shortlist'}>
                              {saved ? '★' : '☆'}
                            </button>
                          </td>
                          <td className="prop-cell">
                            <div className="prop-name-row">
                              <div>
                                <div className="prop-name">{p.name}</div>
                                <div className="prop-sub">{p.contentCategories.slice(0, 3).join(' · ')}{p.sourceName ? ` · ${p.sourceName}` : ''}</div>
                              </div>
                            </div>
                          </td>
                          <td><span className={`type-badge ${typeClass(p.type)}`}>{p.type}</span></td>
                          <td>
                            <div className="platform-chips">
                              {p.platforms.map(pl => <span className="p-chip" key={pl}>{pl === 'CTV/Smart TV' ? 'CTV' : pl}</span>)}
                            </div>
                          </td>
                          <td className="lang-cell">{p.languages.slice(0, 3).join(', ')}{p.languages.length > 3 ? ` +${p.languages.length - 3}` : ''}</td>
                          <td className="num">{formatInr(p.cpmInr)}</td>
                          <td className="num">{formatInr(p.floorCpmInr)}</td>
                          <td className="num">{formatUsers(p.monthlyUsers)}</td>
                          <td className="num" title={hasAudienceFilter ? `Filtered reach: ${formatUsers(reach)}` : `Top-8 metro reach: ${formatUsers(metro)}`}>
                            {formatUsers(metro)}
                            {hasAudienceFilter && <div className="tiny muted" style={{marginTop:2}}>filtered {formatUsers(reach)}</div>}
                          </td>
                          <td className="num">{p.genderSplit.female}%</td>
                          <td className="num">{p.ageBands.find(b => b.band === '25-34')?.pct ?? 0}%</td>
                          <td className="num">{p.income.find(b => b.band.startsWith('Premium'))?.pct ?? 0}%</td>
                          <td className="num" title={`At ${formatInr(budget)} budget, frequency 3`}>{formatUsers(budgetReach(p))}</td>
                          <td>
                            <div className="flags-cell">
                              {p.qualityFlags.length > 0 && <span className="flag-warn" title={p.qualityFlags.join(' ')}>!</span>}
                              {p.mergedFrom && p.mergedFrom.length > 0 && <span className="tiny muted" title={`Merged: ${p.mergedFrom.join(', ')}`}>Merged</span>}
                              {p.meta.gender.confidence === 'Low' && <span className="tiny muted">Low conf.</span>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="page-foot" style={{ padding: '16px 4px 0' }}>
            Showing {visible.length} of {INVENTORY.filter(p => !p.excluded).length} mapped properties. Reach figures are planning estimates (known where published, modelled otherwise). Click any row for the full estimate breakdown.
          </div>
        </main>
      </div>

      <Drawer property={selected} onClose={() => setSelectedId(null)} filters={applied} budget={budget} shortlist={shortlist} onToggleShortlist={toggleShortlist} />

      <footer className="page-foot">
        <p>Data: SpendOptix inventory sample (30 rows) normalised into {INVENTORY.filter(p=>!p.excluded).length} canonical properties. Known values come from the sample/linked sources; estimated values are labelled with method and confidence. CPMs are indicative planning rates in INR.</p>
      </footer>
    </div>
  );
}

function EmptyState({ filters, onClear, onLoosen, hasShortlistOnly }: { filters: Filters; onClear: () => void; onLoosen: () => void; hasShortlistOnly: boolean }) {
  const chips = describeFilters(filters);
  const suggestions: string[] = [];
  if (hasShortlistOnly) suggestions.push('You are viewing the shortlist only. Show all matches or star a property from the full list.');
  if (filters.floorMax < 150) suggestions.push('Raise the Floor CPM max — most premium video inventory sits between ₹150 and ₹300.');
  if (filters.languages.length > 2) suggestions.push('Reduce language filters. Multi-language properties match any selected language, but very narrow combos can exclude niche inventory.');
  if (filters.affinities.length > 2) suggestions.push('Try fewer affinity segments. Affinities are estimated signals; using one or two gives broader, more reliable matches.');
  if (filters.incomes.length && filters.incomes.length < 2) suggestions.push('Add an adjacent income band. Household income is modelled and audiences overlap across bands.');
  if (filters.categories.length > 2) suggestions.push('Loosen content category filters to include adjacent categories (e.g. Entertainment alongside Movies).');
  if (filters.geographies.includes('Top 8 metros') && filters.environments.includes('Web/mWeb')) suggestions.push('Web/mWeb properties often index national; keep Top 8 metros but include National inventory or switch to OTT/CTV for metro-heavy reach.');
  if (chips.length === 0) suggestions.push('No filters are active. If you expected results, clear shortlist view or check the data source.');
  if (suggestions.length === 0) suggestions.push('Widen the CPM range or remove one audience filter (age, gender, or income) to bring properties back.');
  if (suggestions.length < 2) suggestions.push('Clear one filter at a time to see which constraint is excluding the most properties.');

  return (
    <div className="empty-state">
      <div className="empty-icon">⌕</div>
      <h2 className="empty-title">No properties match these filters</h2>
      <p className="empty-body">
        {hasShortlistOnly ? 'Your shortlist doesn\'t have properties matching the current filters.' : `Nothing in the inventory fits the current combination${chips.length ? ` (${chips.length} active filter${chips.length === 1 ? '' : 's'})` : ''}.`}
        {' '}Try loosening one constraint.
      </p>
      <div className="empty-suggestions">
        {suggestions.slice(0, 3).map((s, i) => <div className="empty-suggestion" key={i}><strong>Suggestion:</strong> {s}</div>)}
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button className="btn-primary" onClick={onLoosen}>Loosen filters</button>
        <button className="btn-secondary" onClick={onClear}>Clear all filters</button>
      </div>
    </div>
  );
}

function FilterGroup({ label, active, onClear, children }: { label: string; active: boolean; onClear: () => void; children: React.ReactNode }) {
  return (
    <div className="filter-group">
      <div className="filter-group-head">
        <div className="filter-label">{label}{active && <span className="filter-active-dot" aria-label="Active" />}</div>
        {active && <button className="link-btn" onClick={onClear} style={{ padding: 0, fontSize: 11 }}>Clear</button>}
      </div>
      <div className="filter-options">{children}</div>
    </div>
  );
}
