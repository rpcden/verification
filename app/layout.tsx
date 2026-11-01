import "./globals.css";
import Pixel from "@/components/Pixel";
export const metadata = { title: "RPCDEN · One quick question", description: "Tell us which ad you saw." };
export const viewport = { width: "device-width", initialScale: 1 };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}<Pixel /></body></html>;
}
