import { createClient } from "npm:@supabase/supabase-js@2";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, x-client-info, content-type",
  "Content-Type": "application/json",
};
const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return response({ ok: false }, 405);
  try {
    const secret = Deno.env.get("PAYSTACK_SECRET_KEY"),
      site = Deno.env.get("GROUPSAVE_URL");
    if (!secret || !site) return response({ ok: false }, 503);
    const url = Deno.env.get("SUPABASE_URL")!,
      token = req.headers.get("Authorization") || "";
    const client = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: token } },
    });
    const {
      data: { user },
    } = await client.auth.getUser(token.replace(/^Bearer /, ""));
    if (!user?.email) return response({ ok: false }, 401);
    const { reference, gid } = await req.json();
    const call = async (path: string, payload?: object) => {
      const res = await fetch("https://api.paystack.co/transaction/" + path, {
        method: payload ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + secret,
          "Content-Type": "application/json",
        },
        body: payload ? JSON.stringify(payload) : undefined,
      });
      if (!res.ok) throw Error();
      const body = await res.json();
      if (!body.status) throw Error();
      return body.data;
    };
    if (reference) {
      if (!/^gs-[a-f0-9-]{36}$/.test(reference)) throw Error();
      const tx = await call("verify/" + reference);
      if (
        tx.reference !== reference ||
        tx.status !== "success" ||
        tx.amount !== 90000 ||
        tx.currency !== "NGN" ||
        tx.metadata?.buyer !== user.id ||
        tx.customer?.email?.toLowerCase() !== user.email.toLowerCase() ||
        tx.domain !== (secret.startsWith("sk_live_") ? "live" : "test")
      )
        throw Error();
      const service = createClient(
        url,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );
      const { error } = await service.rpc("gs_payment", {
        buyer: user.id,
        g: tx.metadata.group,
        reference,
      });
      if (error) throw Error();
      return response({ ok: true });
    }
    const { data } = await client.rpc("gs_api", { op: "home", p: {} });
    if (
      !data?.groups?.some(
        (g: any) =>
          g.id === gid &&
          g.kind === "invite" &&
          g.size > 0 &&
          !(Date.parse(g.until_at) > Date.now()),
      )
    )
      throw Error();
    const result = await call("initialize", {
      email: user.email,
      amount: 90000,
      currency: "NGN",
      reference: "gs-" + crypto.randomUUID(),
      callback_url: new URL("/", site).href,
      metadata: { buyer: user.id, group: gid },
    });
    if (new URL(result.authorization_url).hostname !== "checkout.paystack.com")
      throw Error();
    return response({ ok: true, url: result.authorization_url });
  } catch {
    return response({ ok: false }, 400);
  }
});
