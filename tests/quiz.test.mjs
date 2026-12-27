// node --test tests/quiz.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./perfume-fixtures.mjs";

const perfume = (id, price, rest = {}) => ({
  id, price: String(price), scent_families: ["플로럴"], seasons: ["봄"], longevity: "좋음 (6~8시간)", ...rest,
});
const answers = (price) => ({ scent: "플로럴", season: "봄", longevity: "오래", price });

async function recommend(rows, price) {
  const { getQuizRecommendations } = load("../../lib/quiz.ts", {
    "server-only": {},
    "next/cache": { io: async () => {} },
    "@/lib/db": { pool: { query: async () => ({ rows }) } },
  });
  return (await getQuizRecommendations(answers(price))).map((p) => p.id);
}

test("다른 답이 모두 맞아도 고른 가격대 밖의 향수는 추천하지 않는다", async () => {
  const rows = [15000, 49999, 50000, 149999, 150000].map((price, i) => perfume(i + 1, price));
  assert.deepEqual(await recommend(rows, "5만원 미만"), [1, 2]);
  assert.deepEqual(await recommend(rows, "5만원 이상 ~ 15만원 미만"), [3, 4]);
  assert.deepEqual(await recommend(rows, "15만원 이상"), [5]);
});

test("가격대 안에서 잘 맞는 순으로 네 개까지, 가격만 맞는 향수는 뺀다", async () => {
  const rows = [
    perfume(1, 60000, { seasons: ["겨울"] }),
    perfume(2, 90000),
    perfume(3, 60000, { scent_families: ["우디"], seasons: ["겨울"], longevity: "보통 (3~5시간)" }),
    perfume(4, 15000),
  ];
  assert.deepEqual(await recommend(rows, "5만원 이상 ~ 15만원 미만"), [2, 1]);
  assert.equal((await recommend([5, 6, 7, 8, 9].map((id) => perfume(id, 70000)), "5만원 이상 ~ 15만원 미만")).length, 4);
});
