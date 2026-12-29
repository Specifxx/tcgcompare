"use client";
// What the home page's scroll story and its tap-to-try searches need from this site: its link, the market on screen and its click event.
import { track } from "@/components/plans/plan-adapter";
import { useMarket } from "@/components/ClientPrefs";

export { default as StoryLink } from "@/components/Link";

/** The visitor's market. */
export function useStoryKey(only?: string): string {
  const { market } = useMarket();
  return only ?? market;
}

/** Counted with the rest of the home page: story:step:2, story:open, story:try:1. */
export const storyEvent = (k: string) => track("home_moving", { k: `story:${k}` });
