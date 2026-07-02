"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import {
  CheckCircle2,
  Loader2,
  Music2,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  deleteTrackAction,
  updateTrackAction,
  type CaptureInput,
} from "./actions";
import { MOMENT_TAGS, MOOD_TAGS } from "./tagOptions";
import type { DiggingTrack } from "./types";

type TrackDraft = {
  title: string;
  artistName: string;
  labelName: string;
  bpm: string;
  musicalKey: string;
  energy: string;
  reasonSaved: string;
  feeling: string;
  imageMoment: string;
  coverArtUrl: string;
  sourceUrl: string;
  platform: string;
  durationSec: string;
  genreNames: string[];
  moodTags: string[];
  momentTags: string[];
  customTags: string[];
};

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  month: "short",
  day: "numeric",
});

function splitCustomTags(value: string) {
  return value
    .split(/[,\s]+/)
    .map((tag) => tag.trim().replace(/^#+/, ""))
    .filter(Boolean)
    .map((tag) => tag.slice(0, 32));
}

function splitGenreNames(value: string) {
  return value
    .split(",")
    .map((genre) => genre.trim())
    .filter(Boolean)
    .map((genre) => genre.slice(0, 64));
}

function mergeTags(current: string[], incoming: string[]) {
  return [...new Set([...current, ...incoming])].slice(0, 24);
}

function mergeGenres(current: string[], incoming: string[]) {
  return [...new Set([...current, ...incoming])].slice(0, 12);
}

function optionalText(value: string) {
  return value.trim() || undefined;
}

function optionalNumber(value: string) {
  return value.trim() ? Number(value) : undefined;
}

function toDraft(track: DiggingTrack): TrackDraft {
  return {
    title: track.title,
    artistName: track.artistName,
    labelName: track.labelName,
    bpm: track.bpm,
    musicalKey: track.musicalKey,
    energy: track.energy == null ? "" : String(track.energy),
    reasonSaved: track.reasonSaved,
    feeling: track.feeling,
    imageMoment: track.imageMoment,
    coverArtUrl: track.coverArtUrl,
    sourceUrl: track.sourceUrl,
    platform: track.platform,
    durationSec: track.durationSec == null ? "" : String(track.durationSec),
    genreNames: track.genreNames,
    moodTags: track.moodTags,
    momentTags: track.momentTags,
    customTags: track.customTags,
  };
}

function toInput(draft: TrackDraft): CaptureInput {
  return {
    title: draft.title.trim(),
    artistName: optionalText(draft.artistName),
    labelName: optionalText(draft.labelName),
    bpm: optionalNumber(draft.bpm),
    musicalKey: optionalText(draft.musicalKey),
    energy: optionalNumber(draft.energy),
    reasonSaved: optionalText(draft.reasonSaved),
    feeling: optionalText(draft.feeling),
    imageMoment: optionalText(draft.imageMoment),
    genreNames: draft.genreNames,
    moodTags: draft.moodTags,
    momentTags: draft.momentTags,
    customTags: draft.customTags,
    durationSec: optionalNumber(draft.durationSec),
    coverArtUrl: optionalText(draft.coverArtUrl),
    sourceUrl: optionalText(draft.sourceUrl),
    platform: optionalText(draft.platform),
  };
}

export function RecentTracksClient({
  tracks,
  totalCount,
}: {
  tracks: DiggingTrack[];
  totalCount: number;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TrackDraft | null>(null);
  const [genreInput, setGenreInput] = useState("");
  const [customTagInput, setCustomTagInput] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function beginEdit(track: DiggingTrack) {
    setEditingId(track.id);
    setDraft(toDraft(track));
    setGenreInput("");
    setCustomTagInput("");
    setMessage(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
    setGenreInput("");
    setCustomTagInput("");
    setMessage(null);
  }

  function setDraftValue<K extends keyof TrackDraft>(
    key: K,
    value: TrackDraft[K],
  ) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  function toggleDraftTag(key: "moodTags" | "momentTags", tag: string) {
    if (!draft) return;

    const selected = draft[key];
    setDraftValue(
      key,
      (selected.includes(tag)
        ? selected.filter((item) => item !== tag)
        : [...selected, tag]) as TrackDraft[typeof key],
    );
  }

  function addCustomTags() {
    if (!draft) return;

    const next = splitCustomTags(customTagInput);
    if (next.length === 0) return;

    setDraftValue("customTags", mergeTags(draft.customTags, next));
    setCustomTagInput("");
  }

  function addGenreNames() {
    if (!draft) return;

    const next = splitGenreNames(genreInput);
    if (next.length === 0) return;

    setDraftValue("genreNames", mergeGenres(draft.genreNames, next));
    setGenreInput("");
  }

  function saveEdit(trackId: string) {
    if (!draft || !draft.title.trim() || busyId) return;

    setBusyId(trackId);
    setMessage(null);

    startTransition(async () => {
      const res = await updateTrackAction(trackId, toInput(draft));
      setBusyId(null);

      if (res.ok) {
        cancelEdit();
        router.refresh();
      } else {
        setMessage(res.error);
      }
    });
  }

  function deleteTrack(track: DiggingTrack) {
    if (busyId) return;

    const confirmed = window.confirm(`"${track.title}" 곡을 삭제할까요?`);
    if (!confirmed) return;

    setBusyId(track.id);
    setMessage(null);

    startTransition(async () => {
      const res = await deleteTrackAction(track.id);
      setBusyId(null);

      if (res.ok) {
        if (editingId === track.id) cancelEdit();
        router.refresh();
      } else {
        setMessage(res.error);
      }
    });
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted">최근 캡처</h2>
        <span className="text-xs text-muted">
          {totalCount ? `${tracks.length}/${totalCount}곡 표시 중` : "비어 있음"}
        </span>
      </div>

      {message ? (
        <div className="mb-3 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
          {message}
        </div>
      ) : null}

      {tracks.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface/40 px-4 py-10 text-center text-sm text-muted">
          첫 곡을 저장하면 여기에 DJ decision log가 쌓입니다.
        </div>
      ) : (
        <ul className="grid gap-2">
          {tracks.map((track) => {
            const isEditing = editingId === track.id && draft;
            const isBusy = busyId === track.id && pending;

            return (
              <li
                key={track.id}
                className="rounded-lg border border-border bg-surface/40 p-3 transition hover:bg-surface-2/60"
              >
                {isEditing ? (
                  <EditTrackForm
                    draft={draft}
                    isBusy={isBusy}
                    genreInput={genreInput}
                    customTagInput={customTagInput}
                    onGenreInput={setGenreInput}
                    onCustomTagInput={setCustomTagInput}
                    onChange={setDraftValue}
                    onAddGenreNames={addGenreNames}
                    onRemoveGenre={(genre) =>
                      setDraftValue(
                        "genreNames",
                        draft.genreNames.filter((item) => item !== genre),
                      )
                    }
                    onToggleTag={toggleDraftTag}
                    onAddCustomTags={addCustomTags}
                    onRemoveCustomTag={(tag) =>
                      setDraftValue(
                        "customTags",
                        draft.customTags.filter((item) => item !== tag),
                      )
                    }
                    onSave={() => saveEdit(track.id)}
                    onCancel={cancelEdit}
                  />
                ) : (
                  <TrackSummary
                    track={track}
                    isBusy={isBusy}
                    onEdit={() => beginEdit(track)}
                    onDelete={() => deleteTrack(track)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function TrackSummary({
  track,
  isBusy,
  onEdit,
  onDelete,
}: {
  track: DiggingTrack;
  isBusy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-[auto_1fr_auto]">
      <TrackCover url={track.coverArtUrl} size={56} />

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-medium">{track.title}</h3>
          <StatusBadge status={track.status} />
        </div>
        <div className="mt-1 truncate text-xs text-muted">
          {track.artistName || "아티스트 미입력"}
          {track.bpm && ` · ${track.bpm} BPM`}
          {track.musicalKey && ` · ${track.musicalKey}`}
          {track.energy != null && ` · Energy ${track.energy}`}
        </div>

        {track.reasonSaved ? (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
            {track.reasonSaved}
          </p>
        ) : null}

        <TagPills track={track} />
      </div>

      <div className="flex flex-row gap-2 md:flex-col md:items-end md:justify-between">
        <span className="text-xs text-muted">
          {dateFormatter.format(new Date(track.createdAt))}
        </span>
        <div className="flex flex-wrap items-center gap-1.5 md:justify-end">
          <CheckState label="BPM" ok={Boolean(track.bpm)} />
          <CheckState label="Key" ok={Boolean(track.musicalKey)} />
          <IconButton title="수정" onClick={onEdit} disabled={isBusy}>
            <Pencil size={14} />
          </IconButton>
          <IconButton title="삭제" onClick={onDelete} disabled={isBusy} danger>
            {isBusy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Trash2 size={14} />
            )}
          </IconButton>
        </div>
      </div>
    </div>
  );
}

function EditTrackForm({
  draft,
  isBusy,
  customTagInput,
  genreInput,
  onCustomTagInput,
  onGenreInput,
  onChange,
  onAddGenreNames,
  onRemoveGenre,
  onToggleTag,
  onAddCustomTags,
  onRemoveCustomTag,
  onSave,
  onCancel,
}: {
  draft: TrackDraft;
  isBusy: boolean;
  customTagInput: string;
  genreInput: string;
  onCustomTagInput: (value: string) => void;
  onGenreInput: (value: string) => void;
  onChange: <K extends keyof TrackDraft>(key: K, value: TrackDraft[K]) => void;
  onAddGenreNames: () => void;
  onRemoveGenre: (genre: string) => void;
  onToggleTag: (key: "moodTags" | "momentTags", tag: string) => void;
  onAddCustomTags: () => void;
  onRemoveCustomTag: (tag: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-[auto_1fr]">
        <TrackCover url={draft.coverArtUrl} size={72} />
        <div className="grid gap-3">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Title *" className="md:col-span-2">
              <input
                value={draft.title}
                onChange={(event) => onChange("title", event.target.value)}
                className="input"
              />
            </Field>
            <Field label="Artist">
              <input
                value={draft.artistName}
                onChange={(event) => onChange("artistName", event.target.value)}
                className="input"
              />
            </Field>
            <Field label="Label / Album">
              <input
                value={draft.labelName}
                onChange={(event) => onChange("labelName", event.target.value)}
                className="input"
              />
            </Field>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <Field label="BPM">
              <input
                value={draft.bpm}
                onChange={(event) => onChange("bpm", event.target.value)}
                inputMode="decimal"
                className="input"
              />
            </Field>
            <Field label="Key">
              <input
                value={draft.musicalKey}
                onChange={(event) => onChange("musicalKey", event.target.value)}
                className="input"
              />
            </Field>
            <Field label="Energy">
              <input
                value={draft.energy}
                onChange={(event) => onChange("energy", event.target.value)}
                inputMode="numeric"
                min={1}
                max={10}
                className="input"
              />
            </Field>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Why saved">
          <textarea
            value={draft.reasonSaved}
            onChange={(event) => onChange("reasonSaved", event.target.value)}
            className="input min-h-20 resize-none"
          />
        </Field>
        <Field label="Emotion">
          <textarea
            value={draft.feeling}
            onChange={(event) => onChange("feeling", event.target.value)}
            className="input min-h-20 resize-none"
          />
        </Field>
        <Field label="Where / Moment">
          <textarea
            value={draft.imageMoment}
            onChange={(event) => onChange("imageMoment", event.target.value)}
            className="input min-h-20 resize-none"
          />
        </Field>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Cover art URL">
          <input
            value={draft.coverArtUrl}
            onChange={(event) => onChange("coverArtUrl", event.target.value)}
            className="input"
          />
        </Field>
        <Field label="Source URL">
          <input
            value={draft.sourceUrl}
            onChange={(event) => onChange("sourceUrl", event.target.value)}
            className="input"
          />
        </Field>
      </div>

      <div className="grid gap-4 border-t border-border pt-4">
        <GenreEditor
          selected={draft.genreNames}
          inputValue={genreInput}
          onInputChange={onGenreInput}
          onAdd={onAddGenreNames}
          onRemove={onRemoveGenre}
        />
        <TagPicker
          label="Mood"
          options={MOOD_TAGS}
          selected={draft.moodTags}
          onToggle={(tag) => onToggleTag("moodTags", tag)}
        />
        <TagPicker
          label="Moment"
          options={MOMENT_TAGS}
          selected={draft.momentTags}
          onToggle={(tag) => onToggleTag("momentTags", tag)}
        />
        <CustomTagEditor
          selected={draft.customTags}
          inputValue={customTagInput}
          onInputChange={onCustomTagInput}
          onAdd={onAddCustomTags}
          onRemove={onRemoveCustomTag}
        />
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isBusy}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted transition hover:bg-surface-2 hover:text-foreground disabled:opacity-40"
        >
          <X size={15} />
          취소
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={isBusy || !draft.title.trim()}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-accent-fg transition hover:opacity-90 disabled:opacity-40"
        >
          {isBusy ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Save size={15} />
          )}
          저장
        </button>
      </div>
    </div>
  );
}

function TrackCover({ url, size }: { url: string; size: 56 | 72 }) {
  const sizeClass = size === 72 ? "h-[72px] w-[72px]" : "h-14 w-14";

  return (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-lg bg-background`}
    >
      {url ? (
        <Image
          src={url}
          alt=""
          width={size}
          height={size}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        <Music2 size={size === 72 ? 22 : 18} className="text-muted" />
      )}
    </div>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`grid gap-1.5 ${className}`}>
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

function TagPicker({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (tag: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted">
        {label}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((tag) => {
          const active = selected.includes(tag);

          return (
            <button
              key={tag}
              type="button"
              onClick={() => onToggle(tag)}
              className={`rounded-full border px-3 py-1.5 text-xs transition ${
                active
                  ? "border-accent/60 bg-accent/15 text-foreground"
                  : "border-border bg-background text-muted hover:bg-surface-2 hover:text-foreground"
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GenreEditor({
  selected,
  inputValue,
  onInputChange,
  onAdd,
  onRemove,
}: {
  selected: string[];
  inputValue: string;
  onInputChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (genre: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted">
        Genre
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={inputValue}
          onChange={(event) => onInputChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onAdd();
            }
          }}
          className="input"
          placeholder="house, uk garage, amapiano"
        />
        <button
          type="button"
          onClick={onAdd}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs font-medium transition hover:bg-border"
        >
          <Plus size={14} />
          추가
        </button>
      </div>
      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {selected.map((genre) => (
            <button
              key={genre}
              type="button"
              onClick={() => onRemove(genre)}
              className="inline-flex items-center gap-1 rounded-full border border-success/35 bg-success/10 px-2.5 py-1 text-xs text-foreground"
              aria-label={`${genre} 장르 제거`}
            >
              {genre}
              <X size={12} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function CustomTagEditor({
  selected,
  inputValue,
  onInputChange,
  onAdd,
  onRemove,
}: {
  selected: string[];
  inputValue: string;
  onInputChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (tag: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted">
        One-word tags
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={inputValue}
          onChange={(event) => onInputChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              onAdd();
            }
          }}
          className="input"
          placeholder="단어를 입력하고 Enter"
        />
        <button
          type="button"
          onClick={onAdd}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs font-medium transition hover:bg-border"
        >
          <Plus size={14} />
          추가
        </button>
      </div>
      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {selected.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onRemove(tag)}
              className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs text-foreground"
              aria-label={`${tag} 태그 제거`}
            >
              #{tag}
              <X size={12} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function TagPills({ track }: { track: DiggingTrack }) {
  const tags = [
    ...track.genreNames.map((tag) => ({ key: `genre-${tag}`, label: tag })),
    ...track.moodTags.map((tag) => ({ key: `mood-${tag}`, label: tag })),
    ...track.momentTags.map((tag) => ({ key: `moment-${tag}`, label: tag })),
    ...track.customTags.map((tag) => ({ key: `custom-${tag}`, label: `#${tag}` })),
  ].slice(0, 8);

  if (tags.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag.key}
          className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted"
        >
          {tag.label}
        </span>
      ))}
    </div>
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

function CheckState({ label, ok }: { label: string; ok: boolean }) {
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[10px] ${
        ok ? "border-success/30 text-success" : "border-border text-muted"
      }`}
    >
      {label} {ok ? "ok" : "check"}
    </span>
  );
}

function IconButton({
  title,
  onClick,
  disabled,
  danger = false,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-7 w-7 items-center justify-center rounded-lg border transition disabled:opacity-40 ${
        danger
          ? "border-danger/30 text-danger hover:bg-danger/10"
          : "border-border text-muted hover:bg-surface-2 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
