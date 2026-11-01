"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { track } from "./Pixel";

type C = { id: string; name: string; description?: string; image_url?: string; destination_url: string };
const DEST = process.env.NEXT_PUBLIC_DESTINATION_URL ?? "https://rpcden.divdev.in";
const host = (u: string) => { try { return new URL(u).host; } catch { return u; } };

function send(body: object) {
  const s = JSON.stringify(body);
  if (!navigator.sendBeacon?.("/api/track", new Blob([s], { type: "application/json" })))
    fetch("/api/track", { method: "POST", body: s, keepalive: true });
}

export default function Flow() {
  const [step, setStep] = useState(0);
  const [list, setList] = useState<C[] | null>(null);
  const [sel, setSel] = useState<C | null>(null);
  const [err, setErr] = useState(false);
  const sid = useRef(""); const t0 = useRef(Date.now()); const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return; fired.current = true;
    sid.current = crypto.randomUUID();
    const q = new URLSearchParams(location.search);
    const utm = Object.fromEntries(["utm_source","utm_medium","utm_campaign","utm_content"].map(k => [k, q.get(k)?.slice(0, 100)]));
    send({ type: "page_view", session: sid.current, utm, device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop" });
    fetch("/api/campaigns").then(r => r.json()).then(setList).catch(() => setErr(true));
    addEventListener("pagehide", () => send({ type: "time_on_page", session: sid.current, value: Math.round((Date.now() - t0.current) / 1000) }));
  }, []);

  const pick = (c: C) => {
    setSel(c);
    send({ type: "selection", session: sid.current, campaign: c.id });
    track("CampaignSelection", true, { campaign: c.name });
    setTimeout(() => { setStep(2); send({ type: "completed", session: sid.current, campaign: c.id }); track("VerificationCompleted", true, { campaign: c.name }); }, 450);
  };
  const go = () => {
    const url = sel?.destination_url || DEST;
    send({ type: "destination_click", session: sid.current, campaign: sel?.id });
    track("DestinationClicked", true, { campaign: sel?.name });
    setTimeout(() => { location.href = url; }, 150);
  };

  const v = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -12 } };
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-5 py-10">
      <div className="mb-8 flex items-center gap-3" aria-hidden>
        <span className="text-xl font-black tracking-tight text-emerald-300">RPCDEN</span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
          <motion.div className="h-full bg-emerald-400" animate={{ width: `${(step + 1) * 33.3}%` }} />
        </div>
      </div>
      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.section key="a" {...v}>
            <motion.div animate={{ scale: [1, 1.06, 1] }} transition={{ repeat: Infinity, duration: 3.5 }}
              className="mx-auto mb-8 h-28 w-28 rounded-full bg-[radial-gradient(circle,#34d399_0%,#065f46_55%,transparent_72%)]" />
            <h1 className="text-4xl font-extrabold tracking-tight">One Quick Question!</h1>
            <p className="mt-3 text-lg text-emerald-100/70">Let&apos;s find the campaign you came from.</p>
            <p className="mt-2 text-sm text-emerald-100/50">Takes about 5–10 seconds. This is not a security check.</p>
            <button className="btn mt-8" onClick={() => setStep(1)}>Continue</button>
          </motion.section>)}
        {step === 1 && (
          <motion.section key="b" {...v}>
            <h1 className="text-3xl font-extrabold tracking-tight">Which advertisement did you see?</h1>
            <p className="mt-2 text-emerald-100/70">Select the creative you remember seeing.</p>
            {err && <p role="alert" className="mt-6">Couldn&apos;t load the ads. <button className="underline" onClick={() => location.reload()}>Try again</button> or <a className="underline" href={DEST}>go to RPCDEN</a>.</p>}
            {!list && !err && <div className="mt-6 grid grid-cols-2 gap-3">{[0,1,2,3].map(i => <div key={i} className="glass aspect-square animate-pulse" />)}</div>}
            <div role="radiogroup" className="mt-6 grid grid-cols-2 gap-3">
              {list?.slice(0, 4).map(c => (
                <button key={c.id} role="radio" aria-checked={sel?.id === c.id} onClick={() => pick(c)}
                  className={`glass overflow-hidden text-left transition ${sel?.id === c.id ? "ring-2 ring-emerald-400 scale-[.97]" : "active:scale-[.97]"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {c.image_url && <img src={c.image_url} alt={c.name} loading="lazy" className="aspect-square w-full object-cover" />}
                  <div className="p-3"><div className="font-semibold">{c.name}</div>{c.description && <div className="text-xs text-emerald-100/60">{c.description}</div>}</div>
                </button>))}
            </div>
            {list?.length === 0 && <p className="mt-6">No ads right now. <a className="underline" href={DEST}>Continue to RPCDEN</a></p>}
          </motion.section>)}
        {step === 2 && (
          <motion.section key="c" {...v}>
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }}
              className="mb-6 grid h-20 w-20 place-items-center rounded-full bg-emerald-400 text-4xl text-emerald-950">✓</motion.div>
            <h1 className="text-4xl font-extrabold tracking-tight">Thanks for confirming!</h1>
            <p className="mt-3 text-emerald-100/70">You selected <strong className="text-white">{sel?.name}</strong>.</p>
            <p className="mt-6 text-sm text-emerald-100/60">You&apos;ll go to <strong className="text-emerald-300">{host(sel?.destination_url || DEST)}</strong></p>
            <button className="btn mt-3" onClick={go}>Continue to RPCDEN</button>
          </motion.section>)}
      </AnimatePresence>
    </main>);
}
