import OpenAI from "openai";
import { DNA_AXES, EMBEDDING_MODEL, EMBEDDING_DIM } from "./constants";

let client: OpenAI | null = null;
function openai() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }
  client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}

export type EmbeddableTrack = {
  title: string;
  reasonSaved?: string | null;
  feeling?: string | null;
  imageMoment?: string | null;
  moodTags?: string[];
  momentTags?: string[];
  dna?: Partial<Record<(typeof DNA_AXES)[number]["key"], number | null>>;
};

// DNA 슬라이더(-100~100) → 자연어 단어. 임베딩이 감성 축을 이해하도록.
function dnaToWords(dna?: EmbeddableTrack["dna"]): string[] {
  if (!dna) return [];
  const words: string[] = [];
  for (const axis of DNA_AXES) {
    const v = dna[axis.key];
    if (v == null) continue;
    if (v <= -34) words.push(axis.left.toLowerCase());
    else if (v >= 34) words.push(axis.right.toLowerCase());
  }
  return words;
}

// 리플렉션 + 태그 + DNA를 하나의 임베딩 소스 텍스트로 조립 (설계 §4.1)
export function buildSourceText(t: EmbeddableTrack): string {
  const parts: string[] = [t.title];
  if (t.reasonSaved) parts.push(`Why saved: ${t.reasonSaved}`);
  if (t.feeling) parts.push(`Feeling: ${t.feeling}`);
  if (t.imageMoment) parts.push(`Image/moment: ${t.imageMoment}`);
  const tags = [...(t.moodTags ?? []), ...(t.momentTags ?? [])];
  if (tags.length) parts.push(`Tags: ${tags.join(", ")}`);
  const dna = dnaToWords(t.dna);
  if (dna.length) parts.push(`Character: ${dna.join(", ")}`);
  return parts.join("\n");
}

export async function embed(text: string): Promise<number[]> {
  const res = await openai().embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
    dimensions: EMBEDDING_DIM,
  });
  return res.data[0].embedding;
}

// 코사인 유사도 (pgvector 없이 브루트포스). 개인 규모(수천 곡)에 충분히 빠름.
// text-embedding-3는 정규화되어 있어 내적만으로도 사실상 동일하지만 안전하게 정규화.
export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
