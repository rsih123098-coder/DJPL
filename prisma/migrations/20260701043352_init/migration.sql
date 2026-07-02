-- CreateEnum
CREATE TYPE "TrackStatus" AS ENUM ('captured', 'enriched');

-- CreateEnum
CREATE TYPE "ArtistRole" AS ENUM ('main', 'remixer', 'feat');

-- CreateEnum
CREATE TYPE "TagCategory" AS ENUM ('mood', 'moment', 'context', 'custom');

-- CreateEnum
CREATE TYPE "LinkPlatform" AS ENUM ('soundcloud', 'spotify', 'beatport', 'bandcamp', 'apple_music', 'youtube', 'other');

-- CreateEnum
CREATE TYPE "LinkKind" AS ENUM ('stream', 'purchase');

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('voice_memo', 'image', 'video');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('saved', 'played_well', 'played_failed', 'learned', 'rediscovered');

-- CreateEnum
CREATE TYPE "DiscoveryMethod" AS ENUM ('playlist', 'blog', 'friend', 'radio', 'live', 'algorithm', 'store', 'other');

-- CreateEnum
CREATE TYPE "CollectionType" AS ENUM ('manual', 'smart');

-- CreateTable
CREATE TABLE "track" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
    "title" TEXT NOT NULL,
    "label_id" UUID,
    "release_date" DATE,
    "duration_sec" INTEGER,
    "cover_art_url" TEXT,
    "bpm" DECIMAL(5,1),
    "musical_key" TEXT,
    "energy" SMALLINT,
    "danceability" SMALLINT,
    "groove" SMALLINT,
    "personal_rating" SMALLINT,
    "dna_warm_cold" SMALLINT,
    "dna_organic_mechanical" SMALLINT,
    "dna_emotional_technical" SMALLINT,
    "dna_bright_dark" SMALLINT,
    "dna_relaxed_aggressive" SMALLINT,
    "dna_minimal_full" SMALLINT,
    "dna_dreamy_energetic" SMALLINT,
    "reason_saved" TEXT,
    "feeling" TEXT,
    "image_moment" TEXT,
    "private_notes" TEXT,
    "discovery_source_id" UUID,
    "discovery_method" "DiscoveryMethod",
    "discovery_date" DATE,
    "downloaded" BOOLEAN NOT NULL DEFAULT false,
    "purchased" BOOLEAN NOT NULL DEFAULT false,
    "favorite" BOOLEAN NOT NULL DEFAULT false,
    "status" "TrackStatus" NOT NULL DEFAULT 'captured',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "track_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "artist" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
    "name" TEXT NOT NULL,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "notes" TEXT,

    CONSTRAINT "artist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "track_artist" (
    "track_id" UUID NOT NULL,
    "artist_id" UUID NOT NULL,
    "role" "ArtistRole" NOT NULL DEFAULT 'main',

    CONSTRAINT "track_artist_pkey" PRIMARY KEY ("track_id","artist_id","role")
);

-- CreateTable
CREATE TABLE "label" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
    "name" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "label_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "genre" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
    "name" TEXT NOT NULL,
    "parent_id" UUID,

    CONSTRAINT "genre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "track_genre" (
    "track_id" UUID NOT NULL,
    "genre_id" UUID NOT NULL,

    CONSTRAINT "track_genre_pkey" PRIMARY KEY ("track_id","genre_id")
);

-- CreateTable
CREATE TABLE "tag" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
    "name" TEXT NOT NULL,
    "category" "TagCategory" NOT NULL,

    CONSTRAINT "tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "track_tag" (
    "track_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "track_tag_pkey" PRIMARY KEY ("track_id","tag_id")
);

-- CreateTable
CREATE TABLE "track_link" (
    "id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "platform" "LinkPlatform" NOT NULL,
    "url" TEXT NOT NULL,
    "kind" "LinkKind" NOT NULL DEFAULT 'stream',

    CONSTRAINT "track_link_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "track_media" (
    "id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "kind" "MediaKind" NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "track_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "track_event" (
    "id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "type" "EventType" NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,

    CONSTRAINT "track_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_source" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
    "name" TEXT NOT NULL,

    CONSTRAINT "discovery_source_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
    "name" TEXT NOT NULL,
    "icon" TEXT,
    "type" "CollectionType" NOT NULL DEFAULT 'manual',
    "rules" JSONB,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_track" (
    "collection_id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "collection_track_pkey" PRIMARY KEY ("collection_id","track_id")
);

-- CreateTable
CREATE TABLE "track_embedding" (
    "track_id" UUID NOT NULL,
    "embedding" DOUBLE PRECISION[],
    "source_text" TEXT,
    "model" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "track_embedding_pkey" PRIMARY KEY ("track_id")
);

-- CreateTable
CREATE TABLE "taste_report" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "content" JSONB NOT NULL,
    "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "taste_report_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "track_user_id_idx" ON "track"("user_id");

-- CreateIndex
CREATE INDEX "track_status_idx" ON "track"("status");

-- CreateIndex
CREATE INDEX "track_favorite_idx" ON "track"("favorite");

-- CreateIndex
CREATE INDEX "track_bpm_idx" ON "track"("bpm");

-- CreateIndex
CREATE INDEX "track_energy_idx" ON "track"("energy");

-- CreateIndex
CREATE UNIQUE INDEX "artist_user_id_name_key" ON "artist"("user_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "label_user_id_name_key" ON "label"("user_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "genre_user_id_name_key" ON "genre"("user_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "tag_user_id_category_name_key" ON "tag"("user_id", "category", "name");

-- CreateIndex
CREATE INDEX "track_link_track_id_idx" ON "track_link"("track_id");

-- CreateIndex
CREATE INDEX "track_media_track_id_idx" ON "track_media"("track_id");

-- CreateIndex
CREATE INDEX "track_event_track_id_idx" ON "track_event"("track_id");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_source_user_id_name_key" ON "discovery_source"("user_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "collection_user_id_name_key" ON "collection"("user_id", "name");

-- CreateIndex
CREATE INDEX "taste_report_user_id_idx" ON "taste_report"("user_id");

-- AddForeignKey
ALTER TABLE "track" ADD CONSTRAINT "track_label_id_fkey" FOREIGN KEY ("label_id") REFERENCES "label"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track" ADD CONSTRAINT "track_discovery_source_id_fkey" FOREIGN KEY ("discovery_source_id") REFERENCES "discovery_source"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_artist" ADD CONSTRAINT "track_artist_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_artist" ADD CONSTRAINT "track_artist_artist_id_fkey" FOREIGN KEY ("artist_id") REFERENCES "artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "genre" ADD CONSTRAINT "genre_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "genre"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_genre" ADD CONSTRAINT "track_genre_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_genre" ADD CONSTRAINT "track_genre_genre_id_fkey" FOREIGN KEY ("genre_id") REFERENCES "genre"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_tag" ADD CONSTRAINT "track_tag_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_tag" ADD CONSTRAINT "track_tag_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_link" ADD CONSTRAINT "track_link_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_media" ADD CONSTRAINT "track_media_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_event" ADD CONSTRAINT "track_event_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_track" ADD CONSTRAINT "collection_track_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_track" ADD CONSTRAINT "collection_track_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_embedding" ADD CONSTRAINT "track_embedding_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "track"("id") ON DELETE CASCADE ON UPDATE CASCADE;
