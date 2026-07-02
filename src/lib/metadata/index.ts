import type { MetadataProvider, TrackMeta } from "./types";
import { spotifyProvider } from "./spotify";
import { oEmbedProvider } from "./oembed";

export type { TrackMeta } from "./types";

// 우선순위 순서. 나중에 승인된 Beatport / 로컬 오디오 분석기를 여기 추가.
const PROVIDERS: MetadataProvider[] = [spotifyProvider, oEmbedProvider];

// URL을 첫 매칭 Provider로 해석. 실패해도 최소 sourceUrl은 반환.
export async function resolveMetadata(url: string): Promise<TrackMeta> {
  const trimmed = url.trim();
  for (const p of PROVIDERS) {
    if (p.match(trimmed)) {
      try {
        return await p.fetch(trimmed);
      } catch {
        return { sourceUrl: trimmed };
      }
    }
  }
  return { sourceUrl: trimmed };
}
