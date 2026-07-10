"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { APP_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

const idSchema = z.string().uuid();
const folderNameSchema = z.string().trim().min(1).max(64);
const folderIconSchema = z.string().trim().max(8).optional();

function refreshCollectionViews() {
  revalidatePath("/collection");
  revalidatePath("/dashboard");
  refresh();
}

export async function createFolderAction(
  formData: FormData,
) {
  const parsed = z
    .object({
      name: folderNameSchema,
      icon: folderIconSchema,
    })
    .safeParse({
      name: formData.get("name"),
      icon: formData.get("icon"),
    });

  if (!parsed.success) {
    return;
  }

  try {
    const lastFolder = await prisma.collection.findFirst({
      where: { userId: APP_USER_ID },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });

    await prisma.collection.create({
      data: {
        userId: APP_USER_ID,
        name: parsed.data.name,
        icon: parsed.data.icon || null,
        type: "manual",
        sortOrder: (lastFolder?.sortOrder ?? 0) + 1,
      },
    });

    refreshCollectionViews();
  } catch (error) {
    console.error("createFolderAction failed", error);
  }
}

export async function addTrackToFolderAction(
  formData: FormData,
) {
  const parsed = z
    .object({
      collectionId: idSchema,
      trackId: idSchema,
    })
    .safeParse({
      collectionId: formData.get("collectionId"),
      trackId: formData.get("trackId"),
    });

  if (!parsed.success) {
    return;
  }

  try {
    const [collection, track, lastTrack] = await Promise.all([
      prisma.collection.findFirst({
        where: {
          id: parsed.data.collectionId,
          userId: APP_USER_ID,
          type: "manual",
        },
        select: { id: true },
      }),
      prisma.track.findFirst({
        where: { id: parsed.data.trackId, userId: APP_USER_ID },
        select: { id: true },
      }),
      prisma.collectionTrack.findFirst({
        where: { collectionId: parsed.data.collectionId },
        orderBy: { position: "desc" },
        select: { position: true },
      }),
    ]);

    if (!collection || !track) {
      return;
    }

    await prisma.collectionTrack.upsert({
      where: {
        collectionId_trackId: {
          collectionId: collection.id,
          trackId: track.id,
        },
      },
      update: {},
      create: {
        collectionId: collection.id,
        trackId: track.id,
        position: (lastTrack?.position ?? 0) + 1,
      },
    });

    refreshCollectionViews();
  } catch (error) {
    console.error("addTrackToFolderAction failed", error);
  }
}

export async function removeTrackFromFolderAction(
  formData: FormData,
) {
  const parsed = z
    .object({
      collectionId: idSchema,
      trackId: idSchema,
    })
    .safeParse({
      collectionId: formData.get("collectionId"),
      trackId: formData.get("trackId"),
    });

  if (!parsed.success) {
    return;
  }

  try {
    const collection = await prisma.collection.findFirst({
      where: {
        id: parsed.data.collectionId,
        userId: APP_USER_ID,
        type: "manual",
      },
      select: { id: true },
    });

    if (!collection) {
      return;
    }

    await prisma.collectionTrack.deleteMany({
      where: {
        collectionId: collection.id,
        trackId: parsed.data.trackId,
      },
    });

    refreshCollectionViews();
  } catch (error) {
    console.error("removeTrackFromFolderAction failed", error);
  }
}

export async function deleteFolderAction(
  formData: FormData,
) {
  const parsed = idSchema.safeParse(formData.get("collectionId"));

  if (!parsed.success) {
    return;
  }

  try {
    const collection = await prisma.collection.findFirst({
      where: {
        id: parsed.data,
        userId: APP_USER_ID,
        type: "manual",
      },
      select: { id: true },
    });

    if (!collection) {
      return;
    }

    await prisma.$transaction([
      prisma.collectionTrack.deleteMany({
        where: { collectionId: collection.id },
      }),
      prisma.collection.deleteMany({
        where: {
          id: collection.id,
          userId: APP_USER_ID,
          type: "manual",
        },
      }),
    ]);

    refreshCollectionViews();
  } catch (error) {
    console.error("deleteFolderAction failed", error);
  }
}
