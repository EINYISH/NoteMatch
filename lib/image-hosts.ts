// 관리자 입력은 호스트 단위로 검사하므로 특정 경로에만 허용한 저장소는 제외한다.
import "server-only";
import nextConfig from "@/next.config";

export const IMAGE_HOSTS = (nextConfig.images?.remotePatterns ?? [])
  .filter((pattern) => !pattern.pathname || pattern.pathname === "/**")
  .map((pattern) => pattern.hostname);
