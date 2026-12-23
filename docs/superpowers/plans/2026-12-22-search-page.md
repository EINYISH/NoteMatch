# Search Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** `/search?q=` 검색 결과 화면.
**Architecture:** 목록 조회 `getPerfumeList`에 `q`를 더하고, 목록의 필터·카드·페이지네이션을 재사용한다.
**Tech Stack:** Next 16 (cacheComponents), pg, node:test
**Spec:** docs/superpowers/specs/2026-12-22-search-page-design.md

## Global Constraints
- 새 의존성 없음. 커밋은 사용자가 요청할 때만.
- 문구: `‘q’ 검색 결과`, `전체 향수`, `찾는 향수가 없어요`, `향수 목록 보기`.

## Review Focus
- `%`, `_`는 글자 그대로 검색 (strpos 사용)
- `?q=a&q=b`는 첫 값, 공백만 있으면 전체
- 새로 검색하면 이전 필터 체크 상태가 남지 않음 (key)
- 필터 때문에 0건이면 필터는 계속 보여야 함
- 필터·정렬·페이지 이동 후에도 q 유지

### Task 1: 조회에 검색어 추가
- Modify: `lib/perfumes.ts` — `ListFilter.q?: string`, 이름·브랜드·노트 부분 일치
- Test: `tests/search.test.mjs` — q가 여섯 번째 파라미터로 전달, 없으면 `""`
- [ ] 실패 확인 → 구현 → `node --test tests/search.test.mjs` 통과

### Task 2: 화면
- Modify: `app/(shop)/search/page.tsx`, `components/perfume/NoteFilter.tsx` (`keyword?: string`)
- Test: `tests/search.test.mjs` — keyword가 있으면 action `/search`, hidden q, 초기화 링크에 q 유지
- [ ] 실패 확인 → 구현 → 통과

### Task 3: 헤더 검색창 값 유지
- Create: `components/layout/SearchBox.tsx` (client, `useSearchParams`)
- Modify: `components/layout/Header.tsx` (Suspense로 감쌈)
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm run build`, 브라우저에서 확인
