import type { Property, FieldMeta } from '../lib/types';
import { filteredReach, formatInr, formatUsers, metroReach } from '../lib/utils';
import type { Filters } from '../lib/utils';

function Conf({ level }: { level: 'High' | 'Medium' | 'Low' }) {
  const cls = level === 'High' ? 'conf-high' : level === 'Medium' ? 'conf-medium' : 'conf-low';
  return <span className={`conf-dot ${cls}`} aria-label={`${level} confidence`} />;
}
function ConfBadge({ level }: { level: 'High' | 'Medium' | 'Low' }) {
  return <span className="conf-badge"><Conf level={level} />{level}</span>;
}
function StatusPill({ meta }: { meta: FieldMeta }) {
  return <span className={`status-pill ${meta.status === 'known' ? 'status-known' : 'status-est'}`}>{meta.status === 'known' ? 'Known' : 'Estimated'}</span>;
}
function typeClass(t: string) {
  if (t === 'OTT') return 'type-ott';
  if (t === 'CTV') return 'type-ctv';
  if (t === 'Web') return 'type-web';
  return 'type-app';
}

export function Drawer({ property: p, onClose, filters, budget, shortlist, onToggleShortlist }: {
  property: Property | null;
  onClose: () => void;
  filters: Filters;
  budget: number;
  shortlist: string[];
  onToggleShortlist: (id: string) => void;
}) {
  const open = !!p;
  const saved = p ? shortlist.includes(p.id) : false;
  const metro = p ? metroReach(p, filters) : 0;
  const filtReach = p ? filteredReach(p, filters) : 0;
  const budgetImpr = p ? Math.round((budget / p.cpmInr) * 1000) : 0;
  const budgetReach = Math.round(budgetImpr / 3);

  return (
    <>
      <div className={`drawer-overlay ${open ? 'open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`drawer ${open ? 'open' : ''}`} aria-label="Property details" aria-hidden={!open}>
        {p && (
          <>
            <div className="drawer-head">
              <div className="drawer-head-top">
                <div style={{ minWidth: 0 }}>
                  <div className="drawer-kicker">
                    <span className={`type-badge ${typeClass(p.type)}`}>{p.type}</span>
                    <span>{p.environment}</span>
                    <span className="meta-dot" aria-hidden="true">·</span>
                    <span>{p.sourceName}</span>
                  </div>
                  <h2 className="drawer-title">{p.name}</h2>
                  <div className="drawer-pills">
                    {p.platforms.map(pl => <span className="drawer-pill" key={pl}>{pl}</span>)}
                    {p.mediaTypes.map(m => <span className="drawer-pill" key={m}>{m}</span>)}
                    <span className="drawer-pill">{p.geography.join(', ')}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', flexShrink: 0 }}>
                  <button className={`tool-btn ${saved ? 'active' : ''}`} onClick={() => onToggleShortlist(p.id)} title={saved ? 'Remove from shortlist' : 'Add to shortlist'}>
                    {saved ? '★ Shortlisted' : '☆ Shortlist'}
                  </button>
                  <button className="drawer-close" onClick={onClose} aria-label="Close details">×</button>
                </div>
              </div>
            </div>

            <div className="drawer-body">
              <div className="drawer-section">
                <div className="kpi-grid">
                  <div className="kpi">
                    <div className="kpi-label">CPM (indicative)</div>
                    <div className="kpi-value">{formatInr(p.cpmInr)}</div>
                    <div className="kpi-note"><Conf level={p.meta.cpm.confidence} /> {p.meta.cpm.confidence}</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Floor CPM</div>
                    <div className="kpi-value">{formatInr(p.floorCpmInr)}</div>
                    <div className="kpi-note"><Conf level={p.meta.floorCpm.confidence} /> {p.meta.floorCpm.confidence}</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Monthly users (India)</div>
                    <div className="kpi-value">{formatUsers(p.monthlyUsers)}</div>
                    <div className="kpi-note">{p.monthlyUsers.toLocaleString('en-IN')}</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Top-8 metro reach</div>
                    <div className="kpi-value">{formatUsers(metro)}</div>
                    <div className="kpi-note">{Math.round(p.metroReachShare * 100)}% of total</div>
                  </div>
                </div>
              </div>

              <div className="drawer-section">
                <div className="drawer-section-title">Reach for the current plan</div>
                <div className="kpi-grid">
                  <div className="kpi">
                    <div className="kpi-label">Filtered reach (current filters)</div>
                    <div className="kpi-value">{formatUsers(filtReach)}</div>
                    <div className="kpi-note">After geography + audience filters</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Est. impressions at {formatInr(budget)}</div>
                    <div className="kpi-value">{formatUsers(budgetImpr)}</div>
                    <div className="kpi-note">Budget ÷ CPM × 1,000</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Est. reach at {formatInr(budget)}</div>
                    <div className="kpi-value">{formatUsers(budgetReach)}</div>
                    <div className="kpi-note">Assumes frequency 3</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Fit signal</div>
                    <div className="kpi-value" style={{ fontSize: 16, lineHeight: 1.4, fontWeight: 600 }}>
                      {filtReach > 0 ? `${((filtReach / p.monthlyUsers) * 100).toFixed(1)}% of base` : 'No audience match'}
                    </div>
                    <div className="kpi-note">Share of monthly users matching filters</div>
                  </div>
                </div>
              </div>

              <div className="drawer-section">
                <div className="drawer-section-title">Field-by-field breakdown</div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="detail-table">
                    <thead>
                      <tr>
                        <th>Field</th>
                        <th>Value</th>
                        <th>Status</th>
                        <th>Confidence</th>
                        <th>How it was determined</th>
                      </tr>
                    </thead>
                    <tbody>
                      <FieldRow label="Platform" value={p.platforms.join(', ')} meta={p.meta.platforms} />
                      <FieldRow label="Media type" value={p.mediaTypes.join(', ')} meta={p.meta.mediaTypes} />
                      <FieldRow label="Environment" value={p.environment} meta={p.meta.environment} />
                      <FieldRow label="Geography" value={p.geography.join(', ')} meta={p.meta.geography} />
                      <FieldRow label="Content category" value={p.contentCategories.join(', ')} meta={p.meta.contentCategories} />
                      <FieldRow label="Language(s)" value={p.languages.join(', ')} meta={p.meta.languages} />
                      <FieldRow label="CPM (₹)" value={formatInr(p.cpmInr)} meta={p.meta.cpm} />
                      <FieldRow label="Floor CPM (₹)" value={formatInr(p.floorCpmInr)} meta={p.meta.floorCpm} />
                      <FieldRow label="Monthly users" value={`${formatUsers(p.monthlyUsers)} (${p.monthlyUsers.toLocaleString('en-IN')})`} meta={p.meta.monthlyUsers} />
                      <FieldRow label="Gender split" value={`M ${p.genderSplit.male}% / F ${p.genderSplit.female}% / U ${p.genderSplit.unknown}%`} meta={p.meta.gender} />
                      <FieldRow label="Age bands" value={p.ageBands.map(a => `${a.band}: ${a.pct}%`).join(', ')} meta={p.meta.age} />
                      <FieldRow label="Household income" value={p.income.map(i => `${i.band.split(' ')[0]}: ${i.pct}%`).join(', ')} meta={p.meta.income} />
                      <FieldRow label="Affinities" value={p.affinities.join(', ')} meta={p.meta.affinities} />
                      <FieldRow label="Metro reach (Top 8)" value={`${formatUsers(metro)} (${Math.round(p.metroReachShare * 100)}% share)`} meta={p.meta.metroReach} />
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="drawer-section">
                <div className="drawer-section-title">Audience composition</div>
                <div className="two-col">
                  <div>
                    <div className="tiny muted" style={{ marginBottom: 10, fontWeight: 600 }}>Gender</div>
                    <div className="dist-list">
                      <DistRow label="Male" pct={p.genderSplit.male} fill="male" />
                      <DistRow label="Female" pct={p.genderSplit.female} fill="female" />
                      <DistRow label="Unknown" pct={p.genderSplit.unknown} fill="age" />
                    </div>
                    <div className="tiny muted" style={{ marginTop: 18, marginBottom: 10, fontWeight: 600 }}>Age bands</div>
                    <div className="dist-list">
                      {p.ageBands.map(a => <DistRow key={a.band} label={a.band} pct={a.pct} fill="age" />)}
                    </div>
                  </div>
                  <div>
                    <div className="tiny muted" style={{ marginBottom: 10, fontWeight: 600 }}>Household income (monthly)</div>
                    <div className="dist-list">
                      {p.income.map(i => <DistRow key={i.band} label={i.band.split(' (')[0]} pct={i.pct} fill="income" />)}
                    </div>
                    <div className="tiny muted" style={{ marginTop: 18, marginBottom: 10, fontWeight: 600 }}>Affinities</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {p.affinities.map(a => <span className="drawer-pill" key={a}>{a}</span>)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="drawer-section">
                <div className="drawer-section-title">Notes & quality</div>
                <div className="notes-box">
                  <p>{p.notes}</p>
                  {p.mergedFrom && p.mergedFrom.length > 0 && (
                    <p><strong style={{ color: 'var(--ink)', fontWeight: 600 }}>Merged records:</strong> {p.mergedFrom.join('; ')}. User counts were combined where records represent the same property across environments.</p>
                  )}
                  <p><strong style={{ color: 'var(--ink)', fontWeight: 600 }}>Source:</strong> <a className="source-link" href={p.sourceUrl} target="_blank" rel="noreferrer">{p.sourceUrl}</a></p>
                  {p.qualityFlags.length > 0 ? (
                    <div className="flag-list">
                      {p.qualityFlags.map((f, i) => <div className="flag-item" key={i}>{f}</div>)}
                    </div>
                  ) : (
                    <div className="flag-list">
                      <div className="flag-item neutral">No quality flags. Values are within expected ranges and the property is India-focused.</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}

function FieldRow({ label, value, meta }: { label: string; value: string; meta: FieldMeta }) {
  return (
    <tr>
      <td className="field-name">{label}</td>
      <td className="field-val">{value}</td>
      <td><StatusPill meta={meta} /></td>
      <td><ConfBadge level={meta.confidence} /></td>
      <td className="field-method">{meta.method}{meta.source ? <span style={{ color: 'var(--ink-faint)' }}> (Source: {meta.source})</span> : ''}</td>
    </tr>
  );
}

function DistRow({ label, pct, fill }: { label: string; pct: number; fill: string }) {
  return (
    <div className="dist-row">
      <div className="dist-label" title={label}>{label}</div>
      <div className="dist-track"><div className={`dist-fill ${fill}`} style={{ width: `${pct}%` }} /></div>
      <div className="dist-val">{pct}%</div>
    </div>
  );
}
