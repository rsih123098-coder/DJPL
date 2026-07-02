import { CheckCircle2, FolderHeart, ListMusic, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { APP_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type TrackView = {
  id: string;
  title: string;
  artistName: string;
  bpm: string;
  musicalKey: string;
  energy: number | null;
  favorite: boolean;
  status: "captured" | "enriched";
  tagNames: string[];
  genreNames: string[];
};

type RuleClause = {
  field?: unknown;
  op?: unknown;
  value?: unknown;
};

export default async function CollectionPage() {
  const [collections, tracks] = await Promise.all([
    prisma.collection.findMany({
      where: { userId: APP_USER_ID },
      orderBy: { sortOrder: "asc" },
      include: {
        tracks: {
          orderBy: { position: "asc" },
          include: {
            track: {
              include: {
                artists: { include: { artist: true } },
              },
            },
          },
        },
      },
    }),
    prisma.track.findMany({
      where: { userId: APP_USER_ID },
      orderBy: { createdAt: "desc" },
      include: {
        artists: { include: { artist: true } },
        genres: { include: { genre: true } },
        tags: { include: { tag: true } },
      },
    }),
  ]);

  const trackViews: TrackView[] = tracks.map((track) => ({
    id: track.id,
    title: track.title,
    artistName: track.artists.map((item) => item.artist.name).join(", "),
    bpm: track.bpm == null ? "" : String(track.bpm),
    musicalKey: track.musicalKey ?? "",
    energy: track.energy,
    favorite: track.favorite,
    status: track.status,
    tagNames: track.tags.map((item) => item.tag.name),
    genreNames: track.genres.map((item) => item.genre.name),
  }));

  const collectionViews = collections.map((collection) => {
    const matchedTracks =
      collection.type === "smart"
        ? trackViews.filter((track) => matchesRules(track, collection.rules))
        : collection.tracks.map((item) => ({
            id: item.track.id,
            title: item.track.title,
            artistName: item.track.artists
              .map((artist) => artist.artist.name)
              .join(", "),
            bpm: item.track.bpm == null ? "" : String(item.track.bpm),
            musicalKey: item.track.musicalKey ?? "",
            energy: item.track.energy,
            favorite: item.track.favorite,
            status: item.track.status,
            tagNames: [],
            genreNames: [],
          }));

    return {
      id: collection.id,
      name: collection.name,
      icon: collection.icon ?? "",
      type: collection.type,
      matchedTracks,
    };
  });

  const smartCount = collectionViews.filter(
    (collection) => collection.type === "smart",
  ).length;
  const manualCount = collectionViews.filter(
    (collection) => collection.type === "manual",
  ).length;

  return (
    <>
      <PageHeader title="Collection" subtitle="스마트 폴더와 수동 폴더" />
      <div className="mx-auto max-w-6xl px-8 py-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Smart folders" value={smartCount} tone="accent" />
          <Stat label="Manual folders" value={manualCount} tone="muted" />
          <Stat
            label="Matched tracks"
            value={new Set(collectionViews.flatMap((item) => item.matchedTracks.map((track) => track.id))).size}
            tone="success"
          />
        </div>

        {collectionViews.length === 0 ? (
          <div className="mt-5 rounded-lg border border-border bg-surface/40 px-4 py-12 text-center text-sm text-muted">
            컬렉션 프리셋이 아직 없어요. `npm run db:seed`를 실행하면 기본 폴더가 생깁니다.
          </div>
        ) : (
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {collectionViews.map((collection) => (
              <CollectionCard key={collection.id} collection={collection} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function matchesRules(track: TrackView, rules: unknown) {
  const clauses = getRuleClauses(rules);
  if (clauses.length === 0) return false;

  return clauses.every((clause) => {
    const field = String(clause.field ?? "");
    const op = String(clause.op ?? "");
    const value = clause.value;

    if (field === "favorite" && op === "eq") {
      return track.favorite === Boolean(value);
    }

    if (field === "tag" && op === "has") {
      return track.tagNames.includes(String(value));
    }

    if (field === "genre" && op === "has") {
      return track.genreNames.includes(String(value));
    }

    if (field === "status" && op === "eq") {
      return track.status === value;
    }

    return false;
  });
}

function getRuleClauses(rules: unknown): RuleClause[] {
  if (!rules || typeof rules !== "object") return [];

  const maybeRules = rules as { all?: unknown };
  return Array.isArray(maybeRules.all)
    ? (maybeRules.all as RuleClause[])
    : [];
}

function CollectionCard({
  collection,
}: {
  collection: {
    name: string;
    icon: string;
    type: "manual" | "smart";
    matchedTracks: TrackView[];
  };
}) {
  const sampleTracks = collection.matchedTracks.slice(0, 4);

  return (
    <section className="grid min-h-52 gap-4 rounded-lg border border-border bg-surface/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-base">
              {collection.icon || <FolderHeart size={17} />}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">
                {collection.name}
              </h2>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                {collection.type === "smart" ? (
                  <Sparkles size={12} />
                ) : (
                  <ListMusic size={12} />
                )}
                {collection.type}
              </div>
            </div>
          </div>
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted">
          {collection.matchedTracks.length}곡
        </span>
      </div>

      {sampleTracks.length > 0 ? (
        <ul className="grid gap-2">
          {sampleTracks.map((track) => (
            <li key={track.id} className="min-w-0 rounded-lg bg-background px-3 py-2">
              <div className="truncate text-xs font-medium">{track.title}</div>
              <div className="mt-1 truncate text-[11px] text-muted">
                {track.artistName || "아티스트 미입력"}
                {track.bpm && ` · ${track.bpm} BPM`}
                {track.musicalKey && ` · ${track.musicalKey}`}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex min-h-24 items-center justify-center rounded-lg border border-border bg-background px-3 py-6 text-center text-xs text-muted">
          아직 담긴 곡이 없어요.
        </div>
      )}
    </section>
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
      <div className="flex items-center gap-1.5 text-xs text-muted">
        {tone === "success" ? <CheckCircle2 size={13} /> : null}
        {label}
      </div>
      <div className={`mt-1 text-2xl font-semibold ${toneClass}`}>{value}</div>
    </div>
  );
}
