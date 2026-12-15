
const API_URL =
  "https://draw.ar-lottery01.com/WinGo/WinGo_30S/GetHistoryIssuePage.json";

const API_HEADERS = {
  "User-Agent": "Mozilla/5.0",
  "Referer": "https://dkwin.org/"
};

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type,authorization",
  "access-control-allow-methods": "GET,POST,OPTIONS"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS,
      "content-type": "application/json",
      "cache-control": "no-store"
    }
  });
}

// SESSION TOKEN

function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decode64url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);

  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}

async function getKey(secret, usage) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage]
  );
}

async function tokenFor(role, secret) {
  const payload = {
    role,
    exp: Date.now() + 12 * 60 * 60 * 1000,
    id: crypto.randomUUID()
  };

  const data = new TextEncoder().encode(JSON.stringify(payload));

  const signature = await crypto.subtle.sign(
    "HMAC",
    await getKey(secret, "sign"),
    data
  );

  return (
    base64url(data) +
    "." +
    base64url(new Uint8Array(signature))
  );
}

async function verifyToken(req, env) {
  try {
    if (!env.SESSION_SECRET) return null;

    const token = (req.headers.get("authorization") || "")
      .replace(/^Bearer\s+/i, "");

    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const data = decode64url(parts[0]);
    const signature = decode64url(parts[1]);

    const valid = await crypto.subtle.verify(
      "HMAC",
      await getKey(env.SESSION_SECRET, "verify"),
      signature,
      data
    );

    if (!valid) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(data)
    );

    if (!payload.exp || payload.exp < Date.now()) return null;

    if (!["member", "admin"].includes(payload.role)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

async function requireRole(req, env, role) {
  const session = await verifyToken(req, env);

  if (!session) {
    return {
      error: json({ error: "Invalid or expired session." }, 401)
    };
  }

  if (role === "admin" && session.role !== "admin") {
    return {
      error: json({ error: "Admin access required." }, 403)
    };
  }

  return { session };
}

// WIN GO MARKET API

async function fetchMarket() {
  const response = await fetch(API_URL, {
    method: "GET",
    headers: API_HEADERS,
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    throw new Error("Market API HTTP " + response.status);
  }

  const result = await response.json();
  const records = result?.data?.list;

  if (!Array.isArray(records)) {
    throw new Error("Unexpected API response: data.list not found");
  }

  return records;
}

function parseRecord(record) {
  const period = String(record.issueNumber ?? "");
  const number = Number(record.number);

  if (
    !period ||
    !Number.isInteger(number) ||
    number < 0 ||
    number > 9
  ) {
    return null;
  }

  const color = record.color ?? record.colour ?? null;

  const resultAt =
    record.openTime ??
    record.createTime ??
    record.drawTime ??
    record.time ??
    null;

  return {
    period,
    number,
    bigSmall: number >= 5 ? "BIG" : "SMALL",
    color: color == null
      ? null
      : typeof color === "string"
        ? color
        : JSON.stringify(color),
    resultAt: resultAt == null ? null : String(resultAt)
  };
}

// SAVE RESULTS AND SETTLE SIGNALS

async function syncMarket(env) {
  if (!env.DB) {
    throw new Error("D1 database binding DB is missing.");
  }

  const records = await fetchMarket();

  let saved = 0;
  let settled = 0;
  let skipped = 0;

  for (const item of records) {
    const result = parseRecord(item);

    if (!result) {
      skipped++;
      continue;
    }

    const insert = await env.DB.prepare(`
      INSERT OR IGNORE INTO periods
      (
        period_id,
        result_number,
        big_small,
        color_result,
        result_at,
        source
      )
      VALUES (?, ?, ?, ?, ?, 'provider')
    `).bind(
      result.period,
      result.number,
      result.bigSmall,
      result.color,
      result.resultAt
    ).run();

    if (insert.meta?.changes > 0) {
      saved++;
    }

    const update = await env.DB.prepare(`
      UPDATE signals
      SET
        actual_result = ?,
        status = CASE
          WHEN UPPER(prediction) = ? THEN 'WIN'
          ELSE 'LOSS'
        END
      WHERE period_id = ?
        AND UPPER(status) = 'PENDING'
    `).bind(
      result.number,
      result.bigSmall,
      result.period
    ).run();

    settled += update.meta?.changes || 0;
  }

  return {
    received: records.length,
    saved,
    settled,
    skipped
  };
}

// MAIN WORKER

export default {

  async fetch(req, env) {
    try {
      if (req.method === "OPTIONS") {
        return new Response(null, { headers: CORS });
      }

      const url = new URL(req.url);
      const path = url.pathname;

      // HEALTH CHECK

      if (path === "/api/health") {
        return json({
          ok: true,
          service: "SM TEAM HACK API",
          database: env.DB ? "connected" : "not-connected",
          dataSource: "WinGo 30S API configured",
          cron: "configured"
        });
      }

      // PUBLIC READ-ONLY SIGNAL FOR THE TERMUX COMPANION
      // Exposes only the latest signal fields; no login token or write access.
      if (path === "/api/public/signal" && req.method === "GET") {
        // Cache the public signal briefly so Termux clients do not read D1 on every poll.
        const cache = caches.default;
        const cacheKey = new Request(new URL("/api/public/signal", url.origin).toString(), { method: "GET" });
        const cached = await cache.match(cacheKey);
        if (cached) return cached;

        if (!env.DB) return json({ error: "Database not connected." }, 503);
        const signal = await env.DB.prepare(`
          SELECT period_id, prediction, confidence, status, created_at
          FROM signals
          ORDER BY id DESC
          LIMIT 1
        `).first();

        const response = new Response(JSON.stringify({
          signal: signal || null,
          nextPeriod: null,
          notice: signal ? "Latest stored website signal." : "No website signal is available."
        }), {
          status: 200,
          headers: {
            ...CORS,
            "content-type": "application/json",
            "cache-control": "public, max-age=45"
          }
        });
        await cache.put(cacheKey, response.clone());
        return response;
      }

      // PUBLIC READ-ONLY DASHBOARD API shared by Pages and the Termux companion.
      if (path === "/api/public/summary" && req.method === "GET") {
        const cache = caches.default;
        const cacheKey = new Request(new URL("/api/public/summary", url.origin).toString(), { method: "GET" });
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
        if (!env.DB) return json({ error: "Database not connected." }, 503);
        const [history, signals] = await Promise.all([
          env.DB.prepare("SELECT period_id, result_number, big_small, color_result, result_at FROM periods ORDER BY rowid DESC LIMIT 10").all(),
          env.DB.prepare("SELECT period_id, prediction, confidence, actual_result, status, created_at FROM signals ORDER BY id DESC LIMIT 10").all()
        ]);
        const rows = signals.results || [];
        const response = new Response(JSON.stringify({
          signal: rows[0] || null,
          signals: rows,
          history: history.results || [],
          nextPeriod: null,
          notice: rows.length ? "Latest stored website signal." : "No website signal is available."
        }), { status: 200, headers: { ...CORS, "content-type": "application/json", "cache-control": "public, max-age=45" } });
        await cache.put(cacheKey, response.clone());
        return response;
      }

      // MARKET API TEST

      if (path === "/api/test-market" && req.method === "GET") {
        const records = await fetchMarket();

        return json({
          ok: true,
          total: records.length,
          sample: records.slice(0, 3)
        });
      }

      // SINGLE PASSWORD LOGIN: ADMIN OR MEMBER ROLE

      if (path === "/api/login" && req.method === "POST") {
        if (!env.MEMBER_PASSWORD || !env.ADMIN_PASSWORD || !env.SESSION_SECRET) {
          return json({
            error: "Login secrets are not fully configured."
          }, 503);
        }

        const body = await req.json();
        const password = typeof body.password === "string" ? body.password : "";

        let role = null;
        if (password === env.ADMIN_PASSWORD) {
          role = "admin";
        } else if (password === env.MEMBER_PASSWORD) {
          role = "member";
        }

        if (!role) {
          return json({
            error: "Incorrect password."
          }, 401);
        }

        return json({
          role,
          token: await tokenFor(role, env.SESSION_SECRET)
        });
      }

      // MANUAL ADMIN SYNC

      if (path === "/api/market/sync" && req.method === "POST") {
        const auth = await requireRole(req, env, "admin");

        if (auth.error) return auth.error;

        return json({
          ok: true,
          ...await syncMarket(env)
        });
      }

      // MEMBER SUMMARY

      if (path === "/api/member/summary" && req.method === "GET") {
        const auth = await requireRole(req, env, "member");

        if (auth.error) return auth.error;

        if (!env.DB) {
          return json({ error: "Database not connected." }, 503);
        }

        const history = await env.DB.prepare(`
          SELECT
            period_id,
            result_number,
            big_small,
            color_result,
            result_at
          FROM periods
          ORDER BY rowid DESC
          LIMIT 10
        `).all();

        const signals = await env.DB.prepare(`
          SELECT
            s.period_id,
            s.prediction,
            s.confidence,
            s.actual_result,
            s.status,
            s.created_at,
            p.big_small
          FROM signals s
          LEFT JOIN periods p
            ON p.period_id = s.period_id
          ORDER BY s.id DESC
          LIMIT 10
        `).all();

        return json({
          nextPeriod: null,
          signal: signals.results?.[0] || null,
          history: history.results || [],
          signals: signals.results || [],
          notice: "Prediction engine is not configured yet."
        });
      }

      // ADMIN SUMMARY

      if (path === "/api/admin/summary" && req.method === "GET") {
        const auth = await requireRole(req, env, "admin");

        if (auth.error) return auth.error;

        if (!env.DB) {
          return json({ error: "Database not connected." }, 503);
        }

        const [
          periods,
          signals,
          devices,
          outcomes
        ] = await Promise.all([

          env.DB.prepare(
            "SELECT COUNT(*) AS total FROM periods"
          ).first(),

          env.DB.prepare(
            "SELECT COUNT(*) AS total FROM signals"
          ).first(),

          env.DB.prepare(
            "SELECT COUNT(*) AS total FROM devices"
          ).first(),

          env.DB.prepare(`
            SELECT
              SUM(CASE WHEN status = 'WIN' THEN 1 ELSE 0 END) AS wins,
              SUM(CASE WHEN status = 'LOSS' THEN 1 ELSE 0 END) AS losses,
              SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending
            FROM signals
          `).first()

        ]);

        return json({
          periods: periods?.total || 0,
          signals: signals?.total || 0,
          devices: devices?.total || 0,
          wins: outcomes?.wins || 0,
          losses: outcomes?.losses || 0,
          pending: outcomes?.pending || 0
        });
      }

      return json({ error: "Not found" }, 404);

    } catch (error) {
      return json({
        error: "Server error",
        detail: String(error?.message || error)
      }, 500);
    }
  },

  // AUTOMATIC CRON SYNC

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      (async () => {
        try {
          const result = await syncMarket(env);

          console.log(
            "WinGo Auto Sync:",
            JSON.stringify(result)
          );

        } catch (error) {
          console.error(
            "WinGo Auto Sync failed:",
            String(error?.message || error)
          );
        }
      })()
    );
  }

};
    
