"use client";
import { useCallback, useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
type C = { id: string; name: string; description: string | null; image_url: string | null; destination_url: string; sort_order: number; active: boolean; starts_at: string | null; ends_at: string | null; created_at?: string };
type E = { type: string; campaign_id: string | null; value: number | null; created_at: string; session_id: string };
const inp = "w-full min-h-11 rounded-lg bg-white/10 px-3";

export default function Admin() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [cs, setCs] = useState<C[]>([]); const [ev, setEv] = useState<E[]>([]); const [dev, setDev] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<Partial<C> | null>(null); const [days, setDays] = useState(7); const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setCs((await sb.from("campaigns").select("*").order("sort_order")).data ?? []);
    const since = new Date(Date.now() - days * 864e5).toISOString();
    setEv((await sb.from("events").select("type,campaign_id,value,created_at,session_id").gte("created_at", since).limit(10000)).data ?? []);
    const d: Record<string, string> = {};
    (await sb.from("sessions").select("id,device").gte("created_at", since).limit(10000)).data?.forEach(s => { d[s.id] = s.device; });
    setDev(d);
  }, [days]);
  useEffect(() => { sb.auth.getSession().then(({ data }) => { setAuthed(!!data.session); if (data.session) load(); }); }, [load]);

  if (authed === null) return null;
  if (!authed) return (
    <main className="mx-auto max-w-sm p-6"><h1 className="mb-4 text-2xl font-bold">Admin sign in</h1>
      <form className="space-y-3" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget);
        const { error } = await sb.auth.signInWithPassword({ email: f.get("e") as string, password: f.get("p") as string });
        if (error) setMsg(error.message); else location.reload(); }}>
        <input name="e" type="email" placeholder="Email" className={inp} required />
        <input name="p" type="password" placeholder="Password" className={inp} required />
        <button className="btn">Sign in</button>{msg && <p role="alert">{msg}</p>}</form></main>);

  const n = (t: string, c?: string) => ev.filter(e => e.type === t && (!c || e.campaign_id === c)).length;
  const visits = n("page_view"), sels = n("selection"), clicks = n("destination_click");
  const times = ev.filter(e => e.type === "time_on_page" && e.value).map(e => e.value!);
  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const mobile = ev.filter(e => e.type === "page_view" && dev[e.session_id] === "mobile").length;
  const daily: Record<string, number> = {};
  ev.filter(e => e.type === "page_view").forEach(e => { const k = e.created_at.slice(0, 10); daily[k] = (daily[k] ?? 0) + 1; });
  const max = Math.max(1, ...Object.values(daily));
  const pct = (a: number) => (visits ? Math.round((a / visits) * 100) + "%" : "–");

  const upload = async (file: File) => {
    const path = `${crypto.randomUUID()}.${file.name.split(".").pop()}`;
    const { error } = await sb.storage.from("creatives").upload(path, file, { contentType: file.type });
    if (error) return setMsg(error.message);
    setEdit(x => ({ ...x, image_url: sb.storage.from("creatives").getPublicUrl(path).data.publicUrl }));
  };
  const save = async () => {
    const { id, created_at, ...rest } = edit as C;
    const r = id ? await sb.from("campaigns").update(rest).eq("id", id) : await sb.from("campaigns").insert(rest);
    setMsg(r.error?.message ?? "Saved"); if (!r.error) { setEdit(null); load(); }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4">
      <header className="flex items-center justify-between"><h1 className="text-2xl font-bold">Campaigns</h1>
        <button className="underline" onClick={async () => { await sb.auth.signOut(); location.reload(); }}>Sign out</button></header>
      {msg && <p role="status">{msg}</p>}
      <section className="glass space-y-3 p-4">
        <div className="flex flex-wrap gap-2">{[1, 7, 30].map(d => <button key={d} onClick={() => setDays(d)} className={`min-h-11 rounded-lg px-3 ${days === d ? "bg-emerald-400 text-emerald-950" : "bg-white/10"}`}>{d === 1 ? "Today" : `${d} days`}</button>)}
          <input type="number" min={1} placeholder="Custom days" className={inp + " !w-32"} onChange={e => +e.target.value > 0 && setDays(+e.target.value)} /></div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {([["Visits", visits], ["Selections", sels], ["Selection rate", pct(sels)], ["Continue clicks", clicks], ["Avg time", avg + "s"], ["Mobile", pct(mobile)]] as [string, string | number][]).map(([k, v]) => <div key={k}><dt className="text-xs opacity-60">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>)}
        </dl>
        <div className="flex h-24 items-end gap-1" aria-label="Daily visits">{Object.entries(daily).sort().map(([d, c]) => <div key={d} title={`${d}: ${c}`} className="flex-1 rounded-t bg-emerald-400" style={{ height: `${(c / max) * 100}%` }} />)}</div>
      </section>
      <button className="btn" onClick={() => setEdit({ active: true, sort_order: cs.length, destination_url: "https://rpcden.divdev.in" })}>New campaign</button>
      {cs.map(c => (
        <div key={c.id} className="glass flex flex-wrap items-center gap-3 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.image_url && <img src={c.image_url} alt="" className="h-16 w-16 rounded-lg object-cover" />}
          <div className="min-w-0 flex-1"><div className="font-semibold">{c.name} {!c.active && <span className="text-xs opacity-60">(off)</span>}</div>
            <div className="text-xs opacity-60">{n("selection", c.id)} selections · {n("destination_click", c.id)} clicks</div></div>
          <button className="min-h-11 px-2" onClick={() => setEdit(c)}>Edit</button>
          <button className="min-h-11 px-2" onClick={async () => { await sb.from("campaigns").update({ active: !c.active }).eq("id", c.id); load(); }}>{c.active ? "Pause" : "Activate"}</button>
          <button className="min-h-11 px-2" onClick={async () => { const { id, created_at, ...d } = c; await sb.from("campaigns").insert({ ...d, name: c.name + " copy" }); load(); }}>Copy</button>
          <button className="min-h-11 px-2 text-red-300" onClick={async () => { if (confirm("Delete?")) { await sb.from("campaigns").delete().eq("id", c.id); load(); } }}>Delete</button>
        </div>))}
      {edit && (
        <div role="dialog" className="fixed inset-0 z-40 overflow-auto bg-black/70 p-4"><div className="glass mx-auto max-w-lg space-y-3 bg-[#06150e] p-4">
          <input className={inp} placeholder="Name" value={edit.name ?? ""} onChange={e => setEdit({ ...edit, name: e.target.value })} />
          <textarea className={inp} placeholder="Description" value={edit.description ?? ""} onChange={e => setEdit({ ...edit, description: e.target.value })} />
          <input className={inp} placeholder="Destination URL" value={edit.destination_url ?? ""} onChange={e => setEdit({ ...edit, destination_url: e.target.value })} />
          <input className={inp} type="number" placeholder="Order" value={edit.sort_order ?? 0} onChange={e => setEdit({ ...edit, sort_order: +e.target.value })} />
          <label className="block text-xs">Start<input type="datetime-local" className={inp} value={edit.starts_at?.slice(0, 16) ?? ""} onChange={e => setEdit({ ...edit, starts_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label>
          <label className="block text-xs">End<input type="datetime-local" className={inp} value={edit.ends_at?.slice(0, 16) ?? ""} onChange={e => setEdit({ ...edit, ends_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label>
          <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) upload(f); }} className="rounded-xl border border-dashed border-white/30 p-4 text-center text-sm">
            Drop JPG, PNG or WebP here, or <label className="underline">browse<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => e.target.files?.[0] && upload(e.target.files[0])} /></label>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {edit.image_url && <img src={edit.image_url} alt="Preview" className="mx-auto mt-3 h-32 rounded-lg" />}</div>
          <div className="flex gap-2"><button className="btn" onClick={save}>Save</button><button className="min-h-14 px-4" onClick={() => setEdit(null)}>Cancel</button></div>
        </div></div>)}
    </main>);
}
