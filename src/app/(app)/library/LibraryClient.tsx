"use client";

import Image from "next/image";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Filter,
  Music2,
  Search,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";

export type LibraryTrack = {
  id: string;
  title: string;
  artistName: string;
  labelName: string;
  bpm: string;
  musicalKey: string;
  energy: number | null;
  reasonSaved: string;
  coverArtUrl: string;
  sourceUrl: string;
  platform: string;
  status: "captured" | "enriched";
  createdAt: string;
  genreNames: string[];
  moodTags: string[];
  momentTags: string[];
  customTags: string[];
};

type StatusFilter = "all" | "captured" | "enriched";
type CleanupFilter = "all" | "missing-bpm" | "missing-key" | "missing-genre";

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  month: "short",
  day: "numeric",
});

export function LibraryClient({
  tracks,
  genres,
  moods,
  moments,
  missingGenreCount,
}: {
  tracks: LibraryTrack[];
  genres: string[];
  moods: string[];
  moments: string[];
  missingGenreCount: number;
}) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("all");
  const [mood, setMood] = useState("all");
  const [moment, setMoment] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [cleanup, setCleanup] = useState<CleanupFilter>("all");

  const filteredTracks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return tracks.filter((track) => {
      const searchable = [
        track.title,
        track.artistName,
        track.labelName,
        track.musicalKey,
        ...track.genreNames,
        ...track.moodTags,
        ...track.momentTags,
        ...track.customTags,
      ]
        .join(" ")
        .toLowerCase();

      if (normalizedQuery && !searchable.includes(normalizedQuery)) {
        return false;
      }

      if (genre !== "all" && !track.genreNames.includes(genre)) return false;
      if (mood !== "all" && !track.moodTags.includes(mood)) return false;
      if (moment !== "all" && !track.momentTags.includes(moment)) return false;
      if (status !== "all" && track.status !== status) return false;
      if (cleanup === "missing-bpm" && track.bpm) return false;
      if (cleanup === "missing-key" && track.musicalKey) return false;
      if (cleanup === "missing-genre" && track.genreNames.length > 0) {
        return false;
      }

      return true;
    });
  }, [cleanup, genre, moment, mood, query, status, tracks]);

  function resetFilters() {
    setQuery("");
    setGenre("all");
    setMood("all");
    setMoment("all");
    setStatus("all");
    setCleanup("all");
  }

  return (
    <div className="grid gap-5">
      <div className="rounded-lg border border-border bg-surface/40 p-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5">
            <Search size={16} className="shrink-0 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="곡, 아티스트, 장르, 태그 검색"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
            />
          </label>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <SelectFilter
              label="Genre"
              value={genre}
              options={genres}
              onChange={setGenre}
            />
            <SelectFilter
              label="Mood"
              value={mood}
              options={moods}
              onChange={setMood}
            />
            <SelectFilter
              label="Moment"
              value={moment}
              options={moments}
              onChange={setMoment}
            />
            <SelectFilter
              label="Cleanup"
              value={cleanup}
              options={[
                { label: "BPM 없음", value: "missing-bpm" },
                { label: "Key 없음", value: "missing-key" },
                { label: "장르 없음", value: "missing-genre" },
              ]}
              onChange={(value) => setCleanup(value as CleanupFilter)}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            <SegmentButton
              active={status === "all"}
              onClick={() => setStatus("all")}
              label="All"
            />
            <SegmentButton
              active={status === "captured"}
              onClick={() => setStatus("captured")}
              label="Needs reflection"
            />
            <SegmentButton
              active={status === "enriched"}
              onClick={() => setStatus("enriched")}
              label="Decision ready"
            />
          </div>

          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Filter size={13} />
              {filteredTracks.length}/{tracks.length}곡
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-border px-2.5 py-1.5 transition hover:bg-surface-2 hover:text-foreground"
            >
              초기화
            </button>
          </div>
        </div>
      </div>

      {tracks.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-3">
          <QueueCard
            label="BPM 확인"
            value={tracks.filter((track) => !track.bpm).length}
            onClick={() => setCleanup("missing-bpm")}
          />
          <QueueCard
            label="Key 확인"
            value={tracks.filter((track) => !track.musicalKey).length}
            onClick={() => setCleanup("missing-key")}
          />
          <QueueCard
            label="장르 확인"
            value={missingGenreCount}
            onClick={() => setCleanup("missing-genre")}
          />
        </div>
      ) : null}

      {tracks.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface/40 px-4 py-12 text-center text-sm text-muted">
          Digging에서 첫 곡을 저장하면 Library에 자동으로 들어옵니다.
        </div>
      ) : filteredTracks.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface/40 px-4 py-12 text-center text-sm text-muted">
          조건에 맞는 곡이 없어요.
        </div>
      ) : (
        <ul className="grid gap-2">
          {filteredTracks.map((track) => (
            <TrackRow key={track.id} track={track} />
          ))}
        </ul>
      )}
    </div>
  );
}

