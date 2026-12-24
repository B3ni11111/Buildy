import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { act } from '../backend';
import { fdate, fmt, fshort } from '../format';
import { debtAll, owedMe, pastDebt, payableAll } from '../money';
import { I, Kpi, Kpis, PageHead, StatePill, Toggle } from '../components/ui';
import { BalanceTab, CalcTab } from '../components/MoneyPages';
import { ComingSoon } from '../components/Demo';
import { PaymentSettingsForm, payValid, type PaySettings } from '../flows/Editors';

const PER_PAGE = 6;
const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

// Money has five tabs for the committee (monthly fees, balance, payment history, fee calculator, setup) and two for a resident.
const TABS: Record<'head' | 'resident', [string, string][]> = {
  head: [['', 'Monthly fees'], ['balance', 'Balance'], ['history', 'Payment history'], ['calc', 'Fee calculator'], ['setup', 'Payment setup']],
  resident: [['', 'Monthly fees'], ['history', 'Payment history']],
};

function MonthPicker({ months, at, set }: { months: any[]; at: number; set: (i: number) => void }) {
  return (
    <div className="mpick" role="group" aria-label="Month">
      <button type="button" aria-label="Previous month" disabled={at === 0} onClick={() => set(at - 1)}>{I.left}</button>
      <span>{months[at].label}</span>
      <button type="button" aria-label="Next month" disabled={at === months.length - 1} onClick={() => set(at + 1)}>{I.right}</button>
    </div>
  );
}

// 1-6 of 24 apartments, with page numbers
export function Pager({ total, page, set, what }: { total: number; page: number; set: (p: number) => void; what: string }) {
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const from = total ? page * PER_PAGE + 1 : 0, to = Math.min(total, page * PER_PAGE + PER_PAGE);
  return (
    <div className="pager2">
      <span>{`${from}–${to} of ${total} ${what}`}</span>
      {pages > 1 && (
        <div className="pager2-btns" role="group" aria-label="Pages">
          {Array.from({ length: pages }, (_, k) => <button key={k} type="button" aria-current={k === page ? 'page' : undefined} onClick={() => set(k)}>{k + 1}</button>)}
          <button type="button" aria-label="Next page" disabled={page >= pages - 1} onClick={() => set(page + 1)}>{I.right}</button>
        </div>)}
    </div>
  );
}

// The month has not been opened yet: nobody owes anything until the committee opens it (or its open day comes).
function OpenMonth() {
  const { mutate, toast, state } = useApp();
  const [busy, setBusy] = useState(false);
  return (
    <div className="panel note-banner">
      <div><b>{`${state.months[state.cur].label} is not open yet`}</b><span className="sub">Apartments start owing their fee when you open the month. {state.building.pay?.openMode === 'auto' ? `It also opens by itself on day ${state.building.pay.openDay}.` : 'Your setup opens months by hand.'}</span></div>
      <button className="tbtn primary tall" type="button" disabled={busy} onClick={async () => { setBusy(true); try { await mutate((b) => act.openMonth(b)); toast('Month opened'); } catch (e: any) { toast(e.message); } setBusy(false); }}>{busy ? 'Opening…' : 'Open this month'}</button>
    </div>
  );
}

