import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

type AuthUser = { id: string } | null | undefined;
export const AI_AUDIO_LIMIT = 1_500_000;
export const AI_REQUEST_LIMIT = 1_550_000;

export function ownerAuthorized(owner: string | undefined, user: AuthUser) {
  return Boolean(owner && user?.id === owner);
}

export async function verifyOwner(request: Request) {
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  const owner = process.env.ENVI_AI_USER_ID;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !owner || !url || !key) return null;
  const auth = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).auth;
  const { data, error } = await auth.getUser(token);
  return !error && ownerAuthorized(owner, data.user) ? owner : null;
}

export async function reserveBudget(owner: string, request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_AI_SECRET_KEY;
  if (!url || !key) return "unavailable";
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "local";
  const hash = createHmac("sha256", key).update(ip).digest("hex");
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc("envi_reserve_ai", { p_owner: owner, p_ip: hash })
    .abortSignal(AbortSignal.any([request.signal, AbortSignal.timeout(2500)]));
  return error ? "unavailable" : data === true ? "ok" : "limited";
}

export async function boundedBody(request: Request, limit: number) {
  const length = Number(request.headers.get("Content-Length"));
  if (length > limit) return null;
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const target = new Uint8Array(limit);
  let offset = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return target.slice(0, offset);
      if (offset + value.byteLength > limit) {
        void reader.cancel().catch(() => {});
        return null;
      }
      target.set(value, offset);
      offset += value.byteLength;
    }
  } finally { reader.releaseLock(); }
}

