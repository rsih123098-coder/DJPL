import type { MetadataProvider, TrackMeta } from "./types";

// oEmbed 기반 (인증 불필요): SoundCloud / YouTube 제목·썸네일·작성자.
// bpm/key는 제공 안 됨 → 수동 입력.

type OEmbedResponse = {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
};

function endpointFor(url: string): { endpoint: string; platform: string } | null {
  if (/soundcloud\.com/i.test(url)) {
    return {
      endpoint: `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(url)}`,
      platform: "soundcloud",
    };
  }
  if (/(youtube\.com|youtu\.be)/i.test(url)) {
    return {
      endpoint: `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
      platform: "youtube",
    };
  }
  return null;
}

export const oEmbedProvider: MetadataProvider = {
  name: "oembed",
  match(url) {
    return endpointFor(url) !== null;
  },
  async fetch(url) {
    const target = endpointFor(url);
    if (!target) return {};
    const res = await fetch(target.endpoint, { headers: { Accept: "application/json" } });
    if (!res.ok) return { platform: target.platform, sourceUrl: url };
    const data = (await res.json()) as OEmbedResponse;
    const meta: TrackMeta = {
      title: data.title,
      artist: data.author_name,
      artworkUrl: data.thumbnail_url,
      platform: target.platform,
      sourceUrl: url,
    };
    return meta;
  },
};
