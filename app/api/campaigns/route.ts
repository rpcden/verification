import { admin } from "@/lib/server";
export const revalidate = 30;
export async function GET() {
  const now = new Date().toISOString();
  const { data } = await admin().from("campaigns").select("id,name,description,image_url,destination_url")
    .eq("active", true).or(`starts_at.is.null,starts_at.lte.${now}`).or(`ends_at.is.null,ends_at.gte.${now}`).order("sort_order");
  return Response.json(data ?? []);
}
