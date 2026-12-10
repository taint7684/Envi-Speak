export function getYouTubeId(input: string): string | null {
  try {
    // Cho phép nhập cả mã video trần (11 ký tự) hoặc link đầy đủ.
    const trimmed = input.trim();
    if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    const pieces = url.pathname.split("/").filter(Boolean);
    let id: string | null = null;
    if (host === "youtu.be") {
      id = pieces[0] ?? null;
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)) {
      id = url.searchParams.get("v") ?? null;
      if (!id && ["embed", "shorts", "live"].includes(pieces[0])) id = pieces[1] ?? null;
    } else if (host.includes("youtube-nocookie.com")) {
      id = url.searchParams.get("v") ?? null;
      if (!id && pieces[0] === "embed") id = pieces[1] ?? null;
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function stripYouTubeParams(input: string): string {
  const id = getYouTubeId(input);
  if (!id) return input;
  return `https://www.youtube.com/watch?v=${id}`;
}

export function getYouTubeStartSeconds(input: string): number {
  try {
    const url = new URL(input);
    const value = url.searchParams.get("t") ?? url.searchParams.get("start") ?? "";
    if (/^\d{1,9}$/.test(value)) return Number(value);
    const match = value.match(/^(?:(\d{1,5})h)?(?:(\d{1,5})m)?(?:(\d{1,5})s)?$/);
    return match ? Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0) : 0;
  } catch { return 0; }
}
