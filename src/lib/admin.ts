import { NextResponse } from "next/server";

/**
 * When ADMIN_SECRET is set, mutating routes require matching
 * `x-admin-secret` header (or Authorization: Bearer …).
 * Leave unset for local-only / Vercel Deployment Protection.
 */
export function requireAdmin(request: Request): NextResponse | null {
  const expected = process.env.ADMIN_SECRET?.trim();
  if (!expected) return null;

  const header =
    request.headers.get("x-admin-secret")?.trim() ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  if (header === expected) return null;

  return NextResponse.json(
    { error: "Unauthorized. Set the admin secret to upload or clear the brain." },
    { status: 401 },
  );
}
