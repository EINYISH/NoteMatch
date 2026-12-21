// 공통 입력창: 라벨 + 입력 + 안내/오류 문구
import { useId, type ComponentProps } from "react";

type InputProps = ComponentProps<"input"> & {
  label?: string;
  /** 입력값 검증 오류 문구 (있으면 오류 상태로 표시) */
  error?: string;
  /** 보조 안내 문구 (예: "사용할 수 있는 이메일입니다.") */
  hint?: string;
};

export default function Input({
  label,
  error,
  hint,
  id,
  className = "",
  ...rest
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm text-gray-600">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={[
          "h-11 w-full rounded border bg-white px-3 text-[15px] text-gray-800 placeholder:text-gray-400",
          error ? "border-gray-800" : "border-gray-400",
          className,
        ].join(" ")}
        {...rest}
      />
      {message && (
        <p
          id={messageId}
          role={error ? "alert" : undefined}
          className={`text-[13px] ${error ? "text-gray-800" : "text-gray-600"}`}
        >
          {error ? `[!] ${error}` : hint}
        </p>
      )}
    </div>
  );
}
