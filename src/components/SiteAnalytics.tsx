"use client";

import { HumanAnalytics } from "@/components/HumanAnalytics";
import { isAutomatedBrowser } from "@/lib/automated-browser";

// Vercel Web Analytics. A scripted browser (navigator.webdriver, or a UA naming itself a bot) sends no page view or event:
// each one is billed, and scraper fleets run real Chrome (lib/automated-browser.ts). People are never filtered; links and
// affiliate tags are untouched. beforeSend must be a client function, hence this component rather than the layout.
const dropScripted = <T,>(event: T): T | null => (isAutomatedBrowser() ? null : event);

export function SiteAnalytics() {
  return <HumanAnalytics beforeSend={dropScripted} />;
}
