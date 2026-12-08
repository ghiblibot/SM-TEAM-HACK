
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "content-type,authorization",
      "access-control-allow-methods": "GET,POST,OPTIONS"
    }
  });

async function tokenFor(role, secret) {
  const raw = role + ":" + Date.now() + ":" + crypto.randomUUID();

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(raw)
  );

  const hex = Array.from(new Uint8Array(sig))
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");

  return btoa(raw + "." + hex);
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "content-type,authorization",
          "access-control-allow-methods": "GET,POST,OPTIONS"
        }
      });
    }

    const url = new URL(req.url);
    const path = url.pathname;

    if (path === "/api/health") {
      return json({
        ok: true,
        service: "SM TEAM HACK API",
        database: env.DB ? "connected" : "not-connected",
        dataSource: "not-connected"
      });
    }

    if (path === "/api/login" && req.method === "POST") {
      const b = await req.json();

      if (!env.MEMBER_PASSWORD) {
        return json({ error: "Member password is not configured." }, 503);
      }

      if (b.password !== env.MEMBER_PASSWORD) {
        return json({
          error: "Sorry! Your password is incorrect. Please try again."
        }, 401);
      }

      if (!env.SESSION_SECRET) {
        return json({ error: "Session secret is not configured." }, 503);
      }

      return json({
        role: "member",
        token: await tokenFor("member", env.SESSION_SECRET)
      });
    }

    if (path === "/api/admin/login" && req.method === "POST") {
      const b = await req.json();

      if (!env.ADMIN_PASSWORD) {
        return json({ error: "Admin password is not configured." }, 503);
      }

      if (b.password !== env.ADMIN_PASSWORD) {
        return json({ error: "Admin password incorrect." }, 401);
      }

      if (!env.SESSION_SECRET) {
        return json({ error: "Session secret is not configured." }, 503);
      }

      return json({
        role: "admin",
        token: await tokenFor("admin", env.SESSION_SECRET)
      });
    }

    if (path === "/api/member/summary") {
      return json({
        nextPeriod: null,
        signal: null,
        history: [],
        notice: "Market data provider is not connected yet."
      });
    }

    if (path === "/api/admin/summary") {
      return json({
        periods: 0,
        signals: 0,
        devices: 0,
        wins: 0,
        losses: 0,
        pending: 0
      });
    }

    return json({ error: "Not found" }, 404);
  }
};
                    
