import type { MetadataProvider, TrackMeta } from "./types";

// Spotify Provider (선택). SPOTIFY_CLIENT_ID/SECRET 있을 때만 활성.
// ⚠️ 2024-11부터 신규 앱은 audio-features(BPM/Key) 미제공 → title/artist/artwork/duration만.

let tokenCache: { token: string; expires: number } | null = null;

async function getToken(): Promise<string | null> {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) return null;
  if (tokenCache && tokenCache.expires > Date.now() + 5000) return tokenCache.token;

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache = {
    token: data.access_token,
    expires: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

function extractTrackId(url: string): string | null {
  const m = url.match(/track[/:]([a-zA-Z0-9]+)/);
  return m ? m[1] : null;
}

async function fetchArtistGenres(token: string, artistIds: string[]) {
  const ids = [...new Set(artistIds.filter(Boolean))].slice(0, 10);
  if (ids.length === 0) return [];

  const res = await fetch(
    `https://api.spotify.com/v1/artists?ids=${ids.join(",")}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!res.ok) return [];

  const data = (await res.json()) as {
    artists?: { genres?: string[] }[];
  };

  return [
    ...new Set(
      (data.artists ?? [])
        .flatMap((artist) => artist.genres ?? [])
        .map((genre) => genre.trim())
        .filter(Boolean),
    ),
  ].slice(0, 8);
}

export const spotifyProvider: MetadataProvider = {
  name: "spotify",
  match(url) {
    return /open\.spotify\.com\/track|spotify:track:/i.test(url);
  },
  async fetch(url) {
    const id = extractTrackId(url);
    const token = await getToken();
    if (!id || !token) return { platform: "spotify", sourceUrl: url };

    const res = await fetch(`https://api.spotify.com/v1/tracks/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { platform: "spotify", sourceUrl: url };
    const t = (await res.json()) as {
      name: string;
      duration_ms: number;
      artists: { id: string; name: string }[];
      album: { name: string; images: { url: string }[] };
    };
    const genreNames = await fetchArtistGenres(
      token,
      t.artists?.map((artist) => artist.id) ?? [],
    );
    const meta: TrackMeta = {
      title: t.name,
      artist: t.artists?.map((a) => a.name).join(", "),
      artworkUrl: t.album?.images?.[0]?.url,
      label: t.album?.name, // 실제 레이블 아님, 앨범명 (참고용)
      genreNames,
      durationSec: Math.round(t.duration_ms / 1000),
      platform: "spotify",
      sourceUrl: url,
    };
    return meta;
  },
};
