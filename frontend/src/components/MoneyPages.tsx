import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../store';
import { act, payMonths } from '../backend';
import { fmt, fdate, ftime } from '../format';
import { num, pastDebt, shares } from '../money';
import { I, Kpi, Kpis, Modal } from './ui';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// One receipt for the dialog out of the payments just made (a payment over several apartments has one receipt each)
function receipt(s: any, refs: string[]) {
  const mine = s.txs.filter((t: any) => refs.includes(t.ref));
  if (!mine.length) return { ref: refs.join(', '), t: new Date().toISOString(), amount: 0, apt: '', covers: [] };
  const covers = new Map<string, number>();
  mine.forEach((t: any) => t.covers.forEach((c: any) => covers.set(c.label, (covers.get(c.label) ?? 0) + c.amt)));
  return { ref: mine.map((t: any) => t.ref).join(', '), t: mine[0].t, amount: mine.reduce((a: number, t: any) => a + t.amount, 0), apt: [...new Set(mine.map((t: any) => t.apt))].join(', '), covers: [...covers].map(([label, amt]) => ({ label, amt })) };
}

// ---------------------------------------------------------------- paying: the coin screen, then a receipt or a short failed screen
function usePay() {
  const { state, refresh, bid, show, hide, setCoin, flags, reloadBuildings } = useApp();
  return async function runPay(amount: number, picks: number[], partial: boolean, closeName: string) {
    if (amount <= 0 || !state) return;
    const total = picks.reduce((a, i) => a + state.months[i].mine.payable, 0);
    setCoin(true);
    try {
      if (flags.pay === 'fail') {   // an admin forcing the failed screen: nothing is sent to the server
        await sleep(1700); setCoin(false); hide(closeName);
        show('tx', { fail: { amount, reason: 'The card was declined', months: picks, partial } }); return;
      }
      const [refs] = await Promise.all([payMonths(bid, state, picks, amount < total ? amount : undefined), sleep(1700)]);
      const s = await refresh(); reloadBuildings().catch(() => {});
      setCoin(false); hide(closeName);
      show('tx', { tx: receipt(s ?? state, refs), fresh: true });
    } catch (e: any) { setCoin(false); (window as any).toast?.(e.message || 'Something went wrong'); }
  };
}

export function PayDialog() {
  const { state, props, open } = useApp();
  const runPay = usePay();
  const p = props.pay || {};
  const [pick, setPick] = useState<number[]>([]);
  const owedList = useMemo(() => (state && state.role === 'resident' ? state.months.map((m: any, i: number) => ({ m, i, o: m.mine.payable })).filter((x: any) => x.o > 0 && (p.only == null || x.i === p.only)) : []), [state, p.only]);   // eslint-disable-line
  useEffect(() => {
    if (!open.pay || !state) return;
    let ids = owedList.map((x: any) => x.i);
    if (p.retry) { const keep = ids.filter((i: number) => p.retry.includes(i)); if (keep.length) ids = keep; }
    setPick(ids);
  }, [open.pay, p.nonce]);   // eslint-disable-line
  if (!state || state.role !== 'resident') return <Modal name="pay" labelledBy="payTitle"><h2 id="payTitle">Pay</h2></Modal>;
  const C = state.cur;
  const total = pick.reduce((a, i) => a + (state.months[i]?.mine.payable ?? 0), 0);
  const amount = p.amount ? Math.min(p.amount, total) : total;
  return (
    <Modal name="pay" labelledBy="payTitle">
      <h2 id="payTitle">Pay</h2>
      <div className="group-title">What to pay</div>
      <div className="group">
        {owedList.map(({ m, i, o }: any) => (
          <button className="row" type="button" key={m.key} aria-pressed={pick.includes(i)} onClick={() => setPick((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))}>
            <span className="pick">{I.check}</span>
            <span className="row-main"><span className="row-title">{m.label}</span><span className="row-sub">{m.mine.got > 0 ? fmt(m.mine.got) + ' paid' : i === C ? 'This month' : 'Overdue'}</span></span>
            <span className="row-amt">{fmt(o)}</span>
          </button>
        ))}
      </div>
      <div className="calc-bar"><button className="btn btn-dark" type="button" disabled={amount <= 0} onClick={() => runPay(amount, pick, false, 'pay')}>{amount ? `Pay ${fmt(amount)}` : 'Pick a month to pay'}</button></div>
    </Modal>
  );
}

