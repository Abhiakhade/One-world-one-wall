import { supabaseAdmin } from "../config/supabase.js";

function extractBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization;
  if (!header || typeof header !== "string") return null;

  const [scheme, token] = header.trim().split(/\s+/);
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") return null;
  return token;
}

function normalizeUser(authUser) {
  const meta = authUser.user_metadata || {};
  const appMeta = authUser.app_metadata || {};
  const roles = Array.isArray(appMeta.roles) ? appMeta.roles : [];

  return {
    id: authUser.id,
    email: authUser.email ?? null,
    emailVerified: Boolean(authUser.email_confirmed_at),
    displayName: meta.display_name || meta.full_name || meta.name || null,
    avatarUrl: meta.avatar_url || meta.picture || null,
    role: appMeta.role || meta.role || null,
    roles,
    raw: authUser,
  };
}

async function verifyToken(token) {
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) {
    return {
      user: null,
      error: error?.message || "Invalid or expired session token",
    };
  }
  return { user: normalizeUser(data.user), error: null };
}

/**
 * Enforces a valid Supabase Auth Bearer token.
 * Attaches req.user and req.accessToken on success.
 */
export async function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const { user, error } = await verifyToken(token);
    if (!user) {
      return res.status(401).json({ error: error || "Unauthorized" });
    }

    req.user = user;
    req.accessToken = token;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Attaches req.user if a valid Bearer token is present, otherwise continues as anonymous.
 */
export async function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    req.accessToken = null;
    return next();
  }

  try {
    const { user } = await verifyToken(token);
    req.user = user;
    req.accessToken = user ? token : null;
    return next();
  } catch {
    req.user = null;
    req.accessToken = null;
    return next();
  }
}

/**
 * Requires an authenticated user whose app_metadata/roles or ADMIN_EMAILS allowlist grants admin access.
 */
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const allowlist = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const emailMatch =
    req.user.email && allowlist.includes(req.user.email.toLowerCase());
  const roleMatch =
    req.user.role === "admin" ||
    req.user.role === "service_role" ||
    req.user.roles.includes("admin");

  if (!emailMatch && !roleMatch) {
    return res.status(403).json({ error: "Admin access required" });
  }

  return next();
}
