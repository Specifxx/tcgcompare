// Usage lines for the go/no-go read (17 Jan 2027), in the runtime log: Vercel Web Analytics counts buy clicks only (owner, 2027-01-02).
export function trackData(name: "data_api_call" | "data_api_refused" | "data_export", props: Record<string, string | number>): void {
  console.log(JSON.stringify({ evt: name, ...props }));
}
