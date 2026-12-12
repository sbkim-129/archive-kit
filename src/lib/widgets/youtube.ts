/** 유튜브 주소(watch/youtu.be/embed/shorts 등 여러 형태)에서 영상 id만 뽑아낸다. 못 찾으면 null. */
export function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const patterns = [
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?(?:.*&)?v=([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const match = re.exec(trimmed);
    if (match) return match[1];
  }
  // id를 그대로 붙여넣었을 수도 있다.
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  return null;
}

/**
 * 영상 썸네일(앨범 표지 대용).
 * - mq(320x180): 16:9 그대로라 위아래 검은 띠가 없다. 작은 표지용.
 * - hq(480x360): 해상도가 높지만 16:9 영상이면 위아래에 검은 띠가 있다 — 큰 정사각형 표지에서 1.34배 키워 띠를 잘라낸다.
 */
export function youTubeThumbnailUrl(videoId: string, quality: "mq" | "hq" = "mq"): string {
  return `https://i.ytimg.com/vi/${videoId}/${quality}default.jpg`;
}
