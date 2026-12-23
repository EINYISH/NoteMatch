// 상품 이미지로 쓸 수 있는 사이트. next.config.ts 에 사이트를 추가하면 여기에도 바로 반영된다.
import "server-only";
import nextConfig from "@/next.config";

export const IMAGE_HOSTS = (nextConfig.images?.remotePatterns ?? []).map(
  (pattern) => pattern.hostname,
);
