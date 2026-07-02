# AI DJ Second Brain — 설계 문서 (v0.1)

> "우리는 음악을 정리하는 게 아니라, **음악적 결정(musical decisions)** 을 정리한다."

이 문서는 코딩 전 설계 산출물이다. UX 플로우 + DB 스키마 + AI 레이어를 정의한다.

---

## 0. 확정된 방향 (Decisions)

| 항목 | 결정 |
|---|---|
| MVP 중심축 | **Digging → Library → Collection** (수집·기록·정리) |
| 스택 | Next.js(App Router) + TypeScript + Postgres(Prisma) + Tailwind |
| 벡터검색 | **네이티브 Postgres + Float[] 임베딩 + 코사인 브루트포스** (개인 규모에 충분). pgvector는 대규모 시 Phase 2 최적화로 교체 가능 |
| 범위 | 개인용 1인 (인증 생략). 단 확장 대비 `user_id` 컬럼은 남겨둔다 |
| AI | 처음부터 핵심 — 시맨틱 검색 + Taste DNA |

### 설계 관통 원칙
1. **리플렉션이 1급 시민**: "왜 저장했는가 / 어떤 이미지 / 어떤 순간"이 부차 필드가 아니라 핵심 데이터. 이게 곧 임베딩 소스가 된다.
2. **2단계 캡처**: (a) 빠른 수집(링크만) → (b) 나중에 천천히 리플렉션·DNA 채우기. 디깅 흐름을 끊지 않는다.
3. **모든 곡은 결정의 타임라인을 가진다**: 저장/성공/실패/배움 이벤트를 누적 → 5~10년 뒤 "음악적 성장 기록"이 된다.
4. **구조화 + 의미검색 하이브리드**: 필터(BPM/Key/Energy)는 SQL, "감정적 브레이크다운 있는 곡" 같은 건 벡터 검색.

---

## 1. 정보 구조 (Information Architecture)

### MVP 내비게이션 (5+1)
```
Dashboard        오늘의 디깅 요약 / 최근 발견 / AI 제안 / 빠른 검색
Digging          빠른 캡처 + 리플렉션 (핵심 루프)
Library          전체 트랙 브라우즈 + 필터 + 시맨틱 검색
Collection       스마트 폴더(규칙 기반) + 수동 폴더
AI Assistant     자연어 질의 + Taste DNA 리포트
Settings         소스/장르/태그 관리, 임베딩 재생성, API 키
```
> Set Builder / Transition Planner / Performance / Practice / Journal / Knowledge Graph 는 **Phase 2** 로 미룬다. 단, 스키마는 확장 가능하게 설계.

### 3개 모듈의 관계
- **Digging** = 곡을 지식 객체로 만드는 *입력* 경험
- **Library** = 만들어진 지식 객체를 *탐색*하는 경험 (같은 데이터, 다른 뷰)
- **Collection** = 지식 객체를 *의미 단위로 묶는* 경험 (스마트 폴더 = 저장된 필터)

즉 세 모듈은 **하나의 `track` 데이터를 서로 다른 각도로 보는 뷰**다.

---

## 2. 핵심 UX 플로우

### 2.1 빠른 캡처 (Digging — 핵심 루프)
```
[링크 붙여넣기 / 수동입력]
        │  (SoundCloud·Spotify·Beatport·Bandcamp URL)
        ▼
[자동 메타 추출]  title, artist, artwork, label, (가능시) bpm/key/duration
        │
        ▼
[최소 확인 후 저장]  ← 여기서 끝내도 됨. status = 'captured'
        │
        ▼
  나중에 언제든 ↓
        ▼
[리플렉션 & DNA 채우기]  status = 'enriched'
   ├ 왜 저장했나?        (자유 텍스트)
   ├ 어떤 감정?          (자유 텍스트 + mood 태그)
   ├ 어떤 이미지/순간?    (moment 태그: Sunset·Rain·Peak·Afterhours…)
   ├ Music DNA 슬라이더  (7축)
   └ Energy/Groove/Rating
        │
        ▼
[임베딩 생성]  리플렉션+태그+DNA를 텍스트화 → vector 저장 (백그라운드)
```
**설계 포인트**: 캡처와 리플렉션을 분리. 캡처는 5초, 리플렉션은 기분 날 때. `status` 필드로 "리플렉션 대기 중인 곡" 큐를 만들어 Dashboard에 노출("오늘 3곡이 이야기를 기다립니다").

