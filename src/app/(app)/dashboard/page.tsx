import Link from "next/link";
import {
  ArrowRight,
  Gauge,
  Library,
  ListMusic,
  Music2,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { APP_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [tracks, captured, enriched, total] = await Promise.all([
    prisma.track.findMany({
      where: { userId: APP_USER_ID },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        artists: { include: { artist: true } },
        genres: { include: { genre: true } },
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

  const missingBpm = tracks.filter((track) => track.bpm == null).length;
  const missingKey = tracks.filter((track) => !track.musicalKey).length;
  const missingGenre = tracks.filter((track) => track.genres.length === 0).length;
  const recentWithCoreMeta = tracks.filter(
    (track) => track.bpm != null && track.musicalKey,
  ).length;

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Your latest digging, metadata health, and next DJ prep steps."
        actions={
          <Link
            href="/digging"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:border-accent/50"
          >
            <Music2 size={16} />
            Add track
          </Link>
        }
      />

      <div className="mx-auto max-w-6xl px-8 py-6">
        <div className="grid gap-4 md:grid-cols-4">
          <Stat
            icon={<Library size={18} />}
            label="Total tracks"
            value={total}
            tone="muted"
          />
          <Stat
            icon={<Sparkles size={18} />}
            label="Decision ready"
            value={enriched}
            tone="success"
          />
          <Stat
            icon={<ListMusic size={18} />}
            label="Reflection queue"
            value={captured}
            tone="accent"
          />
          <Stat
            icon={<Gauge size={18} />}
            label="Recent BPM + Key"
            value={recentWithCoreMeta}
            tone="muted"
          />
        </div>

        {total === 0 ? (
          <div className="mt-6 rounded-lg border border-border bg-surface/40 px-6 py-10 text-center">
            <p className="text-sm font-medium">No tracks captured yet.</p>
            <p className="mt-2 text-sm text-muted">
              Start in Digging, then this dashboard will summarize your library.
            </p>
            <Link
              href="/digging"
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-black"
            >
              Open Digging
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Latest captures</h2>
                <Link
                  href="/library"
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-foreground"
                >
                  View library
                  <ArrowRight size={14} />
                </Link>
              </div>
              <div className="grid gap-3">
                {tracks.map((track) => {
                  const artistName =
                    track.artists
                      .map((item) => item.artist.name)
                      .filter(Boolean)
                      .join(", ") || "Unknown artist";
                  const genreNames = track.genres
                    .map((item) => item.genre.name)
                    .slice(0, 2);
                  const moodTags = track.tags
                    .filter((item) => item.tag.category === "mood")
                    .map((item) => item.tag.name)
                    .slice(0, 2);

                  return (
                    <article
                      key={track.id}
                      className="rounded-lg border border-border bg-surface/40 p-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold">
                            {track.title}
                          </h3>
                          <p className="mt-1 truncate text-xs text-muted">
                            {artistName}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-medium ${
                            track.status === "enriched"
                              ? "bg-success/10 text-success"
                              : "bg-accent/10 text-accent"
                          }`}
                        >
                          {track.status === "enriched" ? "Ready" : "Queue"}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-muted">
                        <Chip label={track.bpm == null ? "BPM needed" : `${track.bpm} BPM`} />
                        <Chip label={track.musicalKey ?? "Key needed"} />
                        {genreNames.map((name) => (
                          <Chip key={name} label={name} />
                        ))}
                        {moodTags.map((name) => (
                          <Chip key={name} label={name} />
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <aside>
              <h2 className="mb-3 text-sm font-semibold">Prep checks</h2>
              <div className="space-y-3">
                <CheckItem
                  label="BPM missing in recent captures"
                  value={missingBpm}
                  href="/library"
                />
                <CheckItem
                  label="Key missing in recent captures"
                  value={missingKey}
                  href="/library"
                />
                <CheckItem
                  label="Genre missing in recent captures"
                  value={missingGenre}
                  href="/library"
                />
              </div>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}

function Stat({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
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
      <div className={`mb-3 ${toneClass}`}>{icon}</div>
      <div className="text-xs text-muted">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${toneClass}`}>{value}</div>
    </div>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-border bg-background/40 px-2 py-1">
      {label}
    </span>
  );
}

function CheckItem({
  label,
  value,
  href,
}: {
  label: string;
  value: number;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface/40 p-4 hover:border-accent/40"
    >
      <span className="text-sm text-muted">{label}</span>
      <span
        className={`rounded-full px-2 py-1 text-xs font-semibold ${
          value > 0 ? "bg-accent/10 text-accent" : "bg-success/10 text-success"
        }`}
      >
        {value}
      </span>
    </Link>
  );
}
