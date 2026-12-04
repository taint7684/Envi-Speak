export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[\w-]{11}$/.test(id)) return Response.json({ embeddable: false }, { status: 400 });
  try {
    const url = new URL("https://www.youtube.com/oembed");
    url.searchParams.set("url", `https://www.youtube.com/watch?v=${id}`);
    url.searchParams.set("format", "json");
    const response = await fetch(url, {
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(4000)]),
    });
    return Response.json({ embeddable: response.ok });
  } catch {
    return Response.json({ embeddable: false });
  }
}