### 2.2 Library (탐색)
```
┌────────────────────────────────────────────────┐
│  [🔍 검색: 키워드 or 자연어]        [필터▾] [정렬▾]│
│  "감정적인 브레이크다운 있는 warm한 곡"  ← 시맨틱   │
├────────────────────────────────────────────────┤
│  필터 사이드바        │   큰 아트워크 그리드/리스트  │
│  · BPM range          │   ┌────┐ ┌────┐ ┌────┐    │
│  · Key (Camelot)      │   │ art│ │ art│ │ art│    │
│  · Energy 1-10        │   └────┘ └────┘ └────┘    │
│  · Mood / Moment 태그 │   title / artist / bpm·key │
│  · Label / Genre      │                            │
│  · Favorite/Downloaded│                            │
└────────────────────────────────────────────────┘
         │ 곡 클릭
         ▼
[트랙 상세 = 지식 객체 전체]
  아트워크 / 메타 / 링크들 / DNA 레이더차트 / 태그
  리플렉션 텍스트 / 음성메모·이미지 / 결정 타임라인(events)
  "이 곡과 어울리는 곡"(벡터 유사도) ← AI
```

### 2.3 Collection (스마트 폴더)
- **스마트 폴더** = 규칙(JSON)으로 자동 채워지는 폴더. 예: "Sunset" = `mood contains Sunset OR (warm>60 AND energy<5)`.
- **수동 폴더** = 드래그&드롭으로 곡을 넣는 폴더. `position`으로 순서 유지.
- PRD의 Opening/Warm-up/Peak/Closing/Rain… 은 기본 제공 스마트 폴더 프리셋으로 시드.

### 2.4 AI Assistant
```
[자연어 입력] "내 취향을 정의하는 레이블은?"
        ▼
[의도 분류] → (a)시맨틱 검색  (b)취향 분석  (c)집계쿼리
        ▼
[도구 실행] pgvector 검색 / SQL 집계 / 리플렉션 요약(LLM)
        ▼
[근거와 함께 답변]  "Label X (23곡, 평균 rating 4.6, 주로 warm/melodic)"
```
+ **Taste DNA 리포트**: 월 1회 배치 → 선호 BPM대역, 자주 쓰는 DNA축, 감정 패턴, 레이블 편향 등을 카드로.

---

## 3. DB 스키마 (Postgres / Prisma)

### 3.1 ERD 개요
```
                ┌──────────┐        ┌──────────┐
   ┌───────────►│  artist  │        │  label   │◄────┐
   │            └──────────┘        └──────────┘     │
┌──┴─────────┐        ▲                    ▲          │
│track_artist│        │ (label_id)         │          │
└──┬─────────┘        │                    │          │
   │            ┌─────┴──────────────────────────┐    │
   └───────────►│            track               │────┘
                │ (중심 지식 객체)                 │
                └──┬───┬───┬───┬───┬───┬──────────┘
                   │   │   │   │   │   │
      track_tag ◄──┘   │   │   │   │   └──► track_embedding (pgvector)
      (mood/moment)    │   │   │   └──► track_media (voice/image/video)
                       │   │   └──► track_link (streaming/purchase)
                       │   └──► track_event (결정 타임라인)
                       └──► track_genre ──► genre(parent_id, 계층)

      collection ──► collection_track ──► track     (수동 폴더)
      collection.rules(JSONB)                        (스마트 폴더)
      discovery_source ──► track.discovery_source_id
      taste_report (월간 배치 결과)
```

### 3.2 테이블 정의