// ---------------------------------------------------------------- committee: every apartment, who paid, one switch to mark it paid
function ApartmentsCard({ mi }: { mi: number }) {
  const { state, mutate, toast } = useApp();
  const [filter, setFilter] = useState<'all' | 'unpaid' | 'paid'>('all'), [q, setQ] = useState(''), [page, setPage] = useState(0);
  useEffect(() => { setPage(0); }, [filter, q, mi]);
  const C = state.cur, m = state.months[mi], N = state.apts.length, now = mi === C, live = now && m.opened;
  const rows = state.apts.map((p: any) => ({ p, paid: !!m.paid?.[p.i], got: m.got?.[p.i] ?? 0, fee: m.fees?.[p.i] ?? 0, on: m.paidOn?.[p.i] as string | null, late: !!m.late?.[p.i] }));
  const nPaid = rows.filter((r: any) => r.paid).length, nUnpaid = N - nPaid;
  const needle = q.trim().toLowerCase();
  const list = rows.filter((r: any) => (filter === 'all' || (filter === 'paid' ? r.paid : !r.paid)) && (!needle || r.p.name.toLowerCase().includes(needle) || String(r.p.apt) === needle));
  const pageRows = list.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  const safe = async (f: () => Promise<any>) => { try { await f(); } catch (e: any) { toast(e.message); } };
  return (
    <div className="panel tcard" id="aptCard">
      <div className="tcard-head">
        <h2>Apartments</h2>
        <div className="tcard-actions">
          <button className="tbtn" type="button" disabled={!live || nUnpaid === 0} onClick={() => safe(async () => { await mutate((b) => act.markAllPaid(b)); toast(`All ${N} apartments marked paid`); })}>Mark all paid</button>
          <button className="tbtn primary" type="button" disabled={!live || nUnpaid === 0} onClick={() => safe(async () => { const r = await mutate((b) => act.remind(b)); toast(r.count ? `Reminder sent to ${r.count} unpaid ${r.count === 1 ? 'apartment' : 'apartments'}` : 'Everyone already paid'); })}>{I.bell}{`Remind ${nUnpaid} unpaid`}</button>
        </div>
      </div>
      <div className="tools">
        <label className="tsearch">{I.search}<input placeholder="Search apartment or resident" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="fpills" role="group" aria-label="Show">
          {([['all', 'All', N], ['unpaid', 'Unpaid', nUnpaid], ['paid', 'Paid', nPaid]] as const).map(([k, l, n]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{`${l} ${n}`}</button>)}
        </div>
      </div>
      <div className="tbl" style={{ '--tcols': 'minmax(0,1.27fr) minmax(0,.5fr) minmax(0,1fr) minmax(0,.45fr)' } as any}>
        <div className="tbl-head"><span>Apartment / Resident</span><span>Monthly fee</span><span>Status</span><span className="end">Mark as paid</span></div>
        {pageRows.length ? pageRows.map((r: any) => (
          <div className="tbl-row" key={r.p.i}>
            <span className="who"><i className="num">{r.p.apt}</i><b>{r.p.name}</b></span>
            <span className="fee">{fmt(r.fee)}</span>
            <span title={r.paid && r.on ? `${r.late ? 'Paid late' : 'Paid'} · ${fshort(r.on)}` : undefined}>
              {r.paid ? <StatePill kind="paid">Paid</StatePill> : r.got > 0 ? <StatePill kind="part">Part paid</StatePill> : !m.opened ? <StatePill kind="unpaid">Not open</StatePill> : <StatePill kind={now ? 'unpaid' : 'overdue'}>{now ? 'Unpaid' : 'Overdue'}</StatePill>}
            </span>
            <span className="end"><Toggle on={r.paid} label={`Apt ${r.p.apt} · ${r.p.name}, ${r.paid ? 'paid' : 'unpaid, tap to mark paid'}`} disabled={!live || r.paid} onChange={() => safe(() => mutate((b) => act.markPaid(b, r.p.id)))} /></span>
          </div>)) : <div className="tbl-empty">{needle || filter !== 'all' ? 'No apartment matches.' : 'No apartments yet. Add residents in People.'}</div>}
      </div>
      <Pager total={list.length} page={page} set={setPage} what="apartments" />
    </div>
  );
}

function FeesCommittee({ mi }: { mi: number }) {
  const { state, go } = useApp();
  const m = state.months[mi], N = state.apts.length, now = mi === state.cur;
  const pct = m.total ? (m.collected / m.total) * 100 : 0, debt = state.balance?.debtSum ?? 0;
  return (
    <>
      {now && !m.opened && <OpenMonth />}
      <Kpis cols="1.55fr 1fr 1.05fr">
        <Kpi label={now ? 'Collected this month' : `Collected in ${m.short}`} value={fmt(m.collected)} of={`of ${fmt(m.total)}`} bar={pct} sub={`${m.paidCount} of ${N} apartments paid`} />
        <Kpi label={now ? 'Remaining this month' : `Remaining in ${m.short}`} value={fmt(m.total - m.collected)} sub={plural(N - m.paidCount, 'apartment unpaid', 'apartments unpaid')} />
        <Kpi label="Past-month debt" value={fmt(debt)} sub={<button className="kpi-link" type="button" onClick={() => go('money/balance')}>Review debtors in Balance</button>} />
      </Kpis>
      <ApartmentsCard mi={mi} />
    </>
  );
}

// ---------------------------------------------------------------- resident: their own months, with one button to pay
function FeesResident() {
  const { state, show, isAdmin } = useApp();
  const C = state.cur, cur = state.months[C], debt = debtAll(state), pd = pastDebt(state), owedNow = owedMe(cur), payNow = cur.mine.payable;
  const pct = cur.mine.fee ? (cur.mine.got / cur.mine.fee) * 100 : 0, pay = payableAll(state);
  const rows = [...state.months.keys()].reverse() as number[];
  const others: any[] = state.myApts.filter((a: any) => !a.isPayer);
  return (
    <>
      <Kpis cols="1.55fr 1fr 1.05fr">
        <Kpi label="Paid this month" value={fmt(cur.mine.got)} of={`of ${fmt(cur.mine.fee)}`} bar={pct} sub={!cur.opened ? `${cur.short} is not open yet` : owedNow > 0 ? `${cur.short} is not fully paid yet` : 'Your fee is paid. Thank you'} />
        <Kpi label="Remaining this month" value={fmt(owedNow)} sub={owedNow > 0 ? 'You can pay any day this month' : 'Nothing to pay now'} />
        <Kpi label="Past-month debt" value={fmt(pd)} sub={pd > 0 ? 'Overdue from earlier months' : 'You are up to date'} />
      </Kpis>
      <div className="panel tcard">
        <div className="tcard-head">
          <h2>Your months</h2>
          <div className="tcard-actions">
            {payNow > 0 && <button className="tbtn" type="button" onClick={() => show('part', { nonce: Date.now() })}>Pay part</button>}
            {pay > 0 && <button className="tbtn primary" type="button" onClick={() => show('pay', { nonce: Date.now() })}>{`Pay ${fmt(pay)}${isAdmin ? ' · demo' : ''}`}</button>}
          </div>
        </div>
        <div className="tbl" style={{ '--tcols': 'minmax(0,1.27fr) minmax(0,.5fr) minmax(0,1fr) minmax(0,.45fr)' } as any}>
          <div className="tbl-head"><span>Month</span><span>Monthly fee</span><span>Status</span><span className="end" /></div>
          {rows.map((i) => {
            const x = state.months[i], o = owedMe(x), past = i < C;
            return (
              <div className="tbl-row" key={x.key}>
                <span className="who"><b>{x.label}</b>{i === C ? <span className="tag">This month</span> : null}</span>
                <span className="fee">{fmt(x.mine.fee)}</span>
                <span title={x.mine.paid && x.mine.paidOn ? `${x.mine.late ? 'Paid late' : 'Paid'} · ${fshort(x.mine.paidOn)}` : undefined}>
                  {!x.opened ? <StatePill kind="unpaid">Not open yet</StatePill> : x.mine.paid ? <StatePill kind="paid">Paid</StatePill> : x.mine.got > 0 ? <StatePill kind="part">{`Part paid · ${fmt(o)} left`}</StatePill> : <StatePill kind={past ? 'overdue' : 'unpaid'}>{past ? 'Overdue' : 'Unpaid'}</StatePill>}
                </span>
                <span className="end">{x.mine.payable > 0 ? <button className="tbtn small" type="button" aria-label={`${x.label}, tap to pay`} onClick={() => show('pay', { only: i, nonce: Date.now() })}>Pay</button> : null}</span>
              </div>);
          })}
        </div>
        {others.length > 0 && <p className="sub tcard-note">{others.map((a: any) => `Apt ${a.number} is paid by ${a.payer?.name ?? 'someone else'}.`).join(' ')}</p>}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- payment history: a resident's own payments, or the committee's payments received in the chosen month
function HistoryTab({ mi }: { mi: number }) {
  const { state, role, show } = useApp();
  const [page, setPage] = useState(0);
  useEffect(() => { setPage(0); }, [mi, role]);
  if (role === 'head') {
    const m = state.months[mi];
    const rows = state.apts.map((p: any) => ({ p, got: m.got?.[p.i] ?? 0, on: m.paidOn?.[p.i] as string | null, late: !!m.late?.[p.i], paid: !!m.paid?.[p.i] }))
      .filter((r: any) => r.got > 0).sort((a: any, b: any) => Date.parse(b.on || 0 as any) - Date.parse(a.on || 0 as any));
    const total = rows.reduce((a: number, r: any) => a + r.got, 0), shown = rows.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
    return (
      <>
        <Kpis cols="1.55fr 1fr 1.05fr">
          <Kpi label={`Received in ${m.short}`} value={fmt(total)} of={`of ${fmt(m.total)}`} bar={m.total ? (total / m.total) * 100 : 0} sub={`${plural(rows.length, 'payment', 'payments')}`} />
          <Kpi label="Paid late" value={rows.filter((r: any) => r.late).length} sub="Paid after the month ended" />
          <Kpi label="Still to come" value={fmt(m.total - m.collected)} sub={plural(state.apts.length - m.paidCount, 'apartment unpaid', 'apartments unpaid')} />
        </Kpis>
        <div className="panel tcard">
          <div className="tcard-head"><h2>Payments received</h2></div>
          <div className="tbl" style={{ '--tcols': 'minmax(0,1.27fr) minmax(0,.5fr) minmax(0,1fr) minmax(0,.45fr)' } as any}>
            <div className="tbl-head"><span>Apartment / Resident</span><span>Paid on</span><span>Status</span><span className="end">Amount</span></div>
            {shown.length ? shown.map((r: any) => (
              <div className="tbl-row" key={r.p.i}>
                <span className="who"><i className="num">{r.p.apt}</i><b>{r.p.name}</b></span>
                <span className="fee">{r.on ? fshort(r.on) : '—'}</span>
                <span>{r.paid ? <StatePill kind="paid">{r.late ? 'Paid late' : 'Paid'}</StatePill> : <StatePill kind="part">Part paid</StatePill>}</span>
                <span className="end fee">{fmt(r.got)}</span>
              </div>)) : <div className="tbl-empty">No payments in {m.short} yet.</div>}
          </div>
          <Pager total={rows.length} page={page} set={setPage} what="payments" />
        </div>
      </>
    );
  }
  const txs: any[] = state.txs, shown = txs.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  return (
    <div className="panel tcard">
      <div className="tcard-head"><h2>Your payments</h2></div>
      <div className="tbl" style={{ '--tcols': 'minmax(0,1.27fr) minmax(0,.5fr) minmax(0,1fr) minmax(0,.45fr)' } as any}>
        <div className="tbl-head"><span>Date</span><span>Reference</span><span>Status</span><span className="end">Amount</span></div>
        {shown.length ? shown.map((t: any) => (
          <button className="tbl-row click" type="button" key={t.id} onClick={() => show('tx', { tx: t, fresh: false })}>
            <span className="who"><b>{fdate(t.t)}</b></span>
            <span className="fee">{t.ref.length > 14 ? t.ref.slice(0, 12) + '…' : t.ref}</span>
            <span><StatePill kind="paid">Paid</StatePill></span>
            <span className="end fee">{fmt(t.amount)}</span>
          </button>)) : <div className="tbl-empty">No payments yet.</div>}
      </div>
      <Pager total={txs.length} page={page} set={setPage} what="payments" />
    </div>
  );
}

// How months open and what an apartment pays by default. Changing the fee here does not touch what each apartment already owes.
function SetupTab() {
  const { state, mutate, toast } = useApp();
  const saved: PaySettings = state.building.pay;
  const [p, setP] = useState<PaySettings>(saved), [busy, setBusy] = useState(false);
  useEffect(() => { setP(saved); }, [JSON.stringify(saved)]);   // eslint-disable-line
  const dirty = JSON.stringify(p) !== JSON.stringify(saved);
  return (
    <div className="panel setup-card">
      <div className="tcard-head"><h2>Payment setup</h2></div>
      <p className="sub">These are the defaults for the building. You can still change the fee of each apartment in the fee calculator.</p>
      <PaymentSettingsForm value={p} onChange={setP} />
      <div className="row-actions"><button className="tbtn primary tall" type="button" disabled={!dirty || !payValid(p) || busy} onClick={async () => { setBusy(true); try { await mutate((b) => act.saveSettings(b, p)); toast('Payment setup saved'); } catch (e: any) { toast(e.message); } setBusy(false); }}>{busy ? 'Saving…' : 'Save'}</button>{dirty && <button className="tbtn tall quiet" type="button" onClick={() => setP(saved)}>Undo changes</button>}</div>
    </div>
  );
}

export default function Money() {
  const { state, role, sub, go } = useApp();
  const C = state?.cur ?? 0;
  const [mi, setMi] = useState(C);
  const bid = state?.building.id;
  useEffect(() => { setMi(state?.cur ?? 0); }, [bid, role, state?.cur]);   // eslint-disable-line
  if (!state) return <section className="view money-view" />;
  const head = role === 'head', tabs = TABS[head ? 'head' : 'resident'];
  const tab = tabs.some(([k]) => k === sub) ? sub : '';
  const showMonth = head && (tab === '' || tab === 'history');
  return (
    <section className="view money-view">
      <PageHead compact crumbs={[[state.building.name, 'home'], ['Money']]} title="Money" sub="Track monthly fees and keep every apartment up to date."
        right={showMonth ? <MonthPicker months={state.months} at={Math.min(mi, state.months.length - 1)} set={setMi} /> : undefined} />
      <ComingSoon>
      <div className="mtabs" role="tablist" aria-label="Money">
        {tabs.map(([k, l]) => <button key={k} className="mtab" type="button" role="tab" aria-current={tab === k ? 'page' : undefined} onClick={() => go(k ? 'money/' + k : 'money')}>{l}</button>)}
      </div>
      {tab === '' && (head ? <FeesCommittee mi={Math.min(mi, state.months.length - 1)} /> : <FeesResident />)}
      {tab === 'history' && <HistoryTab mi={Math.min(mi, state.months.length - 1)} />}
      {tab === 'balance' && head && <BalanceTab />}
      {tab === 'calc' && head && <CalcTab />}
      {tab === 'setup' && head && <SetupTab />}
      </ComingSoon>
    </section>
  );
}
