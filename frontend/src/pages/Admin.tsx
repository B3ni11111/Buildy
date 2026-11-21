import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { http } from '../api';
import { I, PageHead } from '../components/ui';

// Admin console: every building in the system, for whoever runs Buildy (a user with the admin flag).
// Creating a building here does not make the admin a resident of it. Opening one adds the admin to it as its committee head,
// so it shows in their own list; "View as" in the menu still previews it as a resident.
export default function Admin() {
  const { isAdmin, show, setBid, go, startCreate, reloadBuildings, toast, sec, buildings } = useApp();
  const [rows, setRows] = useState<any[] | null>(null), [q, setQ] = useState('');
  const load = () => http('GET', '/admin/buildings').then(setRows).catch((e) => toast(e.message));
  useEffect(() => { if (isAdmin && sec === 'admin') load(); }, [isAdmin, sec, buildings.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!isAdmin) return <section className="view" />;
  const needle = q.trim().toLowerCase(), list = (rows ?? []).filter((b) => !needle || (b.name + ' ' + b.address + ' ' + (b.city?.name ?? '')).toLowerCase().includes(needle));
  const del = (b: any) => show('confirm', { title: `Delete ${b.name}?`, body: `${b._count.members} members, ${b._count.docs} documents and ${b._count.issues} issues are deleted for everyone. This cannot be undone.`, label: 'Delete building', type: b.name,
    run: async () => { await http('DELETE', `/admin/buildings/${b.id}`); await reloadBuildings(); await load(); toast(`${b.name} deleted`); } });
  const openIt = async (b: any) => {
    try {
      if (!b.joined) { await http('POST', `/admin/buildings/${b.id}/join`, { role: 'committee_head' }); await reloadBuildings(); }
      setBid(b.id); go('home');
    } catch (e: any) { toast(e.message); }
  };
  return (
    <section className="view admin-view">
      <PageHead crumbs={[['Admin console']]} title="Admin console" sub="Every building in Buildy. Only admins can see this page."
        right={<button className="tbtn primary tall" type="button" onClick={() => startCreate(true)}>{I.plus}New building</button>} />
      <div className="panel tcard">
        <div className="tools"><label className="tsearch">{I.search}<input placeholder="Search name, address or city" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
        <div className="tbl" style={{ '--tcols': 'minmax(0,1.3fr) minmax(0,1.3fr) minmax(0,.55fr) minmax(0,.55fr) minmax(0,.6fr) 190px' } as any}>
          <div className="tbl-head"><span>Building</span><span>Address</span><span>Members</span><span>Issues</span><span>Documents</span><span /></div>
          {rows == null ? <div className="tbl-empty">Loading…</div> : list.length ? list.map((b) => (
            <div className="tbl-row" key={b.id}>
              <span className="who"><i className="num">{b.name.slice(0, 2).toUpperCase()}</i><b>{b.name}</b></span>
              <span>{`${b.address}, ${b.city?.name ?? ''}`}</span><span>{b._count.members}</span><span>{b._count.issues}</span><span>{b._count.docs}</span>
              <span className="end"><button className="tbtn small" type="button" onClick={() => openIt(b)}>Open</button><button className="tbtn small danger-text" type="button" onClick={() => del(b)}>Delete</button></span>
            </div>)) : <div className="tbl-empty">No building matches.</div>}
        </div>
      </div>
    </section>
  );
}
