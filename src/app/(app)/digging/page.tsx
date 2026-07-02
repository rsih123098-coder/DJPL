import { AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { APP_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { DiggingClient } from "./DiggingClient";
import { RecentTracksClient } from "./RecentTracksClient";
import type { DiggingTrack } from "./types";

export const dynamic = "force-dynamic";

export default async function DiggingPage() {
  const [tracks, pending, enriched, total] = await Promise.all([
    prisma.track.findMany({
      where: { userId: APP_USER_ID },
      orderBy: { createdAt: "desc" },
      take: 18,
      include: {
        artists: { include: { artist: true } },
        genres: { include: { genre: true } },
        label: true,
        links: true,
        tags: { include: { tag: true } },
      },
    }),
    prisma.track.count({
      where: { userId: APP_USER_ID, status: "captured" },
    }),
    prisma.track.count({
      where: { userId: APP_USER_ID, status: "enriched" },
    }),
    prisma.track.count({
      where: { userId: APP_USER_ID },
    }),
  ]);

  const recentTracks: DiggingTrack[] = tracks.map((track) => {
    const streamLink = track.links.find((link) => link.kind === "stream");

    return {
      id: track.id,
      title: track.title,
      artistName: track.artists
        .map((item) => item.artist.name)
        .filter(Boolean)
        .join(", "),
      labelName: track.label?.name ?? "",
      bpm: track.bpm == null ? "" : String(track.bpm),
      musicalKey: track.musicalKey ?? "",
      energy: track.energy,
      reasonSaved: track.reasonSaved ?? "",
      feeling: track.feeling ?? "",
      imageMoment: track.imageMoment ?? "",
      coverArtUrl: track.coverArtUrl ?? "",
      sourceUrl: streamLink?.url ?? "",
      platform: streamLink?.platform === "other" ? "" : (streamLink?.platform ?? ""),
      durationSec: track.durationSec,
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

  return (
    <>
      <PageHeader
        title="Digging"
        subtitle="Spotify와 YouTube에서 발견한 곡을 DJ 결정 단서로 저장합니다"
      />
      <div className="mx-auto max-w-5xl px-8 py-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Reflection queue" value={pending} tone="accent" />
          <Stat label="Decision ready" value={enriched} tone="success" />
          <Stat label="Total captures" value={total} tone="muted" />
        </div>

        <div className="mt-5">
          <DiggingClient />
        </div>

        {pending > 0 ? (
          <div className="mt-6 flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
            <AlertTriangle size={16} className="shrink-0 text-accent" />
            <span>
              <strong>{pending}곡</strong>이 아직 이유와 시간대를 기다리고 있어요.
            </span>
          </div>
        ) : null}

        <div className="mt-8">
          <RecentTracksClient tracks={recentTracks} totalCount={total} />
        </div>
      </div>
    </>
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
