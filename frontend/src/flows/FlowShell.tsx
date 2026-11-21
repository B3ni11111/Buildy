import { useEffect, type ReactNode } from 'react';
import { I } from '../components/ui';

// The frame of every full-screen flow (onboarding, creating a building): the steps stacked in a menu on the left, like the app's own
// menu, and the current step as a big card in the middle. Steps already done can be reopened; the ones ahead wait.
export interface FlowStepDef { id: string; label: string }

export function FlowShell({ heading, steps, current, onStep, title, sub, children, foot, side, wide, free, solo, menu }: {
  heading: string; steps?: FlowStepDef[]; current?: string; onStep?: (id: string) => void; title: ReactNode; sub?: ReactNode; children: ReactNode;
  foot?: ReactNode; side?: ReactNode; wide?: boolean; free?: boolean; solo?: boolean; menu?: ReactNode;
}) {
  const idx = steps ? steps.findIndex((s) => s.id === current) : 0;
  return (
    <div className={'flow' + (solo ? ' solo' : '')} role="dialog" aria-modal="true" aria-label={heading}>
      {!solo && (
        <aside className="flow-nav">
          <div className="wordmark">buildy</div>
          <span className="nav-label-s">{heading}</span>
          <ol className="flow-steps">
            {steps?.map((s, i) => (
              <li key={s.id}>
                <button type="button" className={'nav-item' + (i < idx ? ' done' : '')} aria-current={s.id === current ? 'step' : undefined} disabled={!free && i > idx} onClick={() => onStep?.(s.id)}>
                  <span className="flow-dot">{i < idx ? I.checkSm : i + 1}</span><span className="nav-label">{s.label}</span>
                </button>
              </li>))}
          </ol>
          {menu ? <div className="flow-menu">{menu}</div> : null}
          <div className="nav-grow" />
          {side}
        </aside>)}
      <main className="flow-main">
        <div className={'flow-wrap' + (wide ? ' wide' : '')}>
          <header className="phead compact">
            <nav className="crumbs" aria-label="You are here">
              <span>{heading}</span>
              {steps && current ? <><span className="crumb-sep" aria-hidden="true">/</span><span className="crumb-now">{`Step ${idx + 1} of ${steps.length}`}</span></> : null}
            </nav>
            <div className="phead-row"><div className="phead-text"><h1>{title}</h1>{sub ? <p className="phead-sub">{sub}</p> : null}</div></div>
          </header>
          <div className="up-card flow-card">{children}{foot ? <div className="flow-foot">{foot}</div> : null}</div>
        </div>
      </main>
    </div>
  );
}

// Back, Skip and Continue under a step.
export function StepButtons({ onBack, onNext, onSkip, nextLabel = 'Continue', disabled, busy }: { onBack?: () => void; onNext: () => void; onSkip?: () => void; nextLabel?: string; disabled?: boolean; busy?: boolean }) {
  return (
    <>
      {onBack ? <button className="tbtn tall" type="button" onClick={onBack}>Back</button> : <span />}
      <span className="flow-foot-right">
        {onSkip && <button className="tbtn tall quiet" type="button" onClick={onSkip}>Skip</button>}
        <button className="tbtn primary tall" type="button" disabled={disabled || busy} onClick={onNext}>{busy ? 'Please wait…' : nextLabel}</button>
      </span>
    </>
  );
}

// The check that draws itself when something is done, then moves on.
export function CheckDone({ title, sub, onDone, ms = 2000 }: { title: string; sub?: string; onDone: () => void; ms?: number }) {
  useEffect(() => { const t = setTimeout(onDone, ms); return () => clearTimeout(t); }, [onDone, ms]);
  return (
    <div className="flow-done" role="status">
      <svg viewBox="0 0 120 120" aria-hidden="true"><circle className="ring" cx="60" cy="60" r="52" /><path className="tick" d="M37 62l16 16 31-34" /></svg>
      <h2>{title}</h2>{sub ? <p>{sub}</p> : null}
    </div>
  );
}