function SelectFilter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[] | { label: string; value: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-accent/60"
      >
        <option value="all">All</option>
        {options.map((option) => {
          const item =
            typeof option === "string"
              ? { label: option, value: option }
              : option;

          return (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

function SegmentButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border px-3 py-1.5 text-xs transition ${
        active
          ? "border-accent/60 bg-accent/15 text-foreground"
          : "border-border text-muted hover:bg-surface-2 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function QueueCard({
  label,
  value,
  onClick,
}: {
  label: string;
  value: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between rounded-lg border border-border bg-surface/40 px-4 py-3 text-left transition hover:bg-surface-2/60"
    >
      <span className="inline-flex items-center gap-2 text-sm text-muted">
        <SlidersHorizontal size={15} />
        {label}
      </span>
      <span className="text-lg font-semibold text-accent">{value}</span>
    </button>
  );
}

function TrackRow({ track }: { track: LibraryTrack }) {
  return (
    <li className="grid gap-3 rounded-lg border border-border bg-surface/40 p-3 transition hover:bg-surface-2/60 md:grid-cols-[auto_1fr_auto]">
      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg bg-background">
        {track.coverArtUrl ? (
          <Image
            src={track.coverArtUrl}
            alt=""
            width={56}
            height={56}
            unoptimized
            className="h-full w-full object-cover"
          />
        ) : (
          <Music2 size={18} className="text-muted" />
        )}
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-medium">{track.title}</h3>
          <StatusBadge status={track.status} />
        </div>
        <div className="mt-1 truncate text-xs text-muted">
          {track.artistName || "아티스트 미입력"}
          {track.labelName && ` · ${track.labelName}`}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {track.bpm ? <Pill>{track.bpm} BPM</Pill> : <MissingPill>BPM</MissingPill>}
          {track.musicalKey ? (
            <Pill>{track.musicalKey}</Pill>
          ) : (
            <MissingPill>Key</MissingPill>
          )}
          {track.energy != null ? <Pill>Energy {track.energy}</Pill> : null}
          {track.genreNames.length > 0 ? (
            track.genreNames.slice(0, 4).map((genre) => (
              <Pill key={`genre-${genre}`}>{genre}</Pill>
            ))
          ) : (
            <MissingPill>Genre</MissingPill>
          )}
          {[...track.moodTags, ...track.momentTags, ...track.customTags]
            .slice(0, 5)
            .map((tag) => (
              <Pill key={`tag-${tag}`}>{tag}</Pill>
            ))}
        </div>
        {track.reasonSaved ? (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
            {track.reasonSaved}
          </p>
        ) : null}
      </div>

      <div className="flex flex-row gap-2 md:flex-col md:items-end md:justify-between">
        <span className="text-xs text-muted">
          {dateFormatter.format(new Date(track.createdAt))}
        </span>
        {track.sourceUrl ? (
          <a
            href={track.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition hover:bg-surface-2 hover:text-foreground"
            aria-label="원본 링크 열기"
            title="원본 링크 열기"
          >
            <ExternalLink size={14} />
          </a>
        ) : null}
      </div>
    </li>
  );
}

function StatusBadge({ status }: { status: "captured" | "enriched" }) {
  if (status === "enriched") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/5 px-2 py-0.5 text-[10px] text-success">
        <CheckCircle2 size={11} />
        decision ready
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/5 px-2 py-0.5 text-[10px] text-accent">
      <Zap size={11} />
      needs reflection
    </span>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted">
      {children}
    </span>
  );
}

function MissingPill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/5 px-2 py-0.5 text-[10px] text-accent">
      <AlertTriangle size={10} />
      {children}
    </span>
  );
}
