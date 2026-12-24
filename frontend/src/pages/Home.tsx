import type { ReactNode } from 'react';
import { useApp } from '../store';
import { ago, fmt, fshort } from '../format';
import { debtAll, myMonthLine, owedMe, pastDebt, payableAll } from '../money';
import { act } from '../backend';
import { I, Kpi, Kpis, PageHead } from '../components/ui';
import { ST } from './Issues';
import { ext, useIsNew } from './Documents';
import { ComingSoon, useDemo } from '../components/Demo';

// Home is a summary of the state of the building: three figures, what needs attention, and what changed lately.
// Nothing here repeats the menu: every row opens the thing it talks about.

const MAX_ATTENTION = 4, MAX_ACTIVITY = 4;
const day = (iso: string) => (ago(iso) === 'just now' || ago(iso) === 'today' ? 'Today' : fshort(iso));
const last = (x: any) => x.changedAt || x.createdAt;
const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

interface Att { key: string; icon: ReactNode; title: string; sub: string; pill: string; note: string; go: () => void }

export default function Home() {
  const { state, role, go, show, mutate } = useApp();
  const { here: demoHere } = useDemo();
  const isNew = useIsNew();
  if (!state) return <section className="view home-view" />;
  const head = role === 'head', C = state.cur, m = state.months[C], N = state.aptCount;
  const hr = new Date().getHours();
  const greet = (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + ', ' + state.me.name.split(' ')[0];

  // ---- the three figures
  const issuesLive = state.issues.filter((x: any) => x.st === 'open' || x.st === 'progress');
  const nOpen = issuesLive.filter((x: any) => x.st === 'open').length, nProg = issuesLive.length - nOpen;
  const nNew = state.docs.filter(isNew).length;
  let money: ReactNode;
  if (head) {
    const pct = m.total ? (m.collected / m.total) * 100 : 0;
    money = <Kpi label={`${m.short} collections`} value={fmt(m.collected)} of={`of ${fmt(m.total)}`} bar={pct} sub={m.opened ? `${m.paidCount} of ${N} apartments paid` : 'This month is not open yet'} />;
  } else {
    const pct = m.mine.fee ? (m.mine.got / m.mine.fee) * 100 : 0;
    money = <Kpi label={`Your ${m.short} fee`} value={fmt(m.mine.got)} of={`of ${fmt(m.mine.fee)}`} bar={pct} sub={myMonthLine(state, C)} />;
  }

  // ---- what needs attention
  const att: Att[] = [];
  const attIssues = state.issues.filter((x: any) => (head ? x.st === 'open' : x.mine && (x.st === 'open' || x.st === 'progress'))).sort((a: any, b: any) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  // Money items only where payments work (the demo building); real buildings show payments as coming soon.
  if (!demoHere) { /* nothing about fees */ } else if (head) {
    const unpaid = state.apts.length - m.paidCount;
    if (!m.opened) att.push({ key: 'closed', icon: I.clock, title: `${m.label} is not open yet`, sub: 'Open it so apartments start owing the fee', pill: 'To do', note: 'Monthly fees', go: () => go('money') });
    else if (unpaid > 0) att.push({ key: 'unpaid', icon: I.clock, title: `${plural(unpaid, 'apartment', 'apartments')} still unpaid`, sub: `${fmt(m.total - m.collected)} remaining for ${m.short}`, pill: 'Unpaid', note: 'Monthly fees', go: () => go('money') });
  } else {
    const owed = state.months.filter((x: any) => owedMe(x) > 0).length, all = debtAll(state), pd = pastDebt(state);
    if (all > 0) att.push({ key: 'owe', icon: I.clock, title: `${plural(owed, 'month', 'months')} to pay`, sub: `${fmt(all)} in total`, pill: pd > 0 ? 'Overdue' : 'Due', note: 'Monthly fees', go: () => (payableAll(state) > 0 ? show('pay', { nonce: Date.now() }) : go('money')) });
  }
  if (demoHere) state.notes.filter((n: any) => !n.readAt).slice(0, 2).forEach((n: any) => att.push({ key: 'n' + n.id, icon: I.bell, title: 'Payment reminder', sub: n.text, pill: 'Reminder', note: ago(n.createdAt), go: async () => { try { await mutate(() => act.readNotes()); } catch { /* the page still opens */ } go('money'); } }));
  attIssues.forEach((x: any) => att.push({ key: 'i' + x.id, icon: I.issues, title: x.title, sub: `${x.where} · ${x.who}`, pill: ST[x.st][1], note: `Reported ${ago(x.createdAt)}`, go: () => show('issue', { id: x.id }) }));
  const shownAtt = att.slice(0, MAX_ATTENTION), hiddenAtt = att.length - shownAtt.length;
  const debt = head ? (state.balance?.debtSum ?? 0) : pastDebt(state);

  // ---- what changed lately (not what is already listed above)
  const inAtt = new Set(attIssues.map((x: any) => x.id));
  const events = [
    ...state.issues.filter((x: any) => !inAtt.has(x.id)).map((x: any) => ({ key: 'i' + x.id, t: Date.parse(last(x)), live: x.st === 'progress', icon: x.st === 'closed' ? I.checkBig : x.st === 'progress' ? I.clock : I.issues,
      title: x.title, sub: `${ST[x.st][1]} · ${x.where}`, date: day(last(x)), go: () => show('issue', { id: x.id }) })),
    ...state.docs.map((d: any) => ({ key: 'd' + d.id, t: Date.parse(d.date), live: false, icon: I.docs, title: d.name,
      sub: d.by === 'committee' ? 'Document added by the committee' : `Document added by ${d.mine ? 'you' : d.who}`, date: `${fshort(d.date)} · ${ext(d.file)}`, go: () => show('doc', { id: d.id }) })),
  ].sort((a, b) => b.t - a.t).slice(0, MAX_ACTIVITY);

  return (
    <section className="view home-view">
      <PageHead crumbs={[[state.building.name, 'home'], ['Home']]} title={greet} sub={`Your building at a glance · ${m.label}`} />
      <Kpis id="statsCard">
        <ComingSoon compact>{money}</ComingSoon>
        <Kpi label="Active issues" value={issuesLive.length} sub={`${nOpen} open · ${nProg} in progress`} />
        <Kpi label="New documents" value={nNew} sub="Since your last visit" />
      </Kpis>

      <div className="home-grid">
        <div className="panel att" id="attnCard">
          <div className="att-head">
            <div><h2>Needs attention</h2><p>{att.length ? 'A few things to follow up on.' : 'Nothing is waiting for you.'}</p></div>
            {att.length > 0 && <span className="count-pill">{plural(att.length, 'item', 'items')}</span>}
          </div>
          <div className="att-list">
            {shownAtt.length ? shownAtt.map((a) => (
              <button className="att-row" type="button" key={a.key} onClick={a.go}>
                <span className="tile-ic">{a.icon}</span>
                <span className="att-main"><b>{a.title}</b><span className="att-sub">{a.sub}</span><span className="att-tags"><i className="pill">{a.pill}</i><span>{a.note}</span></span></span>
                {I.chev}
              </button>))
              : <div className="att-empty"><span className="tile-ic live">{I.checkBig}</span><span>All clear. New things that need you will show up here.</span></div>}
            {hiddenAtt > 0 && <button className="att-more" type="button" onClick={() => go('issues')}>{`${hiddenAtt} more in Issues`}{I.right}</button>}
          </div>
          {demoHere && <div className="att-foot"><span>Past-month debt</span><b>{fmt(debt)}</b></div>}
        </div>

        <div className="activity" id="activityCard">
          <h2>Recent activity</h2><p>What changed around the building.</p>
          <div className="act-list">
            {events.length ? events.map((e) => (
              <button className="act-row" type="button" key={e.key} onClick={e.go}>
                <span className={'tile-ic sm' + (e.live ? ' live' : '')}>{e.icon}</span>
                <span className="act-main"><b>{e.title}</b><span className="act-sub">{e.sub}</span><span className="act-date">{e.date}</span></span>
              </button>)) : <span className="act-sub">Nothing yet.</span>}
          </div>
        </div>
      </div>

      <footer className="home-foot"><span>{`${state.building.address}, ${state.building.city}`}</span><span>{`${state.building.floors} floors · ${N} apartments`}</span></footer>
    </section>
  );
}