export function PartDialog() {
  const { state, props, open } = useApp();
  const runPay = usePay();
  const [val, setVal] = useState('');
  const p = props.part || {};
  const resident = state && state.role === 'resident';
  const owed = resident ? state.months[state.cur].mine.payable : 0;
  useEffect(() => { if (open.part) setVal(p.amount ? String(Math.min(p.amount, owed)) : ''); }, [open.part, p.nonce]);   // eslint-disable-line
  if (!resident) return <Modal name="part" labelledBy="partTitle"><h2 id="partTitle">Pay part</h2></Modal>;
  const a = Math.min(Math.round(num(val)), owed), pd = pastDebt(state);
  return (
    <Modal name="part" labelledBy="partTitle">
      <h2 id="partTitle">Pay part</h2>
      {pd > 0 && <div className="debt-slot"><span className="debt-line">You have {fmt(pd)} in debt from earlier months</span></div>}
      <div className="card calc-card"><span className="label">{state.months[state.cur].label}</span><b className="big">{fmt(owed)}</b><span className="sub">To pay this month</span></div>
      <div className="card calc-card">
        <label className="label" htmlFor="partAmount">How much do you pay now?</label>
        <div className="calc-field"><span className="cur">₪</span><input id="partAmount" inputMode="numeric" autoComplete="off" placeholder="0" value={val} onChange={(e) => { const n = Math.round(num(e.target.value)); setVal(n > owed ? String(owed) : e.target.value); }} /></div>
        <div className="places">{[25, 50, 75].map((pc) => <button key={pc} className="place" type="button" onClick={() => setVal(String(Math.max(1, Math.round((owed * pc) / 100))))}>{pc}%</button>)}</div>
      </div>
      <div className="group-title">After this payment</div>
      <div className="group">
        <div className="row"><span className="row-main"><span className="row-title">Paid now</span></span><span className="row-val">{fmt(a)}</span></div>
        <div className="row"><span className="row-main"><span className="row-title">Stays as debt</span></span><span className="row-val">{fmt(owed - a)}</span></div>
      </div>
      <p className="sub part-note">The rest stays as debt. You can pay it any day, this month or later.</p>
      <div className="calc-bar"><button className="btn btn-dark" type="button" disabled={a <= 0} onClick={() => runPay(a, [state.cur], true, 'part')}>Pay {fmt(a)}</button></div>
    </Modal>
  );
}

