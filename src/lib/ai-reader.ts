// AI assistants, by the name they give themselves in the User-Agent (owner, 2026-12-22: "we need ai agents to come to our websites
// first before going directly to the merchant"). The same file in every repo that has a /go redirect. Pure and edge-safe.
//
// A READER fetches a page to write an answer or build an index (ChatGPT-User, Claude-User, Perplexity-User and the rest). A buy link
// holds nothing for it to read: followed, it dropped the reader on the shop's page, and the answer then gave the shop's address. So
// /go sends a reader to the product page the button sits on, the same public page a person sees, with the same store, price and time.
// This is not a page drawn for bots: /go has no content of its own, robots.txt disallows it and every answer is noindex.
//
// An AGENT is a browser an assistant drives for one person (Google-Agent, Claude-Agent; ChatGPT's cloud browser sends a plain Chrome
// name). It clicks for that person, so /go treats it as the person: on to the shop, with our tag.
//
// Only a name counts, never a guess: no person's browser sends one of these, so a real person is never turned around. Names from the
// makers' own crawler pages and the logs of 21-22 December 2026.
const READER =
  /\b(?:chatgpt-user|oai-searchbot|gptbot|claude-user|claude-searchbot|claude-web|claudebot|perplexity-user|perplexitybot|mistralai-(?:user|index|training)|duckassistbot|amzn-(?:user|searchbot)|amazonbot|meta-(?:externalagent|externalfetcher|webindexer)|google-(?:gemininotebook|notebooklm|cloudvertexbot)|gemini-deep-research|exasearchbot|youbot|grokbot(?:-linkpreview)?|cohere-ai|diffbot(?:-user)?|proratainc|ccbot|bytespider|ai2bot|reflectionbot)\b/i;

const AGENT = /\b(?:google-agent|claude-agent)\b/i;

/** An assistant's reader or crawler that names itself: it is sent to our page, never through a buy link. */
export function isAiReader(headers: Headers): boolean {
  return READER.test(headers.get("user-agent") ?? "");
}

/** A browser an assistant drives for a person, by its own name: it keeps a person's tagged link. */
export function isAiAgent(headers: Headers): boolean {
  const ua = headers.get("user-agent") ?? "";
  return AGENT.test(ua) && !READER.test(ua);
}
