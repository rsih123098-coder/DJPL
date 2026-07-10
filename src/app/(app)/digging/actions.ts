"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { APP_USER_ID } from "@/lib/constants";
import { resolveMetadata, type TrackMeta } from "@/lib/metadata";
import { prisma } from "@/lib/prisma";

export async function resolveMetadataAction(url: string): Promise<TrackMeta> {
  if (!url || !/^https?:\/\//i.test(url.trim())) {
    return { sourceUrl: url };
  }

  return resolveMetadata(url);
}

const tagSchema = z.string().trim().min(1).max(32);
const genreSchema = z.string().trim().min(1).max(64);

const captureSchema = z.object({
  title: z.string().trim().min(1, "제목은 필수예요"),
  artistName: z.string().trim().optional(),
  labelName: z.string().trim().optional(),
  bpm: z.number().positive().max(300).optional(),
  musicalKey: z.string().trim().optional(),
  energy: z.number().int().min(1).max(10).optional(),
  reasonSaved: z.string().trim().optional(),
  feeling: z.string().trim().optional(),
  imageMoment: z.string().trim().optional(),
  genreNames: z.array(genreSchema).max(12).optional(),
  moodTags: z.array(tagSchema).max(12).optional(),
  momentTags: z.array(tagSchema).max(12).optional(),
  customTags: z.array(tagSchema).max(24).optional(),
  durationSec: z.number().int().positive().optional(),
  coverArtUrl: z.string().url().optional(),
  sourceUrl: z.string().url().optional(),
  platform: z.string().trim().optional(),
});

const trackIdSchema = z.string().uuid("잘못된 곡 ID예요");

export type CaptureInput = z.input<typeof captureSchema>;

export type CaptureResult =
  | { ok: true; trackId: string }
  | { ok: false; error: string };

export type TrackMutationResult = { ok: true } | { ok: false; error: string };

const PLATFORMS = [
  "soundcloud",
  "spotify",
  "beatport",
  "bandcamp",
  "apple_music",
  "youtube",
] as const;

const TRANSACTION_OPTIONS = {
  maxWait: 10_000,
  timeout: 20_000,
} as const;

type TagCategoryName = "mood" | "moment" | "custom";

type TagBucket = {
  category: TagCategoryName;
  names: string[];
};

function isEditableTagCategory(category: string): category is TagCategoryName {
  return category === "mood" || category === "moment" || category === "custom";
}

