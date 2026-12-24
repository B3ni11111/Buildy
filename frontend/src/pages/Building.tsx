import { useEffect } from 'react';
import { useApp } from '../store';
import { act } from '../backend';
import { I, PageHead } from '../components/ui';
import { DoorCode } from '../components/DoorCode';
import { initials } from '../components/Shell';

// Building info: the 3D building (the one place it lives now), the facts, the door code and who runs the building.
// The 3D script attaches to #scene once, so this page is in the markup from the first render (hidden until you open it).
export default function Building() {
  const { state, role, go, mutate, toast, show } = useApp();
  const b = state?.building, head = role === 'head', floors = b?.floors ?? 3, people: any[] = state?.people ?? [];
  const setFloors = async (n: number) => { try { await mutate((id) => act.setFloors(id, Math.max(1, Math.min(8, n)))); } catch (e: any) { toast(e.message); } };
  // The 3D script loads after the first render, so it also picks up __floorsWanted when it starts (App.tsx)
  useEffect(() => { (window as any).__floorsWanted = floors; (window as any).__setFloors?.(floors); }, [floors, b?.id]);
  const fact = (k: string, v: string | number | undefined) => <div className="row" key={k}><span className="row-main"><span className="row-title">{k}</span></span><span className="row-val">{v}</span></div>;
  return (
    <section className="view building-view">
      <PageHead crumbs={[[b?.name ?? '', 'home'], ['Building info']]} title={b?.name ?? ''} sub={b ? `${b.address}, ${b.city}` : ''} right={head ? <button className="tbtn tall" type="button" onClick={() => show('bedit')}>Edit building</button> : undefined} />
      <div className="bld-grid">
        <div className="panel bld-hero">
          <div className="scene" id="scene" role="img" aria-label="A white Tel Aviv style corner building slowly turning, with tiny people walking past" />
        </div>
        <div className="bld-side">
          <div className="panel">
            <h2 className="panel-h">Details</h2>
            <div className="plain-rows">
              {b && fact('Address', `${b.address}, ${b.city}`)}
              {b && fact('Apartments', state.aptCount)}
              {b && fact('Residents', people.length)}
              <div className="row">
                <span className="row-main"><span className="row-title">Floors above the street</span><span className="row-sub">{head ? 'Changes the building you see here' : 'Only the committee can change this'}</span></span>
                <div className="stepper"><button id="floorsDown" aria-label="One floor less" disabled={!head} onClick={() => setFloors(floors - 1)}>−</button><output id="floorsOut" /><button id="floorsUp" aria-label="One floor more" disabled={!head} onClick={() => setFloors(floors + 1)}>+</button></div>
              </div>
            </div>
          </div>
          {b?.description ? <div className="panel"><h2 className="panel-h">About</h2><p className="about">{b.description}</p></div> : null}
          <div className="panel">
            <h2 className="panel-h">Door code</h2>
            {b && (b.doorCode ? <DoorCode code={b.doorCode} /> : <p className="sub">{head ? 'No door code yet. Add one with Edit building.' : 'The committee has not added a door code yet.'}</p>)}
          </div>
        </div>
      </div>
      {b?.contacts?.length ? <div className="panel"><h2 className="panel-h">Contact the committee</h2><div className="plain-rows">{b.contacts.map((c: any) => <div className="row" key={c.id}><span className="row-main"><span className="row-title">{c.type === 'email' ? 'Email' : c.type === 'whatsapp' ? 'WhatsApp' : 'Phone'}</span></span>{c.type === 'email' ? <span className="row-val" dir="ltr">{c.link}</span> : <a className="row-val" dir="ltr" href={c.type === 'phone' ? 'tel:' + c.link : c.link} target={c.type === 'phone' ? undefined : '_blank'} rel="noreferrer">{c.link}</a>}</div>)}</div></div> : null}
      <div className="panel">
        <h2 className="panel-h">Committee</h2>
        <div className="plain-rows">
          {people.filter((p) => p.role).map((p) => (
            <div className="row" key={p.i}>
              <span className="avatar">{initials(p.name)}</span>
              <span className="row-main"><span className="row-title">{p.name}</span><span className="row-sub">{[p.role === 'head' ? 'Committee head' : 'Management company', p.apt ? `Apt ${p.apt}` : ''].filter(Boolean).join(' · ')}</span></span>
              {p.role === 'head' && <span className="tag green">Head</span>}
            </div>))}
        </div>
        <button className="more-link only-narrow" type="button" onClick={() => go('residents')}>{`All ${people.length} residents`}{I.right}</button>
        <button className="more-link only-phone" type="button" onClick={() => go('people')}>{head ? 'Manage people' : 'My apartment'}{I.right}</button>
      </div>
    </section>
  );
}