```
-- 모든 테이블에 user_id UUID (기본값 고정, 멀티유저 확장 대비)

track
  id              uuid pk
  user_id         uuid
  title           text not null
  label_id        uuid fk → label
  release_date    date
  duration_sec    int
  cover_art_url   text
  -- 오디오 특성
  bpm             numeric(5,1)
  musical_key     text            -- Camelot 표기 "8A"
  energy          smallint        -- 1~10
  danceability    smallint        -- 1~10
  groove          smallint        -- 1~10
  personal_rating smallint        -- 1~5
  -- Music DNA (7축, -100~100, 검색 위해 컬럼으로)
  dna_warm_cold          smallint
  dna_organic_mechanical smallint
  dna_emotional_technical smallint
  dna_bright_dark        smallint
  dna_relaxed_aggressive smallint
  dna_minimal_full       smallint
  dna_dreamy_energetic   smallint
  -- 리플렉션 (핵심! 임베딩 소스)
  reason_saved    text            -- 왜 저장했나
  feeling         text            -- 어떤 감정
  image_moment    text            -- 어떤 이미지/순간
  private_notes   text
  -- 디깅 메타
  discovery_source_id uuid fk → discovery_source
  discovery_method    text        -- enum: playlist/blog/friend/radio/live/algorithm...
  discovery_date  date
  downloaded      bool default false
  purchased       bool default false
  favorite        bool default false
  status          text            -- enum: captured | enriched  (2단계 캡처)
  created_at      timestamptz
  updated_at      timestamptz
  -- 인덱스: (bpm), (energy), (favorite), (status), GIN(태그 조인)

artist            id, user_id, name, aliases text[], notes
track_artist      track_id, artist_id, role(main|remixer|feat)   -- 복합 PK
label             id, user_id, name, notes
genre             id, user_id, name, parent_id(→genre)           -- 장르/서브장르 계층
track_genre       track_id, genre_id                             -- 복합 PK

tag               id, user_id, name, category(mood|moment|context|custom)
track_tag         track_id, tag_id                               -- 복합 PK
  -- moment 태그: Driving/Sunset/Rain/Night/Peak/Warmup/Afterhours/Closing/Festival/Club/Beach...
  -- mood 태그:   Melancholy/Hope/Dark/Happy/Warm/Cold/Dream...

track_link        id, track_id, platform(soundcloud|spotify|beatport|bandcamp|apple|youtube),
                  url, kind(stream|purchase)
track_media       id, track_id, kind(voice_memo|image|video), url, caption, created_at

track_event       id, track_id, type, occurred_at, note
  -- type: saved | played_well | played_failed | learned | rediscovered
  -- → "Music Journey" 타임라인의 원천 데이터

discovery_source  id, user_id, name          -- 재사용 목록 (SoundCloud, 친구추천, XX블로그...)

collection        id, user_id, name, icon, type(manual|smart),
                  rules jsonb, sort_order
collection_track  collection_id, track_id, position   -- 수동 폴더용, 복합 PK

-- AI 레이어
track_embedding   track_id pk, embedding vector(1536), source_text text,
                  model text, updated_at
                  -- source_text = reason_saved + feeling + image_moment + 태그 + DNA요약
taste_report      id, user_id, period_start, period_end, content jsonb, generated_at
```

### 3.3 설계 근거 메모
- **DNA를 컬럼으로**: "검색 가능해야 한다"는 요구 → JSONB보다 컬럼이 인덱싱·범위쿼리 쉬움. 7개뿐이라 부담 없음.
- **리플렉션을 track에 인라인**: 1:1 관계라 별도 테이블 불필요. 대신 이 3개 필드 + 태그 + DNA를 합쳐 `source_text`로 임베딩.
- **track_event 분리**: "언제 잘 됐고 언제 실패했나"는 1:N. Phase 2의 Performance Log와도 연결될 확장점.
- **tag 통합 모델**: mood/moment/context를 category로 구분하는 단일 테이블 → UI에서 섹션만 나눠 보여주면 됨.
- **collection.rules(JSONB)**: 스마트 폴더는 저장된 필터. 규칙 DSL 예:
  `{"all":[{"field":"tag","op":"has","value":"Sunset"},{"field":"energy","op":"<","value":5}]}`

---

## 4. AI 레이어

### 4.1 임베딩 파이프라인
```
track 저장/수정 (status=enriched)
      ▼
source_text 조립 = reason_saved + feeling + image_moment
                 + mood/moment 태그 + DNA를 자연어로 ("warm, organic, dreamy")
      ▼
Claude/OpenAI 임베딩 API → vector(1536)
      ▼
track_embedding upsert   (백그라운드 잡, 실패시 재시도 큐)
```
Settings에 "임베딩 재생성" 버튼 (모델 교체/일괄 재계산 대비).

### 4.2 시맨틱 검색 (pgvector 없이)
- 자연어 쿼리 → 임베딩 → 후보 트랙들의 `Float[]` 임베딩과 코사인 유사도 계산 → 상위 n.
- **하이브리드**: 구조화 조건(BPM/Key/태그)이 파싱되면 SQL WHERE로 먼저 후보를 좁힌 뒤, 그 후보에 대해서만 유사도 계산 → 브루트포스 비용도 최소화.
- 규모가 커지면(수만 곡+) `embedding` 컬럼을 `vector(1536)`로 바꾸고 `<=>` 연산자 + IVFFlat 인덱스로 교체.

