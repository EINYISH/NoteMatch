"use client";
// 좋아요한 향수 번호를 쇼핑몰 화면 전체의 하트에 전달한다.
// 기다리지 않은 Promise 를 그대로 넘겨서, 회원 정보를 읽는 동안에도 상품이 먼저 보인다.
import { createContext, use, type ReactNode } from "react";

/** 비로그인이면 null */
type Likes = Promise<number[] | null>;

const LikesContext = createContext<Likes | null>(null);

export default function LikesProvider({ likes, children }: { likes: Likes; children: ReactNode }) {
  return <LikesContext value={likes}>{children}</LikesContext>;
}

export function useLikes() {
  const likes = use(LikesContext);
  return likes && use(likes);
}