// ---------------------------------------------------------------- receipt, failed screen, payment details (one dialog, three looks)
export function TxDialog() {
  const { props, hide, show, isAdmin } = useApp();
  const p = props.tx || {};
  const fail = p.fail, tx = p.tx;
  if (!fail && !tx) return <Modal name="tx"><div /></Modal>;
  const drow = (k: string, v: string) => <div className="row" key={k}><span className="row-main"><span className="row-title">{k}</span></span><span className="row-val" dir="ltr">{v}</span></div>;
  const ok = !fail;
  return (
    <Modal name="tx" labelledBy="txTitle">
      <div className="tx-hero">
        <div className={'tx-badge ' + (ok ? 'ok' : 'fail')}>{ok ? I.checkBig : I.xBig}</div>
        <h2 id="txTitle">{ok ? (p.fresh ? 'Payment confirmed' : 'Payment') : 'Payment failed'}</h2>
        <b className="tx-amount">{fmt(ok ? tx.amount : fail.amount)}</b>
        <span className="chip">{ok ? 'Paid' : 'Not charged'}</span>
      </div>
      <div className="group-title">Details</div>
      <div className="group">
        {ok ? [drow('Date', fdate(tx.t) + ' · ' + ftime(tx.t)), drow('Reference', tx.ref), drow('Method', 'Card' + (isAdmin ? ' · demo' : '')), drow('Apartment', 'Apt ' + tx.apt)] : [drow('Reason', fail.reason), drow('Charged', fmt(0))]}
      </div>
      {ok && tx.covers.length > 0 && <>
        <div className="group-title">What it paid</div>
        <div className="group">{tx.covers.map((c: any) => <div className="row" key={c.label}><span className="row-main"><span className="row-title">{c.label}</span></span><span className="row-amt">{fmt(c.amt)}</span></div>)}</div>
      </>}
      <div className="calc-bar tx-bar">
        {ok ? <button className="btn btn-dark" type="button" onClick={() => hide('tx')}>Done</button> : <>
          <button className="btn btn-green" type="button" onClick={() => { hide('tx'); if (fail.partial) show('part', { amount: fail.amount, nonce: Date.now() }); else show('pay', { retry: fail.months, nonce: Date.now() }); }}>Try again</button>
          <button className="btn btn-white" type="button" onClick={() => hide('tx')}>Back</button></>}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- committee: balance and debts (a tab of Money)
export function BalanceTab() {
  const { state } = useApp();
  const b = state?.balance;
  if (!b) return null;
  const pct = b.total ? (b.collected / b.total) * 100 : 0;
  return (
    <>
      <Kpis cols="1.55fr 1fr 1.05fr">
        <Kpi label="Collected this month" value={fmt(b.collected)} of={`of ${fmt(b.total)}`} bar={pct} sub="Money in from the apartments" />
        <Kpi label="Open debts" value={fmt(b.debtSum)} sub={b.debts.length ? (b.debts.length === 1 ? '1 apartment' : b.debts.length + ' apartments') : 'From past months'} />
        <Kpi label="Fund balance" value={fmt(b.fund)} sub="Money in minus money out" />
      </Kpis>
      <div className="panel tcard">
        <div className="tcard-head"><h2>Apartments with debt</h2></div>
        <div className="tbl" style={{ '--tcols': 'minmax(0,1.27fr) minmax(0,.5fr) minmax(0,1fr)' } as any}>
          <div className="tbl-head"><span>Apartment / Resident</span><span>Months behind</span><span>Debt</span></div>
          {b.debts.length ? b.debts.map((d: any) => (
            <div className="tbl-row" key={d.apt}>
              <span className="who"><i className="num">{d.apt}</i><b>{d.name}</b></span>
              <span className="fee">{d.cnt}</span>
              <span className="fee">{fmt(d.sum)}</span>
            </div>)) : <div className="tbl-empty">No open debts. Nice.</div>}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- committee: the fee calculator (a tab of Money)
export function CalcTab() {
  const { state, open, props, mutate, toast, hide } = useApp();
  const [method, setMethod] = useState<'sqm' | 'budget' | 'manual'>('sqm');
  const [rate, setRate] = useState(''), [budget, setBudget] = useState(''), [same, setSame] = useState('');
  const [split, setSplit] = useState<'equal' | 'size'>('equal');
  const [manual, setManual] = useState<string[]>([]), [busy, setBusy] = useState(false);
  const head = state && state.role === 'head';
  const sizes: number[] = head ? state.apts.map((a: any) => a.sqrm ?? 0) : [];
  useEffect(() => { if (open.calc && head) setManual(state.months[state.cur].fees.map(String)); }, [open.calc, props.calc?.nonce, state?.building.id]);   // eslint-disable-line
  const N = head ? state.apts.length : 0;
  const amounts: number[] = useMemo(() => {
    if (!head || !sizes.length) return [];
    if (method === 'sqm') { const r = num(rate); return sizes.map((s) => Math.round(r * s)); }
    if (method === 'budget') return shares(Math.round(num(budget)), split === 'size' ? sizes : sizes.map(() => 1));
    return manual.map((v) => Math.round(num(v)));
  }, [head, method, rate, budget, split, state, manual]);   // eslint-disable-line
  if (!head) return null;
  const total = amounts.reduce((a, b) => a + b, 0), mn = Math.min(...amounts), mx = Math.max(...amounts);
  const cur = state.months[state.cur];
  const showSize = method === 'sqm' || (method === 'budget' && split === 'size');
  const EMPTY: any = { sqm: 'Type a price per m² to see the total', budget: "Type the monthly budget to see each apartment's part", manual: 'Type an amount for each apartment' };
  const SPLIT_NOTE: any = { equal: 'Every apartment pays the same part of the budget.', size: 'Bigger apartments pay a bigger part, by their area in m².' };
  const field = (id: string, ph: string, v: string, set: (s: string) => void, unit: string, mode = 'decimal') => (
    <div className="calc-field"><span className="cur">₪</span><input id={id} inputMode={mode as any} autoComplete="off" placeholder={ph} value={v} onChange={(e) => set(e.target.value)} />{unit && <span className="unit">{unit}</span>}</div>);
  const apply = async () => {
    setBusy(true); let failed = 0, last = '';
    try {
      await mutate(async (b) => { for (const a of state.apts) { const v = amounts[a.i]; if (v === undefined || v === a.fee) continue; try { await act.setFee(b, a.id, v, 'permanent'); } catch (e: any) { failed++; last = e.message; } } });
      if (failed) toast(`${failed} ${failed === 1 ? 'apartment' : 'apartments'} could not change: ${last}`); else { hide('calc'); toast(cur.short + ' fees updated. Paid months keep theirs'); }
    } catch (e: any) { toast(e.message); }
    setBusy(false);
  };
  return (
    <>
      <div className="calc-top">
        <div className="panel calc-in">
          <div className="seg calc-methods" role="group" aria-label="How to calculate">
            {([['sqm', 'Per m²'], ['budget', 'From budget'], ['manual', 'By apartment']] as const).map(([k, l]) => <button key={k} aria-pressed={method === k} onClick={() => setMethod(k)}>{l}</button>)}
          </div>
          {method === 'sqm' && <div className="calc-block"><label className="label" htmlFor="calcRate">Price per m²</label>{field('calcRate', '5', rate, setRate, 'per m²')}<span className="sub">Each apartment pays its area times this price. The building total comes out of it.</span></div>}
          {method === 'budget' && <div className="calc-block"><label className="label" htmlFor="calcBudget">Monthly budget</label>{field('calcBudget', '9600', budget, setBudget, 'a month', 'numeric')}
            <span className="label">Split</span>
            <div className="seg in-card" role="group" aria-label="Split">{(['equal', 'size'] as const).map((k) => <button key={k} aria-pressed={split === k} onClick={() => setSplit(k)}>{k === 'equal' ? 'Equal' : 'By m²'}</button>)}</div>
            <span className="sub">{SPLIT_NOTE[split]}</span></div>}
          {method === 'manual' && <div className="calc-block"><label className="label" htmlFor="calcSame">Same for everyone</label>
            <div className="calc-same">{field('calcSame', '400', same, setSame, '', 'numeric')}<button className="tbtn" type="button" onClick={() => { const v = Math.round(num(same)); if (v) setManual(Array(N).fill(String(v))); }}>Set all</button></div>
            <span className="sub">Or type the amount for each apartment below.</span></div>}
        </div>
        <div className="panel calc-total" aria-live="polite">
          <span className="label">{`Preview · ${cur.short}`}</span><b className="big">{fmt(total)}</b>
          <span className="sub">{!total ? EMPTY[method] : mn === mx ? fmt(mn) + ' per apartment' : fmt(mn) + ' to ' + fmt(mx) + ' per apartment'}</span>
          <span className="sub">{`Now ${fmt(cur.total)}`}</span>
          <button className="tbtn primary wide" type="button" disabled={!total || busy} onClick={apply}>{busy ? 'Applying…' : `Apply to ${cur.short}`}</button>
          <span className="sub">It becomes each apartment's monthly fee from now on. Months already paid keep theirs.</span>
        </div>
      </div>
      <div className="panel tcard">
        <div className="tcard-head"><h2>Apartments</h2></div>
        <div className="tbl" style={{ '--tcols': `minmax(0,1.3fr) ${showSize ? '130px' : '0px'} 164px 148px` } as any}>
          <div className="tbl-head"><span>Apartment / Resident</span><span>{showSize ? 'Area' : ''}</span><span>Monthly fee</span><span className="end">New fee</span></div>
          {state.apts.map((p: any, i: number) => (
            <div className="tbl-row" key={p.id}>
              <span className="who"><i className="num">{p.apt}</i><b>{p.name}</b></span>
              <span className="fee">{showSize ? (p.sqrm ? `${p.sqrm} m²` : 'no area') : ''}</span>
              <span className="fee">{fmt(cur.fees[i] ?? 0)}</span>
              <span className="end">{method === 'manual'
                ? <label className="calc-cell amt"><span className="u">₪</span><input inputMode="numeric" autoComplete="off" dir="ltr" value={manual[i] ?? ''} aria-label={`Fee for apartment ${p.apt}`} onChange={(e) => setManual((s) => s.map((x, k) => (k === i ? e.target.value : x)))} /></label>
                : <b className="fee">{fmt(amounts[i] || 0)}</b>}</span>
            </div>))}
        </div>
        {showSize && <p className="sub tcard-note">Areas come from People: open a resident to set the size of their apartment.</p>}
      </div>
    </>
  );
}
