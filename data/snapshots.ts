/**
 * 주간 스냅샷 레지스트리 (최신 주가 앞).
 * 새 측정 주를 수집하면 scripts/collect.mjs 가 이 파일을 다시 쓴다.
 * 스냅샷이 2개 이상이면 홈의 "지난주 대비 출처 변동" 섹션이 켜진다.
 */
import snapshot20261220 from "./snapshot-2026-12-20.json";

export const SNAPSHOTS: any[] = [snapshot20261220];