function compactUnique(values: string[] | undefined, limit = 24) {
  const normalized = (values ?? [])
    .flatMap((value) => value.split(/[,\s]+/))
    .map((value) => value.trim().replace(/^#+/, ""))
    .filter(Boolean)
    .map((value) => value.slice(0, 32));

  return [...new Set(normalized)].slice(0, limit);
}

function compactGenreNames(values: string[] | undefined, limit = 12) {
  const normalized = (values ?? [])
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => value.slice(0, 64));

  return [...new Set(normalized)].slice(0, limit);
}

function sourceName(platform: string | undefined) {
  if (!platform) return undefined;

  const names: Record<string, string> = {
    spotify: "Spotify",
    youtube: "YouTube",
    soundcloud: "SoundCloud",
    beatport: "Beatport",
    bandcamp: "Bandcamp",
    apple_music: "Apple Music",
  };

  return names[platform] ?? "Other";
}

function linkPlatform(platform: string | undefined) {
  const normalized = (platform ?? "").trim().toLowerCase();

  return (PLATFORMS as readonly string[]).includes(normalized)
    ? (normalized as (typeof PLATFORMS)[number])
    : "other";
}

function getTagBuckets(data: z.infer<typeof captureSchema>): TagBucket[] {
  return [
    { category: "mood", names: compactUnique(data.moodTags, 12) },
    { category: "moment", names: compactUnique(data.momentTags, 12) },
    { category: "custom", names: compactUnique(data.customTags, 24) },
  ];
}

function hasDecisionContext(
  data: z.infer<typeof captureSchema>,
  buckets: TagBucket[],
) {
  return Boolean(
    data.reasonSaved ||
      data.feeling ||
      data.imageMoment ||
      data.energy ||
      compactGenreNames(data.genreNames).length > 0 ||
      buckets.some((bucket) => bucket.names.length > 0),
  );
}

async function upsertLabelId(
  tx: Prisma.TransactionClient,
  labelName: string | undefined,
) {
  if (!labelName) return null;

  const label = await tx.label.upsert({
    where: { userId_name: { userId: APP_USER_ID, name: labelName } },
    update: {},
    create: { userId: APP_USER_ID, name: labelName },
  });

  return label.id;
}

async function upsertDiscoverySourceId(
  tx: Prisma.TransactionClient,
  platform: string | undefined,
) {
  const discoverySourceName = sourceName(platform);
  if (!discoverySourceName) return undefined;

  const discoverySource = await tx.discoverySource.upsert({
    where: {
      userId_name: { userId: APP_USER_ID, name: discoverySourceName },
    },
    update: {},
    create: { userId: APP_USER_ID, name: discoverySourceName },
  });

  return discoverySource.id;
}

async function syncMainArtist(
  tx: Prisma.TransactionClient,
  trackId: string,
  artistName: string | undefined,
) {
  await tx.trackArtist.deleteMany({
    where: { trackId, role: "main" },
  });

  if (!artistName) return;

  const artist = await tx.artist.upsert({
    where: {
      userId_name: { userId: APP_USER_ID, name: artistName },
    },
    update: {},
    create: { userId: APP_USER_ID, name: artistName },
  });

  await tx.trackArtist.create({
    data: { trackId, artistId: artist.id, role: "main" },
  });
}

async function attachTags(
  tx: Prisma.TransactionClient,
  trackId: string,
  buckets: TagBucket[],
) {
  for (const bucket of buckets) {
    for (const name of bucket.names) {
      const tag = await tx.tag.upsert({
        where: {
          userId_category_name: {
            userId: APP_USER_ID,
            category: bucket.category,
            name,
          },
        },
        update: {},
        create: {
          userId: APP_USER_ID,
          category: bucket.category,
          name,
        },
      });

      await tx.trackTag.upsert({
        where: { trackId_tagId: { trackId, tagId: tag.id } },
        update: {},
        create: { trackId, tagId: tag.id },
      });
    }
  }
}

async function attachGenres(
  tx: Prisma.TransactionClient,
  trackId: string,
  names: string[],
) {
  for (const name of names) {
    const genre = await tx.genre.upsert({
      where: {
        userId_name: {
          userId: APP_USER_ID,
          name,
        },
      },
      update: {},
      create: { userId: APP_USER_ID, name },
    });

    await tx.trackGenre.upsert({
      where: { trackId_genreId: { trackId, genreId: genre.id } },
      update: {},
      create: { trackId, genreId: genre.id },
    });
  }
}

async function replaceGenres(
  tx: Prisma.TransactionClient,
  trackId: string,
  names: string[],
) {
  await tx.trackGenre.deleteMany({
    where: { trackId },
  });

  await attachGenres(tx, trackId, names);
}

async function replaceTags(
  tx: Prisma.TransactionClient,
  trackId: string,
  buckets: TagBucket[],
) {
  const currentTags = await tx.trackTag.findMany({
    where: { trackId },
    include: { tag: true },
  });
  const tagIdsToRemove = currentTags
    .filter((trackTag) => isEditableTagCategory(trackTag.tag.category))
    .map((trackTag) => trackTag.tagId);

  if (tagIdsToRemove.length > 0) {
    await tx.trackTag.deleteMany({
      where: { trackId, tagId: { in: tagIdsToRemove } },
    });
  }

  await attachTags(tx, trackId, buckets);
}

async function createStreamLink(
  tx: Prisma.TransactionClient,
  trackId: string,
  data: z.infer<typeof captureSchema>,
) {
  if (!data.sourceUrl) return;

  await tx.trackLink.create({
    data: {
      trackId,
      platform: linkPlatform(data.platform),
      url: data.sourceUrl,
      kind: "stream",
    },
  });
}

async function replaceStreamLink(
  tx: Prisma.TransactionClient,
  trackId: string,
  data: z.infer<typeof captureSchema>,
) {
  await tx.trackLink.deleteMany({
    where: { trackId, kind: "stream" },
  });

  await createStreamLink(tx, trackId, data);
}

export async function createTrackAction(
  input: CaptureInput,
): Promise<CaptureResult> {
  const parsed = captureSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "입력 오류가 있어요",
    };
  }

  const data = parsed.data;
  const tagBuckets = getTagBuckets(data);
  const genreNames = compactGenreNames(data.genreNames);
  const status = hasDecisionContext(data, tagBuckets) ? "enriched" : "captured";

  try {
    const track = await prisma.$transaction(async (tx) => {
      const labelId = await upsertLabelId(tx, data.labelName);
      const discoverySourceId = await upsertDiscoverySourceId(
        tx,
        data.platform,
      );

      const created = await tx.track.create({
        data: {
          userId: APP_USER_ID,
          title: data.title,
          labelId,
          bpm: data.bpm,
          musicalKey: data.musicalKey || null,
          energy: data.energy,
          reasonSaved: data.reasonSaved || null,
          feeling: data.feeling || null,
          imageMoment: data.imageMoment || null,
          durationSec: data.durationSec,
          coverArtUrl: data.coverArtUrl || null,
          discoverySourceId,
          discoveryDate: new Date(),
          status,
        },
      });

      await syncMainArtist(tx, created.id, data.artistName);
      await attachGenres(tx, created.id, genreNames);
      await attachTags(tx, created.id, tagBuckets);
      await createStreamLink(tx, created.id, data);

      await tx.trackEvent.create({
        data: {
          trackId: created.id,
          type: "saved",
          note: data.reasonSaved || "Captured from Digging",
        },
      });

      return created;
    }, TRANSACTION_OPTIONS);

    revalidatePath("/digging");
    revalidatePath("/dashboard");
    revalidatePath("/library");

    return { ok: true, trackId: track.id };
  } catch (error) {
    console.error("createTrackAction failed", error);
    return { ok: false, error: "저장 중 오류가 발생했어요" };
  }
}

