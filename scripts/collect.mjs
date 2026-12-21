#!/usr/bin/env node
/**
 * AI의 참고서 — GenRank.com 주간 스냅샷 수집기
 *
 * GenRank.com API (https://www.genrank.com/data/api) 를 호출해
 * 전체 출처 지형(/sources)과 카테고리 패널 10개의
 * citations / graph / matrix / rankings 를 한 파일로 모은다.
 *
 * 사용법:
 *   GENRANK_API_KEY=grk_... node scripts/collect.mjs
 *   node scripts/collect.mjs --via-helper   # 로컬 Secure Vault 헬퍼 경유 (키를 다루지 않음)
 *
 * 키는 환경변수로만 읽는다. 코드·파일·로그에 키를 남기지 않는다.
 * 호출 수: 전체 1 + 업종 10*4 + 지역 1 + 5*2 = 약 52건 (한도 분당 30 / 하루 1,000 / 한 달 10,000 안쪽).
 * 결과: data/snapshot-<week_start>.json
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = "https://www.genrank.com/api/v2";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HELPER =
  process.env.GENRANK_HELPER ||
  join(process.env.HOME, "workspace/custom-connectors/custom.genrank/bin/genrank_get.py");

/** 카테고리 패널: 대중 관심 + 지역 질문이 있는 업종 우선 */
export const PANEL = [
  { key: "services-home-remodeling", label: "인테리어" },
  { key: "services-restaurant-brands", label: "외식 프랜차이즈" },
  { key: "places-cafes", label: "카페" },
  { key: "services-health-dental", label: "치과" },
  { key: "services-realestate", label: "부동산" },
  { key: "software-ecommerce", label: "이커머스" },
  { key: "digital-crypto", label: "암호화폐" },
  { key: "places-healthcare", label: "병원" },
  { key: "products-food-beer", label: "맥주" },
  { key: "services-pets-vets", label: "동물병원" },
];

let calls = 0;
const viaHelper = process.argv.includes("--via-helper");

async function get(path, attempt = 0) {
  try {
    return await getOnce(path);
  } catch (e) {
    const msg = String(e.message || e);
    const rateLimited = msg.includes("429") || msg.includes("Too Many");
    const transient = /fetch failed|ECONNRESET|ETIMEDOUT|HTTP 5\d\d/.test(msg);
    if ((rateLimited || transient) && attempt < 4) {
      const wait = (rateLimited ? 20000 : 5000) * (attempt + 1);
      console.log(`대기 ${wait / 1000}초 후 재시도 (${attempt + 1}/4): ${path}`);
      await sleep(wait);
      return get(path, attempt + 1);
    }
    throw e;
  }
}

