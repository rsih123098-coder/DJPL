import { PageHeader } from "@/components/PageHeader";
import { APP_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { LibraryClient, type LibraryTrack } from "./LibraryClient";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const tracks = await prisma.track.findMany({
    where: { userId: APP_USER_ID },
    orderBy: { createdAt: "desc" },
    include: {
      artists: { include: { artist: true } },
      genres: { include: { genre: true } },
      label: true,
      links: true,
      tags: { include: { tag: true } },
    },
  });

  const libraryTracks: LibraryTrack[] = tracks.map((track) => {
    const streamLink = track.links.find((link) => link.kind === "stream");

    return {
      id: track.id,
      title: track.title,
      artistName: track.artists.map((item) => item.artist.name).join(", "),
      labelName: track.label?.name ?? "",
      bpm: track.bpm == null ? "" : String(track.bpm),
      musicalKey: track.musicalKey ?? "",
      energy: track.energy,
      reasonSaved: track.reasonSaved ?? "",
      coverArtUrl: track.coverArtUrl ?? "",
      sourceUrl: streamLink?.url ?? "",
      platform: streamLink?.platform === "other" ? "" : (streamLink?.platform ?? ""),
      status: track.status,
      createdAt: track.createdAt.toISOString(),
      genreNames: track.genres.map((item) => item.genre.name),
      moodTags: track.tags
        .filter((item) => item.tag.category === "mood")
        .map((item) => item.tag.name),
      momentTags: track.tags
        .filter((item) => item.tag.category === "moment")
        .map((item) => item.tag.name),
      customTags: track.tags
        .filter((item) => item.tag.category === "custom")
        .map((item) => item.tag.name),
    };
  });

  const genres = uniqueSorted(libraryTracks.flatMap((track) => track.genreNames));
  const moods = uniqueSorted(libraryTracks.flatMap((track) => track.moodTags));
  const moments = uniqueSorted(libraryTracks.flatMap((track) => track.momentTags));

  const missingBpm = libraryTracks.filter((track) => !track.bpm).length;
  const missingKey = libraryTracks.filter((track) => !track.musicalKey).length;
  const missingGenre = libraryTracks.filter(
    (track) => track.genreNames.length === 0,
  ).length;

  return (
    <>
      <PageHeader
        title="Library"
        subtitle="전체 곡을 BPM, Key, 장르, Mood, Moment로 정리합니다"
      />
      <div className="mx-auto max-w-6xl px-8 py-6">
        <div className="grid gap-4 md:grid-cols-4">
          <Stat label="Total tracks" value={libraryTracks.length} tone="muted" />
          <Stat
            label="Decision ready"
            value={
              libraryTracks.filter((track) => track.status === "enriched")
                .length
            }
            tone="success"
          />
          <Stat label="BPM check" value={missingBpm} tone="accent" />
          <Stat label="Key check" value={missingKey} tone="accent" />
        </div>

        <div className="mt-5">
          <LibraryClient
            tracks={libraryTracks}
            genres={genres}
            moods={moods}
            moments={moments}
            missingGenreCount={missingGenre}
          />
        </div>
      </div>
    </>
  );
}

function uniqueSorted(values: string[]) {
  return [...new Set(values.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "accent" | "success" | "muted";
}) {
  const toneClass =
    tone === "accent"
      ? "text-accent"
      : tone === "success"
        ? "text-success"
        : "text-muted";

  return (
    <div className="rounded-lg border border-border bg-surface/40 px-4 py-3">
      <div className="text-xs text-muted">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${toneClass}`}>{value}</div>
    </div>
  );
}
