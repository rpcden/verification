import { admin } from "@/lib/server";
const TYPES = ["page_view","selection","completed","destination_click","time_on_page"];
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || !TYPES.includes(b.type) || !/^[0-9a-f-]{36}$/.test(b.session ?? "")) return new Response(null, { status: 400 });
  const db = admin();
  if (b.type === "page_view") {
    const u = b.utm ?? {};
    await db.from("sessions").upsert({ id: b.session, device: b.device === "mobile" ? "mobile" : "desktop",
      utm_source: u.utm_source, utm_medium: u.utm_medium, utm_campaign: u.utm_campaign, utm_content: u.utm_content });
  }
  await db.from("events").insert({ session_id: b.session, type: b.type, campaign_id: b.campaign ?? null, value: Number(b.value) || null });
  return new Response(null, { status: 204 });
}
