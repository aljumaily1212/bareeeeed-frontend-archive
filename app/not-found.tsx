import { StatusPage } from "@/components/status-page";

// Shown for any URL that doesn't exist (Next.js returns status 404).
export default function NotFound() {
  return <StatusPage code={404} />;
}
