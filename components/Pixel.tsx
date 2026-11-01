"use client";
import Script from "next/script";
import { useEffect, useState } from "react";
const ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
declare global { interface Window { fbq?: (...a: unknown[]) => void } }
export function track(name: string, custom = false, data?: object) {
  if (typeof window.fbq === "function") window.fbq(custom ? "trackCustom" : "track", name, data);
}
export default function Pixel() {
  const [consent, setConsent] = useState<string | null>("pending");
  useEffect(() => setConsent(localStorage.getItem("consent")), []);
  const set = (v: string) => { localStorage.setItem("consent", v); setConsent(v); };
  return (<>
    {ID && consent === "yes" && <Script id="fb" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${ID}');fbq('track','PageView');`}</Script>}
    {consent === null && (
      <div role="dialog" aria-label="Cookie consent" className="glass fixed inset-x-3 bottom-3 z-50 p-4 text-sm">
        <p>We use the Meta Pixel to measure which ads work. It only runs if you accept. We collect no personal details here.</p>
        <div className="mt-3 flex gap-2">
          <button onClick={() => set("yes")} className="flex-1 min-h-11 rounded-xl bg-emerald-400 text-emerald-950 font-semibold">Accept</button>
          <button onClick={() => set("no")} className="flex-1 min-h-11 rounded-xl border border-white/20">Decline</button>
        </div></div>)}
  </>);
}
