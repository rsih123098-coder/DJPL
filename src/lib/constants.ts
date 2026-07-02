// 개인용(1인) 고정 사용자 ID. 멀티유저 확장 시 이 값을 실제 세션 사용자로 교체.
export const APP_USER_ID =
  process.env.APP_USER_ID ?? "00000000-0000-0000-0000-000000000001";

// Music DNA 7축 정의 (UI 슬라이더 & 임베딩 텍스트화에 사용)
export const DNA_AXES = [
  { key: "dnaWarmCold", left: "Warm", right: "Cold" },
  { key: "dnaOrganicMechanical", left: "Organic", right: "Mechanical" },
  { key: "dnaEmotionalTechnical", left: "Emotional", right: "Technical" },
  { key: "dnaBrightDark", left: "Bright", right: "Dark" },
  { key: "dnaRelaxedAggressive", left: "Relaxed", right: "Aggressive" },
  { key: "dnaMinimalFull", left: "Minimal", right: "Full" },
  { key: "dnaDreamyEnergetic", left: "Dreamy", right: "Energetic" },
] as const;

export const EMBEDDING_MODEL = "text-embedding-3-small";
export const EMBEDDING_DIM = 1536;
