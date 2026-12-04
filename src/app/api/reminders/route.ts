import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { sendNotification, type PushSubscription } from "web-push";
import { isSupportedPushEndpoint } from "@/lib/push-endpoint";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const received = Buffer.from(request.headers.get("Authorization") ?? "");
  if (!secret || expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_REMINDER_SECRET_KEY;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!url || !serviceKey || !publicKey || !privateKey || !subject) {
    return Response.json({ ok: false }, { status: 503 });
  }
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const today = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
  const due = `last_notified_on.is.null,last_notified_on.lt.${today}`;
  const result = await db.from("reminder_subscriptions").select("user_id, endpoint, subscription").or(due).limit(50);
  if (result.error) return Response.json({ ok: false }, { status: 503 });

  let sent = 0;
  let failed = 0;
  for (const row of result.data) {
    const subscription = row.subscription as PushSubscription | null;
    if (!subscription || subscription.endpoint !== row.endpoint || !isSupportedPushEndpoint(row.endpoint)) {
      failed += 1;
      continue;
    }
    const claim = await db.from("reminder_subscriptions").update({ last_notified_on: today })
      .eq("user_id", row.user_id).eq("endpoint", row.endpoint).or(due).select("endpoint");
    if (claim.error) { failed += 1; continue; }
    if (!claim.data.length) continue;
    try {
      await sendNotification(subscription, JSON.stringify({ kind: "daily-practice" }), {
        vapidDetails: { subject, publicKey, privateKey }, TTL: 3600, timeout: 5000,
      });
      sent += 1;
    } catch (error) {
      const code = (error as { statusCode?: number } | null)?.statusCode;
      if (code === 404 || code === 410) {
        await db.from("reminder_subscriptions").delete().eq("user_id", row.user_id).eq("endpoint", row.endpoint);
      } else {
        failed += 1;
      }
    }
  }
  return Response.json({ sent, failed });
}
