"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Heart,
  Link2,
  Loader2,
  MapPin,
  Music2,
  Plus,
  Save,
  Sparkle,
  X,
  Zap,
} from "lucide-react";
import {
  createTrackAction,
  resolveMetadataAction,
  type CaptureInput,
} from "./actions";
import { MOMENT_TAGS, MOOD_TAGS } from "./tagOptions";

const EMPTY = {
  title: "",
  artistName: "",
  labelName: "",
  bpm: "",
  musicalKey: "",
  energy: "",
  reasonSaved: "",
  feeling: "",
  imageMoment: "",
  coverArtUrl: "",
  sourceUrl: "",
  platform: "",
  durationSec: "",
};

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

export function DiggingClient() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [form, setForm] = useState({ ...EMPTY });
  const [genreNames, setGenreNames] = useState<string[]>([]);
  const [genreInput, setGenreInput] = useState("");
  const [moodTags, setMoodTags] = useState<string[]>([]);
  const [momentTags, setMomentTags] = useState<string[]>([]);
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [autoFilled, setAutoFilled] = useState({ bpm: false, key: false });
  const [resolving, startResolve] = useTransition();
  const [saving, startSave] = useTransition();
  const [flash, setFlash] = useState<string | null>(null);

  const chordifyHref = useMemo(() => {
    const query =
      [form.artistName, form.title].filter(Boolean).join(" ") ||
      form.sourceUrl ||
      url;

    if (!query.trim()) return "";

    return `https://chordify.net/search/${encodeURIComponent(query.trim())}`;
  }, [form.artistName, form.sourceUrl, form.title, url]);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));

    if (key === "bpm") setAutoFilled((state) => ({ ...state, bpm: false }));
    if (key === "musicalKey") {
      setAutoFilled((state) => ({ ...state, key: false }));
    }
  }

  function toggleTag(
    tag: string,
    selected: string[],
    setter: (next: string[]) => void,
  ) {
    setter(
      selected.includes(tag)
        ? selected.filter((item) => item !== tag)
        : [...selected, tag],
    );
  }

  function addCustomTags() {
    const next = splitCustomTags(customTagInput);
    if (next.length === 0) return;

    setCustomTags((current) => mergeTags(current, next));
    setCustomTagInput("");
  }

  function addGenreNames() {
    const next = splitGenreNames(genreInput);
    if (next.length === 0) return;

    setGenreNames((current) => mergeGenres(current, next));
    setGenreInput("");
  }

  function resetForm() {
    setUrl("");
    setForm({ ...EMPTY });
    setGenreNames([]);
    setGenreInput("");
    setMoodTags([]);
    setMomentTags([]);
    setCustomTags([]);
    setCustomTagInput("");
    setAutoFilled({ bpm: false, key: false });
    setExpanded(false);
  }

  function handleResolve() {
    if (!url.trim()) return;

    startResolve(async () => {
      const meta = await resolveMetadataAction(url.trim());

      setForm((current) => ({
        ...current,
        title: meta.title ?? current.title,
        artistName: meta.artist ?? current.artistName,
        labelName: meta.label ?? current.labelName,
        bpm: meta.bpm != null ? String(meta.bpm) : current.bpm,
        musicalKey: meta.musicalKey ?? current.musicalKey,
        coverArtUrl: meta.artworkUrl ?? current.coverArtUrl,
        sourceUrl: meta.sourceUrl ?? url.trim(),
        platform: meta.platform ?? current.platform,
        durationSec:
          meta.durationSec != null
            ? String(meta.durationSec)
            : current.durationSec,
      }));

      setAutoFilled({
        bpm: meta.bpm != null,
        key: meta.musicalKey != null,
      });
      if (meta.genreNames?.length) {
        setGenreNames((current) => mergeGenres(current, meta.genreNames ?? []));
      }
      setExpanded(true);
    });
  }

  function buildInput(): CaptureInput {
    return {
      title: form.title.trim(),
      artistName: form.artistName.trim() || undefined,
      labelName: form.labelName.trim() || undefined,
      bpm: form.bpm ? Number(form.bpm) : undefined,
      musicalKey: form.musicalKey.trim() || undefined,
      energy: form.energy ? Number(form.energy) : undefined,
      reasonSaved: form.reasonSaved.trim() || undefined,
      feeling: form.feeling.trim() || undefined,
      imageMoment: form.imageMoment.trim() || undefined,
      genreNames,
      moodTags,
      momentTags,
      customTags,
      durationSec: form.durationSec ? Number(form.durationSec) : undefined,
      coverArtUrl: form.coverArtUrl.trim() || undefined,
      sourceUrl: form.sourceUrl.trim() || undefined,
      platform: form.platform.trim() || undefined,
    };
  }

  function handleSave() {
    if (!form.title.trim() || saving) return;

    startSave(async () => {
      const res = await createTrackAction(buildInput());

      if (res.ok) {
        resetForm();
        setFlash("저장했어요. 나중에 Library와 Set Builder에서 다시 꺼낼 수 있어요.");
        setTimeout(() => setFlash(null), 3200);
        router.refresh();
      } else {
        setFlash(res.error);
        setTimeout(() => setFlash(null), 3200);
      }
    });
  }

  return (
    <div className="rounded-lg border border-border bg-surface/50 p-5">
      <div className="flex flex-col gap-2 md:flex-row">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5">
          <Link2 size={16} className="shrink-0 text-muted" />
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleResolve();
              }
            }}
            placeholder="Spotify 또는 YouTube 링크"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
          />
        </div>
        <button
          onClick={handleResolve}
          disabled={resolving || !url.trim()}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-fg transition hover:opacity-90 disabled:opacity-40"
        >
          {resolving ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Sparkle size={15} />
          )}
          가져오기
        </button>
      </div>

      <button
        onClick={() => setExpanded((value) => !value)}
        className="mt-3 text-xs text-muted transition hover:text-foreground"
      >
        {expanded ? "입력 접기" : "링크 없이 직접 입력"}
      </button>

      {expanded && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[144px_1fr]">
          <div>
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-border bg-background">
              {form.coverArtUrl ? (
                <Image
                  src={form.coverArtUrl}
                  alt=""
                  width={144}
                  height={144}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              ) : (
                <Music2 size={30} className="text-muted" />
              )}
            </div>
            <div className="mt-3 grid gap-2 text-xs">
              <ConfidenceBadge
                label="BPM"
                value={form.bpm}
                autoFilled={autoFilled.bpm}
              />
              <ConfidenceBadge
                label="Key"
                value={form.musicalKey}
                autoFilled={autoFilled.key}
              />
              {chordifyHref ? (
                <a
                  href={chordifyHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-2.5 py-2 text-muted transition hover:bg-surface-2 hover:text-foreground"
                >
                  <ExternalLink size={13} />
                  Chordify
                </a>
              ) : null}
            </div>
          </div>

          <div className="grid gap-5">
            <section className="grid grid-cols-2 gap-3">
              <Field label="Title *" className="col-span-2">
                <input
                  value={form.title}
                  onChange={(event) => set("title", event.target.value)}
                  onKeyDown={(event) => {
                    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                      handleSave();
                    }
                  }}
                  className="input"
                  placeholder="Track title"
                />
              </Field>
              <Field label="Artist">
                <input
                  value={form.artistName}
                  onChange={(event) => set("artistName", event.target.value)}
                  className="input"
                  placeholder="Artist"
                />
              </Field>
              <Field label="Label / Album">
                <input
                  value={form.labelName}
                  onChange={(event) => set("labelName", event.target.value)}
                  className="input"
                  placeholder="Label or album"
                />
              </Field>
            </section>

            <section className="grid gap-3 rounded-lg border border-border bg-background/60 p-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Zap size={15} className="text-accent" />
                DJ Essentials
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <Field label="BPM">
                  <input
                    value={form.bpm}
                    onChange={(event) => set("bpm", event.target.value)}
                    inputMode="decimal"
                    className="input"
                    placeholder="122"
                  />
                </Field>
                <Field label="Key">
                  <input
                    value={form.musicalKey}
                    onChange={(event) => set("musicalKey", event.target.value)}
                    className="input"
                    placeholder="8A or A minor"
                  />
                </Field>
                <Field label="Energy">
                  <input
                    value={form.energy}
                    onChange={(event) => set("energy", event.target.value)}
                    inputMode="numeric"
                    min={1}
                    max={10}
                    className="input"
                    placeholder="1-10"
                  />
                </Field>
              </div>
              <EnergyGuide />
            </section>

            <section className="grid gap-3 rounded-lg border border-border bg-background/60 p-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Heart size={15} className="text-accent" />
                Reflection
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Why saved">
                  <textarea
                    value={form.reasonSaved}
                    onChange={(event) => set("reasonSaved", event.target.value)}
                    className="input min-h-24 resize-none"
                    placeholder="왜 이 곡이 걸렸어?"
                  />
                </Field>
                <Field label="Emotion">
                  <textarea
                    value={form.feeling}
                    onChange={(event) => set("feeling", event.target.value)}
                    className="input min-h-24 resize-none"
                    placeholder="어떤 감정이야?"
                  />
                </Field>
                <Field label="Where / Moment">
                  <textarea
                    value={form.imageMoment}
                    onChange={(event) => set("imageMoment", event.target.value)}
                    className="input min-h-24 resize-none"
                    placeholder="언제 틀고 싶어?"
                  />
                </Field>
              </div>
            </section>

            <section className="grid gap-4">
              <GenreGroup
                selected={genreNames}
                inputValue={genreInput}
                onInputChange={setGenreInput}
                onAdd={addGenreNames}
                onRemove={(genre) =>
                  setGenreNames((current) =>
                    current.filter((item) => item !== genre),
                  )
                }
              />
              <TagGroup
                label="Mood"
                options={MOOD_TAGS}
                selected={moodTags}
                onToggle={(tag) => toggleTag(tag, moodTags, setMoodTags)}
              />
              <TagGroup
                label="Moment"
                options={MOMENT_TAGS}
                selected={momentTags}
                onToggle={(tag) => toggleTag(tag, momentTags, setMomentTags)}
              />
              <CustomTagGroup
                selected={customTags}
                inputValue={customTagInput}
                onInputChange={setCustomTagInput}
                onAdd={addCustomTags}
                onRemove={(tag) =>
                  setCustomTags((current) =>
                    current.filter((item) => item !== tag),
                  )
                }
              />
            </section>

            <MentorNote
              bpm={form.bpm}
              energy={form.energy}
              musicalKey={form.musicalKey}
              momentTags={momentTags}
            />
          </div>
        </div>
      )}

      {(expanded || form.title) && (
        <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 md:flex-row md:items-center md:justify-between">
          <span className="text-xs text-muted">
            {flash ?? "빠르게 저장해도 좋아요. 판단 단서는 나중에 수정할 수 있어요."}
          </span>
          <button
            onClick={handleSave}
            disabled={saving || !form.title.trim()}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-2 px-4 py-2 text-sm font-medium transition hover:bg-border disabled:opacity-40"
          >
            {saving ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Save size={15} />
            )}
            저장
          </button>
        </div>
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
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

function ConfidenceBadge({
  label,
  value,
  autoFilled,
}: {
  label: string;
  value: string;
  autoFilled: boolean;
}) {
  if (!value) {
    return (
      <span className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-2 text-muted">
        <AlertTriangle size={13} />
        {label} 확인 필요
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1.5 rounded-lg border border-success/30 bg-success/5 px-2.5 py-2 text-success">
      <CheckCircle2 size={13} />
      {autoFilled ? `${label} 자동 제안` : `${label} 수동 입력`}
    </span>
  );
}

function TagGroup({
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

function GenreGroup({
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
      <p className="text-xs text-muted">
        Spotify 장르는 아티스트 기준 제안이라, 직접 고쳐 적어도 좋아요.
      </p>
    </div>
  );
}

function CustomTagGroup({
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
          placeholder="texture, bassline, vocal 같은 단어"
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

function EnergyGuide() {
  return (
    <div className="grid gap-2 rounded-lg border border-border bg-surface/30 p-3 text-xs text-muted md:grid-cols-3">
      <div>
        <span className="font-medium text-foreground">1-4</span>
        <p className="mt-1 leading-relaxed">차분한 오프닝, 카페, 새벽, 워밍업</p>
      </div>
      <div>
        <span className="font-medium text-foreground">5-6</span>
        <p className="mt-1 leading-relaxed">몸이 움직이기 시작하는 연결부</p>
      </div>
      <div>
        <span className="font-medium text-foreground">7-10</span>
        <p className="mt-1 leading-relaxed">피크타임, 강한 드롭, 밀도 높은 곡</p>
      </div>
      <p className="md:col-span-3">
        BPM이 빠르다고 항상 에너지가 높은 건 아니에요. 베이스, 드롭, 보컬,
        긴장감까지 같이 보고 적으면 좋아요.
      </p>
    </div>
  );
}

function MentorNote({
  bpm,
  energy,
  musicalKey,
  momentTags,
}: {
  bpm: string;
  energy: string;
  musicalKey: string;
  momentTags: string[];
}) {
  const energyValue = Number(energy);
  let note =
    "BPM, Key, Energy를 채우면 다음 곡 후보를 더 정확하게 고를 수 있어요.";

  if (energyValue > 0 && energyValue <= 3) {
    note = "낮은 에너지 곡은 opening, warm-up, afterhours 후보로 먼저 들어보면 좋아요.";
  } else if (energyValue >= 7) {
    note =
      "높은 에너지 곡은 peak 후보로 저장하고, 앞뒤 곡의 에너지 점프를 나중에 확인해보세요.";
  } else if (energyValue > 3) {
    note =
      "중간 에너지 곡은 셋의 연결부에서 빛날 수 있어요. 비슷한 BPM 곡과 함께 묶어보세요.";
  }

  if (bpm && musicalKey && momentTags.length) {
    note = `${bpm} BPM / ${musicalKey} / ${momentTags[0]} 기준으로 나중에 Set Builder에서 후보로 꺼내기 좋아요.`;
  }

  return (
    <div className="flex gap-3 rounded-lg border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
      <MapPin size={16} className="mt-0.5 shrink-0 text-accent" />
      <p className="text-muted">{note}</p>
    </div>
  );
}
