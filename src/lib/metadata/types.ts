// 메타데이터 Provider 추상화 (설계 §6.1)
// URL 붙여넣기 → 매칭되는 첫 Provider로 자동채움. 빈 필드(특히 bpm/key)는 수동 폴백.

export type TrackMeta = {
  title?: string;
  artist?: string;
  artworkUrl?: string;
  label?: string;
  genreNames?: string[];
  bpm?: number;
  musicalKey?: string;
  durationSec?: number;
  platform?: string; // soundcloud | spotify | youtube | ...
  sourceUrl?: string;
};

export interface MetadataProvider {
  name: string;
  match(url: string): boolean;
  fetch(url: string): Promise<TrackMeta>;
}
