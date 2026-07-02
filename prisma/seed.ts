import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const USER_ID =
  process.env.APP_USER_ID ?? "00000000-0000-0000-0000-000000000001";

// 감정/순간 태그 (설계: Emotional Metadata)
const MOMENT_TAGS = [
  "Driving", "Sunset", "Rain", "Night", "Peak", "Warm-up", "Afterhours",
  "Closing", "Festival", "Club", "Beach", "Coffee", "Walking", "Meditation",
  "Gym", "Late Night", "Dream",
];
const MOOD_TAGS = [
  "Melancholy", "Hope", "Dark", "Happy", "Warm", "Cold",
];

// 스마트 폴더 프리셋 (설계: Collection). rules 있으면 smart, 없으면 manual.
type Preset = {
  name: string;
  icon: string;
  rules?: unknown;
};
const COLLECTIONS: Preset[] = [
  { name: "Favorites", icon: "⭐", rules: { all: [{ field: "favorite", op: "eq", value: true }] } },
  { name: "Peak", icon: "🔥", rules: { all: [{ field: "tag", op: "has", value: "Peak" }] } },
  { name: "Warm-up", icon: "🌤️", rules: { all: [{ field: "tag", op: "has", value: "Warm-up" }] } },
  { name: "Closing", icon: "🌙", rules: { all: [{ field: "tag", op: "has", value: "Closing" }] } },
  { name: "Rain", icon: "🌧️", rules: { all: [{ field: "tag", op: "has", value: "Rain" }] } },
  { name: "Sunrise", icon: "🌅", rules: { all: [{ field: "tag", op: "has", value: "Sunset" }] } },
  { name: "Night Drive", icon: "🚗", rules: { all: [{ field: "tag", op: "has", value: "Driving" }] } },
  { name: "Cafe", icon: "☕", rules: { all: [{ field: "tag", op: "has", value: "Coffee" }] } },
  { name: "Deep Focus", icon: "🎧", rules: { all: [{ field: "tag", op: "has", value: "Meditation" }] } },
  // 수동 폴더 (직접 담는 용도)
  { name: "Opening", icon: "🚪" },
  { name: "Underground", icon: "🕳️" },
  { name: "Hidden Gems", icon: "💎" },
  { name: "Unreleased", icon: "🔒" },
  { name: "DJ Edits", icon: "✂️" },
  { name: "Mashups", icon: "🎚️" },
  { name: "Acapellas", icon: "🎤" },
  { name: "Instrumentals", icon: "🎹" },
  { name: "Bootlegs", icon: "🥾" },
  { name: "Personal Productions", icon: "🎛️" },
];

async function main() {
  console.log("Seeding tags…");
  for (const name of MOMENT_TAGS) {
    await prisma.tag.upsert({
      where: { userId_category_name: { userId: USER_ID, category: "moment", name } },
      update: {},
      create: { userId: USER_ID, category: "moment", name },
    });
  }
  for (const name of MOOD_TAGS) {
    await prisma.tag.upsert({
      where: { userId_category_name: { userId: USER_ID, category: "mood", name } },
      update: {},
      create: { userId: USER_ID, category: "mood", name },
    });
  }

  console.log("Seeding collections…");
  let order = 0;
  for (const c of COLLECTIONS) {
    await prisma.collection.upsert({
      where: { userId_name: { userId: USER_ID, name: c.name } },
      update: { icon: c.icon, sortOrder: order },
      create: {
        userId: USER_ID,
        name: c.name,
        icon: c.icon,
        type: c.rules ? "smart" : "manual",
        rules: c.rules === undefined ? undefined : (c.rules as object),
        sortOrder: order,
      },
    });
    order++;
  }

  console.log("✅ Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
