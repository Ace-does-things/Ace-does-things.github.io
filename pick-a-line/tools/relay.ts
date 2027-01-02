// Hands out passes for something in the middle, for two people whose networks won't talk straight to each other (RELAY in link.js). Not running anywhere yet.
// It's a Supabase edge function. What it needs first:
//   1. A Cloudflare account with a TURN key (Realtime, TURN). The first 1,000 GB a month are free, then 5 cents each. Driving together is about 40 MB an hour, counting both ways
//   2. Two secrets on the function, TURN_KEY and TURN_TOKEN, from that key. They never go in here or in the page
//   3. Put up with "verify JWT" on, and its address in RELAY in link.js
// Only somebody signed in to an account gets one, so a stranger can't run up the bill. One end having a pass is enough.
const HOME = "https://ace-does-things.github.io";
const head = { "Access-Control-Allow-Origin": HOME, "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST", "Cache-Control": "no-store" };
const say = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...head, "Content-Type": "application/json" } });

Deno.serve(async (r: Request) => {
  if (r.method === "OPTIONS") return new Response(null, { headers: head });
  if (r.method !== "POST") return say({ error: "post" }, 405);
  // verify JWT lets the public key through too, so ask who it is
  const auth = r.headers.get("Authorization") ?? "";
  const who = await fetch(Deno.env.get("SUPABASE_URL") + "/auth/v1/user", { headers: { Authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "" } });
  if (!who.ok) return say({ error: "sign in" }, 401);
  const c = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${Deno.env.get("TURN_KEY")}/credentials/generate-ice-servers`, {
    method: "POST", headers: { Authorization: "Bearer " + Deno.env.get("TURN_TOKEN"), "Content-Type": "application/json" }, body: JSON.stringify({ ttl: 6 * 3600 }),
  });
  if (!c.ok) { console.error("turn", c.status); return say({ error: "no passes right now" }, 502); }
  return say({ iceServers: (await c.json()).iceServers });
});