### 4.3 AI Assistant 의도 라우팅
| 의도 | 처리 |
|---|---|
| "~같은 곡 찾아줘" | 시맨틱 검색 (벡터) |
| "내 취향 레이블은?" | SQL 집계 + LLM 요약 |
| "감정적 브레이크다운 곡" | 벡터 검색 (리플렉션 기반) |
| "이 곡 다음에 뭐?" | 벡터 유사도 + (Phase2)전환 데이터 |

### 4.4 Taste DNA 리포트 (월간 배치)
집계 → `taste_report.content(jsonb)`에 저장:
- 선호 BPM 대역 / Key / Genre 분포
- DNA 7축 평균·편향
- 감정 패턴 (mood 태그 빈도)
- 레이블·아티스트 집중도
- 저장 이유 텍스트 클러스터링(LLM 요약)

---

## 5. Phase 로드맵
- **Phase 1 (MVP)**: 위 스키마 + Digging/Library/Collection/AI검색/Taste리포트
- **Phase 2**: Set Builder, Transition Planner, track_event 확장(Performance Log)
- **Phase 3**: Knowledge Graph 시각화, DJ Replay(오디오 분석), 외부 API 연동

---

## 6. 확정된 구현 결정

| 항목 | 결정 | 비고 |
|---|---|---|
| 메타 추출 | **Provider 추상화** (Spotify/Beatport) + BPM/Key 수동 폴백 | 아래 6.1 참고 |
| 임베딩 | **OpenAI `text-embedding-3-small`** (1536차원) | pgvector와 궁합 |
| 미디어 저장 | **로컬 파일시스템** (DB엔 경로만) | `/uploads/{trackId}/...` |
| `user_id` | 컬럼 유지, 인증 스킵, 단일 고정 UUID 사용 | 멀티유저 확장 대비 |

### 6.1 메타데이터 Provider 설계 (현실 제약 반영)
> ⚠️ **제약**: Spotify는 2024-11부터 신규 앱에 `audio-features`(BPM/Key/Energy) **폐기**. Beatport 공식 API는 **파트너 승인제**. 따라서 자동 추출은 "되면 좋고, 안 되면 수동"으로 설계한다.

```
interface MetadataProvider {
  match(url): boolean
  fetch(url): Partial<TrackMeta>   // title, artist, artwork, label?, bpm?, key?
}

Providers (우선순위):
  1. SpotifyProvider   → title/artist/artwork/preview  (bpm/key는 대개 null)
  2. BeatportProvider  → 승인되면 bpm/key/label 풍부      (미승인시 비활성)
  3. oEmbedProvider    → SoundCloud/YouTube 제목·썸네일   (fallback)
  4. ManualEntry       → 최종 폴백. bpm/key는 항상 수동 입력 가능

동작: URL 붙여넣기 → 매칭되는 첫 Provider로 자동채움 →
      빈 필드(특히 bpm/key)는 UI에서 수동 입력 유도.
```
이 추상화 덕분에 나중에 **로컬 오디오 분석기**(essentia/librosa 등)나 승인된 Beatport를 Provider로 추가만 하면 된다.

### 6.2 미디어 저장 규약
- 경로: `./storage/uploads/{track_id}/{uuid}.{ext}` (프로젝트 루트 밖 또는 `.gitignore`)
- `track_media.url`에는 상대경로 저장, Next.js가 서빙(또는 `/api/media/[...path]`).
- 음성메모는 브라우저 MediaRecorder로 녹음 → webm/opus 저장.

---

## 7. 다음 단계 (스캐폴딩 순서)
1. Next.js(App Router) + TS + Tailwind 프로젝트 초기화
2. Prisma 스키마 작성(위 3.2) + Postgres + pgvector 확장
3. 시드: 기본 스마트폴더 프리셋, mood/moment 태그, 고정 user_id
4. Digging 빠른캡처 UI + MetadataProvider(Spotify/oEmbed) 
5. 리플렉션/DNA 편집 UI → 임베딩 백그라운드 잡
6. Library 필터 + 시맨틱 검색
7. Collection 스마트/수동 폴더
8. AI Assistant + Taste DNA 리포트
