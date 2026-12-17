// Usage events for the go/no-go read (17 Jan 2027): Vercel Web Analytics custom events from the server. Never fatal.
import { track } from "@vercel/analytics/server";

export function trackData(name: "data_api_call" | "data_api_refused" | "data_export", props: Record<string, string | number>): void {
  track(name, props).catch(() => {});
}