export async function updateTrackAction(
  trackId: string,
  input: CaptureInput,
): Promise<TrackMutationResult> {
  const parsedId = trackIdSchema.safeParse(trackId);
  if (!parsedId.success) {
    return { ok: false, error: parsedId.error.issues[0]?.message };
  }

  const parsed = captureSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "입력 오류가 있어요",
    };
  }

  const data = parsed.data;
  const tagBuckets = getTagBuckets(data);
  const genreNames = compactGenreNames(data.genreNames);
  const status = hasDecisionContext(data, tagBuckets) ? "enriched" : "captured";

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.track.findFirst({
        where: { id: parsedId.data, userId: APP_USER_ID },
        select: { id: true },
      });

      if (!existing) {
        throw new Error("track_not_found");
      }

      const labelId = await upsertLabelId(tx, data.labelName);

      await tx.track.update({
        where: { id: parsedId.data },
        data: {
          title: data.title,
          labelId,
          bpm: data.bpm ?? null,
          musicalKey: data.musicalKey || null,
          energy: data.energy ?? null,
          reasonSaved: data.reasonSaved || null,
          feeling: data.feeling || null,
          imageMoment: data.imageMoment || null,
          durationSec: data.durationSec ?? null,
          coverArtUrl: data.coverArtUrl || null,
          status,
        },
      });

      await syncMainArtist(tx, parsedId.data, data.artistName);
      await replaceGenres(tx, parsedId.data, genreNames);
      await replaceTags(tx, parsedId.data, tagBuckets);
      await replaceStreamLink(tx, parsedId.data, data);
    }, TRANSACTION_OPTIONS);

    revalidatePath("/digging");
    revalidatePath("/dashboard");
    revalidatePath("/library");

    return { ok: true };
  } catch (error) {
    console.error("updateTrackAction failed", error);

    if (error instanceof Error && error.message === "track_not_found") {
      return { ok: false, error: "수정할 곡을 찾지 못했어요" };
    }

    return { ok: false, error: "수정 중 오류가 발생했어요" };
  }
}

export async function deleteTrackAction(
  trackId: string,
): Promise<TrackMutationResult> {
  const parsedId = trackIdSchema.safeParse(trackId);
  if (!parsedId.success) {
    return { ok: false, error: parsedId.error.issues[0]?.message };
  }

  try {
    const deleted = await prisma.track.deleteMany({
      where: { id: parsedId.data, userId: APP_USER_ID },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "삭제할 곡을 찾지 못했어요" };
    }

    revalidatePath("/digging");
    revalidatePath("/dashboard");
    revalidatePath("/library");

    return { ok: true };
  } catch (error) {
    console.error("deleteTrackAction failed", error);
    return { ok: false, error: "삭제 중 오류가 발생했어요" };
  }
}
