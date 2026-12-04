export function getYouTubeId(input: string) {
  try {
    const url = new URL(input);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:") return null;
    const pieces = url.pathname.split("/").filter(Boolean);
    const id = host === "youtu.be" ? pieces[0]
      : ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)
        ? url.searchParams.get("v") ?? (["embed", "shorts"].includes(pieces[0]) ? pieces[1] : "")
        : "";
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
