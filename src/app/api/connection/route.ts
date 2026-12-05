export function GET() {
  return new Response("envi-online", { headers: { "Cache-Control": "no-store" } });
}
