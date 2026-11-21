import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { useApp } from '../store';

const S = (d: ReactNode, size = 24, sw = 2.1, extra: Record<string, unknown> = {}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...extra}>{d}</svg>
);
export const I = {
  home: S(<path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />),
  money: S(<><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5A8.5 8.5 0 0 1 20.5 12H12z" fill="currentColor" stroke="none" /></>),
  issues: S(<><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.01" /></>),
  docs: S(<><path d="M7 3.5h7l4.5 4.5V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z" /><path d="M14 3.5V8h4.5M9 12.5h6M9 16h6" /></>),
  people: S(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" /><path d="M16 5a3.5 3.5 0 0 1 0 7M18 14.8c1.7.7 3 2.4 3.5 5.2" /></>),
  settings: S(<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>),
  help: S(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17v.01" /></>),
  plus: S(<path d="M12 5v14M5 12h14" />, 22, 2.8),
  back: S(<path d="M15 6l-6 6 6 6" />, 20, 2.4),
  chev: S(<path d="M9 6l6 6-6 6" />, 18, 2.4, { className: 'chev' }),
  close: S(<path d="M6 6l12 12M18 6L6 18" />, 20, 2.4),
  list: S(<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />, 18, 2.4),
  check: S(<path d="M5 12.5l4.5 4.5L19 7.5" />, 14, 3.4, { stroke: '#FFFFFF' }),
  checkBig: S(<path d="M5 12.5l4.5 4.5L19 7.5" />, 46, 3.2),
  xBig: S(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />, 40, 3.2),
  key: S(<><circle cx="8" cy="15" r="4" /><path d="M11 12l8-8M16 7l3 3" /></>, 20, 2.2),
  copy: S(<><rect x="8" y="8" width="11" height="11" rx="2.5" /><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4H6.5A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" /></>, 20, 2.2),
  download: S(<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" />, 20, 2.4),
  upload: S(<path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 19h14" />, 16, 2.4),
  clip: S(<><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" /></>, 20, 2.2),
  calc: S(<><rect x="5" y="3" width="14" height="18" rx="3" /><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01" /></>, 22, 2),
  bell: S(<><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" /></>, 22, 2),
  wallet: S(<><path d="M3.5 8.5a3 3 0 0 1 3-3H18a2.5 2.5 0 0 1 2.5 2.5v10.5a2 2 0 0 1-2 2h-12a3 3 0 0 1-3-3z" /><path d="M3.5 8.5a3 3 0 0 0 3 3h14M16 15.5h.01" /></>, 22, 2),
  markAll: S(<><path d="M2.5 12.5l4 4L15 8" /><path d="M10.5 16.5L19 8" /></>, 22, 2.2),
  down: S(<path d="M6 9l6 6 6-6" />, 18, 2.6),
  up: S(<path d="M6 15l6-6 6 6" />, 18, 2.6),
  left: S(<path d="M15 6l-6 6 6 6" />, 18, 2.6),
  right: S(<path d="M9 6l6 6-6 6" />, 18, 2.6),
  clock: S(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>, 28, 2.4),
  search: S(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>, 18, 2.2),
  pin: S(<><circle cx="12" cy="12" r="9" /></>, 14),
  building: S(<><path d="M5 20.5V4.5A1.5 1.5 0 0 1 6.5 3h8A1.5 1.5 0 0 1 16 4.5v16" /><path d="M16 9h2.5a1.5 1.5 0 0 1 1.5 1.5v10M3.5 20.5h17M9 7.5h3M9 11h3M9 14.5h3" /></>),
  expand: S(<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />, 18, 2.2),
  checkSm: S(<path d="M5 12.5l4.5 4.5L19 7.5" />, 14, 3.2),
  warn: S(<><path d="M12 4l9 15.5H3z" /><path d="M12 10v4M12 17v.01" /></>, 22, 2.1),
};
export const Chev = () => I.chev;

// A page that takes the place of its section's list (#docs/104, #issues/3, #residents): it brings its own header.
export function Page({ name, children }: { name: string; children: ReactNode }) {
  const { open } = useApp();
  if (!open[name]) return null;
  return <section className="view sub-view" id={name + 'Page'}>{children}</section>;
}

// The header every page has: where you are (building / section / page), the title, one line about it, and actions on the right.
export type Crumb = [label: string, to?: string];
export function PageHead({ crumbs, title, sub, right, compact }: { crumbs: Crumb[]; title: ReactNode; sub?: ReactNode; right?: ReactNode; compact?: boolean }) {
  const { go } = useApp();
  return (
    <header className={'phead' + (compact ? ' compact' : '')}>
      <nav className="crumbs" aria-label="You are here">
        {crumbs.map(([label, to], i) => (
          <Fragment key={i}>
            {i > 0 && <span className="crumb-sep" aria-hidden="true">/</span>}
            {to && i < crumbs.length - 1 ? <button type="button" onClick={() => go(to)}>{label}</button> : <span className={i === crumbs.length - 1 ? 'crumb-now' : ''}>{label}</span>}
          </Fragment>))}
      </nav>
      <div className="phead-row">
        <div className="phead-text"><h1>{title}</h1>{sub ? <p className="phead-sub">{sub}</p> : null}</div>
        {right ? <div className="phead-right">{right}</div> : null}
      </div>
    </header>
  );
}

// A strip of figures (two or three columns split by thin lines): the summary at the top of Home and Money.
export function Kpis({ children, cols, id }: { children: ReactNode; cols?: string; id?: string }) {
  return <div className="kpis" id={id} style={cols ? ({ '--cols': cols } as CSSProperties) : undefined}>{children}</div>;
}
export function Kpi({ label, value, of, bar, sub }: { label: string; value: ReactNode; of?: string; bar?: number; sub?: ReactNode }) {
  return (
    <div className="kpi">
      <span className="kpi-l">{label}</span>
      <div className="kpi-v"><b>{value}</b>{of ? <span>{of}</span> : null}</div>
      {bar != null ? <div className="kpi-bar" aria-hidden="true"><i style={{ width: Math.max(0, Math.min(100, bar)) + '%' }} /></div> : null}
      {sub ? <span className="kpi-s">{sub}</span> : null}
    </div>
  );
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange?: () => void; label: string; disabled?: boolean }) {
  return <button className="switch" type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange} />;
}

// Paid / Unpaid / Part paid / Overdue / Open / In progress / Resolved
export function StatePill({ kind, children }: { kind: 'paid' | 'unpaid' | 'part' | 'overdue' | 'open' | 'progress' | 'closed' | 'denied'; children: ReactNode }) {
  return <span className={'spill ' + kind}>{kind === 'paid' || kind === 'closed' ? I.checkSm : null}{children}</span>;
}

// A centred dialog (the prototype's bottom sheets).
export function Modal({ name, children, labelledBy }: { name: string; children: ReactNode; labelledBy?: string }) {
  const { open, hide } = useApp();
  return (
    <>
      <div className={'backdrop modal-backdrop' + (open[name] ? ' open' : '')} onClick={() => hide(name)} />
      <div className={'sheet' + (open[name] ? ' open' : '')} id={name + 'Sheet'} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
        <button className="icon-btn sm sheet-x" type="button" aria-label="Close" onClick={() => hide(name)}>{I.close}</button>
        {children}
      </div>
    </>
  );
}

export function Ring({ pct, size = 200, r = 84, stroke = 18 }: { pct: number; size?: number; r?: number; stroke?: number }) {
  const RC = 2 * Math.PI * r, c = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ display: 'block', maxWidth: '100%', height: 'auto' }}>
      <circle className="track" cx={c} cy={c} r={r} fill="none" strokeWidth={stroke} />
      <circle className="arc" cx={c} cy={c} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={RC} strokeDashoffset={RC * (1 - Math.min(100, pct) / 100)} transform={`rotate(-90 ${c} ${c})`} />
    </svg>
  );
}
