import {
  CheckCircle2,
  FolderHeart,
  FolderPlus,
  ListMusic,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { APP_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import {
  addTrackToFolderAction,
  createFolderAction,
  deleteFolderAction,
  removeTrackFromFolderAction,
} from "./actions";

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

type CollectionView = {
  id: string;
  name: string;
  icon: string;
  type: "manual" | "smart";
  matchedTracks: TrackView[];
};

export default async function CollectionPage() {
  const [collections, tracks] = await Promise.all([
    prisma.collection.findMany({
      where: { userId: APP_USER_ID },
      orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
      include: {
        tracks: {
          orderBy: { position: "asc" },
          include: {
            track: {
              include: {
                artists: { include: { artist: true } },
                genres: { include: { genre: true } },
                tags: { include: { tag: true } },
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
    artistName: formatArtists(track.artists),
    bpm: track.bpm == null ? "" : String(track.bpm),
    musicalKey: track.musicalKey ?? "",
    energy: track.energy,
    favorite: track.favorite,
    status: track.status,
    tagNames: track.tags.map((item) => item.tag.name),
    genreNames: track.genres.map((item) => item.genre.name),
  }));

  const collectionViews: CollectionView[] = collections.map((collection) => {
    const matchedTracks =
      collection.type === "smart"
        ? trackViews.filter((track) => matchesRules(track, collection.rules))
        : collection.tracks.map((item) => ({
            id: item.track.id,
            title: item.track.title,
            artistName: formatArtists(item.track.artists),
            bpm: item.track.bpm == null ? "" : String(item.track.bpm),
            musicalKey: item.track.musicalKey ?? "",
            energy: item.track.energy,
            favorite: item.track.favorite,
            status: item.track.status,
            tagNames: item.track.tags.map((trackTag) => trackTag.tag.name),
            genreNames: item.track.genres.map((trackGenre) => trackGenre.genre.name),
          }));

    return {
      id: collection.id,
      name: collection.name,
      icon: collection.icon ?? "",
      type: collection.type,
      matchedTracks,
    };
  });

  const manualFolders = collectionViews.filter(
    (collection) => collection.type === "manual",
  );
  const smartFolders = collectionViews.filter(
    (collection) => collection.type === "smart",
  );
  const matchedTrackCount = new Set(
    collectionViews.flatMap((item) =>
      item.matchedTracks.map((track) => track.id),
    ),
  ).size;

  return (
    <>
      <PageHeader
        title="Collection"
        subtitle="Manual folders and smart folders for set prep."
      />

      <div className="mx-auto max-w-6xl px-8 py-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Manual folders" value={manualFolders.length} tone="muted" />
          <Stat label="Smart folders" value={smartFolders.length} tone="accent" />
          <Stat label="Foldered tracks" value={matchedTrackCount} tone="success" />
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-lg border border-border bg-surface/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <FolderPlus size={16} className="text-accent" />
              New folder
            </div>
            <form action={createFolderAction} className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
              <input
                name="name"
                required
                maxLength={64}
                placeholder="Folder name"
                className="h-10 min-w-0 rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-accent/60"
              />
              <input
                name="icon"
                maxLength={8}
                placeholder="Icon"
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-accent/60 sm:w-24"
              />
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black"
              >
                <Plus size={15} />
                Create
              </button>
            </form>
          </section>

          <section className="rounded-lg border border-border bg-surface/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <ListMusic size={16} className="text-success" />
              Add track
            </div>
            <form action={addTrackToFolderAction} className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
              <select
                name="collectionId"
                required
                disabled={manualFolders.length === 0}
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-accent/60 disabled:opacity-50"
              >
                <option value="">Choose folder</option>
                {manualFolders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
              <select
                name="trackId"
                required
                disabled={trackViews.length === 0}
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-accent/60 disabled:opacity-50"
              >
                <option value="">Choose track</option>
                {trackViews.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.title}
                    {track.artistName ? ` - ${track.artistName}` : ""}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={manualFolders.length === 0 || trackViews.length === 0}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold transition hover:border-success/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={15} />
                Add
              </button>
            </form>
          </section>
        </div>

        {collectionViews.length === 0 ? (
          <div className="mt-5 rounded-lg border border-border bg-surface/40 px-4 py-12 text-center text-sm text-muted">
            No folders yet.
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

function CollectionCard({ collection }: { collection: CollectionView }) {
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
                {collection.type === "smart" ? "smart" : "folder"}
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted">
            {collection.matchedTracks.length}
          </span>
          {collection.type === "manual" ? (
            <form action={deleteFolderAction}>
              <input type="hidden" name="collectionId" value={collection.id} />
              <button
                type="submit"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted transition hover:border-red-400/60 hover:text-red-300"
                aria-label="Delete folder"
                title="Delete folder"
              >
                <Trash2 size={13} />
              </button>
            </form>
          ) : null}
        </div>
      </div>

      {collection.matchedTracks.length > 0 ? (
        <ul className="grid gap-2">
          {collection.matchedTracks.slice(0, 8).map((track) => (
            <li
              key={track.id}
              className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-2 rounded-lg bg-background px-3 py-2"
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-medium">{track.title}</div>
                <div className="mt-1 truncate text-[11px] text-muted">
                  {track.artistName || "Unknown artist"}
                  {track.bpm && ` · ${track.bpm} BPM`}
                  {track.musicalKey && ` · ${track.musicalKey}`}
                </div>
              </div>
              {collection.type === "manual" ? (
                <form action={removeTrackFromFolderAction}>
                  <input type="hidden" name="collectionId" value={collection.id} />
                  <input type="hidden" name="trackId" value={track.id} />
                  <button
                    type="submit"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted transition hover:border-accent/60 hover:text-accent"
                    aria-label="Remove from folder"
                    title="Remove from folder"
                  >
                    <X size={13} />
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex min-h-24 items-center justify-center rounded-lg border border-border bg-background px-3 py-6 text-center text-xs text-muted">
          Empty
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

function formatArtists(
  artists: { artist: { name: string } }[],
) {
  return artists
    .map((item) => item.artist.name)
    .filter(Boolean)
    .join(", ");
}
