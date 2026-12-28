// 공통 버튼: <button> 또는 링크(href)로 사용
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded border text-[15px] transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "border-gray-700 bg-gray-700 text-white hover:bg-gray-800",
  secondary: "border-gray-400 bg-white text-gray-800 hover:bg-gray-100",
};

const sizes: Record<Size, string> = {
  md: "min-h-11 px-4",
  lg: "min-h-12 px-6 text-base",
};

type StyleProps = {
  variant?: Variant;
  size?: Size;
  /** 부모 너비를 꽉 채움 (로그인·가입 버튼 등) */
  fullWidth?: boolean;
  className?: string;
};

export function buttonClass({
  variant = "secondary",
  size = "md",
  fullWidth = false,
  className = "",
}: StyleProps = {}) {
  return [base, variants[variant], sizes[size], fullWidth ? "w-full" : "", className]
    .filter(Boolean)
    .join(" ");
}

type ButtonProps = StyleProps & ComponentProps<"button">;

export default function Button({
  variant,
  size,
  fullWidth,
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      data-variant={variant ?? "secondary"}
      className={buttonClass({ variant, size, fullWidth, className })}
      {...rest}
    />
  );
}

type LinkButtonProps = StyleProps & {
  href: string;
  children: ReactNode;
} & Omit<ComponentProps<typeof Link>, "href" | "className" | "children">;

/** 버튼 모양의 링크 (페이지 이동용) */
export function LinkButton({
  variant,
  size,
  fullWidth,
  className,
  ...rest
}: LinkButtonProps) {
  return (
    <Link
      data-variant={variant ?? "secondary"}
      className={buttonClass({ variant, size, fullWidth, className })}
      {...rest}
    />
  );
}