async function getOnce(path) {
  calls += 1;
  if (viaHelper) {
    const tmp = join(ROOT, "data", ".tmp-response.json");
    execFileSync("python3", [HELPER, path, tmp], { stdio: ["ignore", "ignore", "inherit"] });
    const { readFileSync, unlinkSync } = await import("node:fs");
    const data = JSON.parse(readFileSync(tmp, "utf8"));
    unlinkSync(tmp);
    return data;
  }
  const key = process.env.GENRANK_API_KEY;
  if (!key) {
    console.error("GENRANK_API_KEY 환경변수가 필요합니다. 키 발급: https://www.genrank.com/api-key");
    process.exit(1);
  }
  const res = await fetch(BASE + path, {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`${path} -> HTTP ${res.status}`);
  return res.json();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 지역 패널: 부산·해운대 질문별 AI 답변과 인용 출처 */
export const REGIONAL_PANEL = [
  { leaf: "places-cafes", region: "busan-haeundae", label: "해운대 카페" },
  { leaf: "services-home-remodeling", region: "busan-haeundae", label: "해운대 인테리어" },
  { leaf: "services-health-dental", region: "busan-haeundae", label: "해운대 치과" },
  { leaf: "services-pets-vets", region: "busan-haeundae", label: "해운대 동물병원" },
  { leaf: "places-cafes", region: "busan", label: "부산 카페" },
];

async function collectRegional(week) {
  const regions = (await get("/regions?language=ko")).regions;
  const bySlug = new Map(regions.map((r) => [r.slug, r]));
  const items = [];
  for (const p of REGIONAL_PANEL) {
    const reg = bySlug.get(p.region);
    if (!reg) continue;
    const qs = await get(`/categories/${p.leaf}/questions?language=ko&region_id=${reg.id}&limit=5`);
    await sleep(2200);
    const q = qs.questions?.[0];
    if (!q) continue;
    const res = await get(`/questions/${q.slug}/results?language=ko`);
    await sleep(2200);
    const entName = new Map((res.entities ?? []).map((e) => [e.id, e.name]));
    const models = (res.responses ?? []).map((r) => ({
      model_id: r.model_id,
      entities: (r.entities ?? [])
        .map((e) => entName.get(e.entity_id) ?? e.name ?? e.entity_id)
        .filter(Boolean),
      citations: (r.citations ?? [])
        .map((c) => c.domain ?? (c.url ? new URL(c.url).hostname : null))
        .filter(Boolean),
    }));
    items.push({
      ...p,
      region_name: reg.name_ko,
      question: q.text,
      slug: q.slug,
      week_start: res.week_start,
      models,
      entity_count: res.entities?.length ?? 0,
    });
    console.log(`지역 ${p.label}: ${q.text} (엔티티 ${res.entities?.length ?? 0})`);
  }
  const out = join(ROOT, "data", `regional-${week}.json`);
  writeFileSync(
    out,
    JSON.stringify(
      { week_start: week, collected_at: new Date().toISOString(), source: "GenRank.com", items },
      null,
      1
    )
  );
  writeRegionalRegistry();
  console.log(`지역 데이터 완료: ${out}`);
}

/** data/snapshot-*.json 을 최신 주가 앞인 레지스트리로 다시 쓴다 (주간 누적) */
function writeSnapshotRegistry() {
  const files = readdirSync(join(ROOT, "data"))
    .filter((f) => /^snapshot-\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .reverse();
  const imports = files
    .map((f, i) => `import snapshot${i} from "./${f}";`)
    .join("\n");
  const body = `/**
 * 주간 스냅샷 레지스트리 (최신 주가 앞).
 * 새 측정 주를 수집하면 scripts/collect.mjs 가 이 파일을 다시 쓴다.
 * 스냅샷이 2개 이상이면 홈의 "지난주 대비 출처 변동" 섹션이 켜진다.
 */
${imports}

export const SNAPSHOTS: any[] = [${files.map((_, i) => `snapshot${i}`).join(", ")}];
`;
  writeFileSync(join(ROOT, "data", "snapshots.ts"), body);
  console.log(`스냅샷 레지스트리 갱신: ${files.join(", ")}`);
}

/** data/regional-*.json 중 최신 파일을 가리키는 레지스트리를 다시 쓴다 */
function writeRegionalRegistry() {
  const files = readdirSync(join(ROOT, "data"))
    .filter((f) => /^regional-\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .reverse();
  if (!files.length) return;
  const body = `/**
 * 지역 데이터 레지스트리 (최신 주가 앞).
 * 새 측정 주를 수집하면 scripts/collect.mjs 가 이 파일을 다시 쓴다.
 */
import regional0 from "./${files[0]}";

export const REGIONAL: any = regional0;
`;
  writeFileSync(join(ROOT, "data", "regional.ts"), body);
  console.log(`지역 레지스트리 갱신: ${files[0]}`);
}

async function main() {
  if (process.argv.includes("--dry-run")) {
    console.log(
      `수집 준비 확인: 업종 패널 ${PANEL.length}개, 지역 패널 ${REGIONAL_PANEL.length}개, ` +
        `예상 API 호출 약 ${1 + PANEL.length * 4 + 1 + REGIONAL_PANEL.length * 2}건, ` +
        `경로 ${viaHelper ? "Secure Vault 헬퍼" : "환경변수 키"}`
    );
    return;
  }
  mkdirSync(join(ROOT, "data"), { recursive: true });
  const sources = await get("/sources?language=ko");
  const week = sources.week_start;
  console.log(`측정 주 ${week}, 전체 출처 수집 완료`);

  const categories = [];
  for (const { key, label } of PANEL) {
    const citations = await get(`/categories/${key}/citations?language=ko&limit=30&urls=3`);
    await sleep(2200);
    const graph = await get(`/categories/${key}/graph?language=ko&domains=20&nodes=50`);
    await sleep(2200);
    const matrix = await get(`/categories/${key}/matrix?language=ko&limit=15`);
    await sleep(2200);
    const rankings = await get(`/categories/${key}/rankings?language=ko&limit=20`);
    await sleep(2200);
    categories.push({ key, label, citations, graph, matrix, rankings });
    console.log(
      `${label} (${key}): 인용 도메인 ${citations.domains?.length ?? 0}, ` +
        `출처-브랜드 연결 ${graph.sources?.links?.length ?? 0}, 순위 ${rankings.rankings?.length ?? 0}`
    );
  }

  const snapshot = {
    collected_at: new Date().toISOString(),
    week_start: week,
    source: "GenRank.com",
    api_calls: calls,
    sources,
    categories,
  };
  const out = join(ROOT, "data", `snapshot-${week}.json`);
  writeFileSync(out, JSON.stringify(snapshot));
  writeSnapshotRegistry();
  await collectRegional(week);
  console.log(`완료: ${out} (API 호출 ${calls}건)`);
}

main().catch((e) => {
  console.error("수집 실패:", e.message);
  process.exit(1);
});
