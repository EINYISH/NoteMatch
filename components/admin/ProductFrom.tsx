// 상품 등록·수정이 같이 쓰는 폼. perfume 이 있으면 수정, 없으면 등록이다.
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import styles from "@/components/admin/Admin.module.css";
import NoteInput from "@/components/admin/NoteInput";
import PerfumeImage from "@/components/perfume/PerfumeImage";
import Button, { LinkButton } from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import {
  createProduct,
  updateProduct,
  type SaveProductResult,
} from "@/lib/actions/admin-products";
import type { EditablePerfume, ProductFormOptions } from "@/lib/admin-products";
import {
  imageUrlError,
  LONGEVITIES,
  MOODS,
  OCCASIONS,
  PERFUME_STATUS_LABEL,
  RECOMMENDED_MAX,
  SCENT_FAMILIES,
  SEASONS,
  SUITS_MAX,
  type ProductErrors,
} from "@/lib/validators";

type Props = {
  perfume?: EditablePerfume;
  options: ProductFormOptions;
  imageHosts: string[];
  /** 방금 저장하고 돌아온 화면이면 저장 안내를 보여 준다 */
  saved?: boolean;
};

const controlClass =
  "w-full rounded border border-gray-400 bg-white px-3 text-[15px] text-gray-800";

export default function ProductForm(props: Props) {
  // 등록한 뒤 다시 등록 화면을 열면 빈 폼으로 시작하도록 번호를 바꿔 새로 만든다
  const [round, setRound] = useState(0);
  return <Fields key={round} {...props} onCreated={() => setRound((n) => n + 1)} />;
}

function Fields({
  perfume,
  options,
  imageHosts,
  saved = false,
  onCreated,
}: Props & { onCreated: () => void }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  // 화면을 열었을 때의 재고. 그사이 주문이 들어왔는지 서버가 비교한다
  const [loadedStock, setLoadedStock] = useState(perfume?.stock ?? 0);
  const [addingBrand, setAddingBrand] = useState(false);
  const [imageUrl, setImageUrl] = useState(perfume?.image_url ?? "");
  const [errors, setErrors] = useState<ProductErrors>({});
  const [message, setMessage] = useState<string>();
  const [showSaved, setShowSaved] = useState(saved);
  const [pending, startTransition] = useTransition();

  // 저장에 실패하면 처음 틀린 칸으로 옮겨 준다
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  }, [errors]);

  const save = (form: FormData) =>
    startTransition(async () => {
      setErrors({});
      setMessage(undefined);
      let result: SaveProductResult;
      try {
        result = perfume
          ? await updateProduct(perfume.id, loadedStock, form)
          : await createProduct(form);
      } catch {
        setMessage("저장 여부를 새로고침으로 확인해 주세요.");
        return;
      }
      if (!result.ok) {
        setErrors(result.errors ?? {});
        setMessage(result.message);
        if (result.currentStock !== undefined) setLoadedStock(result.currentStock);
        return;
      }
      const { id } = result;
      startTransition(() => {
        if (!perfume) onCreated();
        router.replace(`/admin/products/${id}/edit?saved=${Date.now()}`);
      });
    });

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        // action 으로 넘기면 저장에 실패해도 입력한 값이 지워질 수 있어 직접 보낸다
        event.preventDefault();
        save(new FormData(event.currentTarget));
      }}
      onChange={() => setShowSaved(false)}
      className={styles.edit}
    >
      <div className={styles.column}>
        <Section title="기본 정보">
          <div className="grid gap-5 md:grid-cols-2">
            <Input
              name="name"
              label="상품명 (필수)"
              defaultValue={perfume?.name}
              maxLength={100}
              error={errors.name}
            />

            {addingBrand ? (
              <div className="flex items-start gap-2">
                <div className="flex-1">
                  <Input
                    name="new_brand"
                    label="새 브랜드 이름 (필수)"
                    maxLength={50}
                    autoFocus
                    error={errors.new_brand}
                    hint="상품을 저장할 때 함께 추가돼요."
                  />
                </div>
                <Button className="mt-[25px]" onClick={() => setAddingBrand(false)}>
                  목록에서 선택
                </Button>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <div className="flex-1">
                  <Field id="brand_id" label="브랜드 (필수)" error={errors.brand_id}>
                    <select
                      id="brand_id"
                      name="brand_id"
                      defaultValue={perfume?.brand_id ?? ""}
                      aria-invalid={errors.brand_id ? true : undefined}
                      aria-describedby={errors.brand_id ? "brand_id-message" : undefined}
                      className={`h-11 ${controlClass}`}
                    >
                      <option value="" disabled>
                        선택해 주세요
                      </option>
                      {options.brands.map((brand) => (
                        <option key={brand.id} value={brand.id}>
                          {brand.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <Button className="mt-[25px]" onClick={() => setAddingBrand(true)}>
                  새 브랜드 추가
                </Button>
              </div>
            )}

            <Input
              name="volume_ml"
              label="용량 ml (필수)"
              inputMode="numeric"
              defaultValue={perfume?.volume_ml}
              error={errors.volume_ml}
            />
            <Field id="longevity" label="지속력 (필수)" error={errors.longevity}>
              <select
                id="longevity"
                name="longevity"
                defaultValue={perfume?.longevity ?? ""}
                aria-invalid={errors.longevity ? true : undefined}
                aria-describedby={errors.longevity ? "longevity-message" : undefined}
                className={`h-11 ${controlClass}`}
              >
                <option value="" disabled>
                  선택해 주세요
                </option>
                {LONGEVITIES.map((longevity) => (
                  <option key={longevity}>{longevity}</option>
                ))}
              </select>
            </Field>
          </div>

          <Field id="description" label="설명" error={errors.description}>
            <textarea
              id="description"
              name="description"
              rows={4}
              maxLength={2000}
              defaultValue={perfume?.description ?? ""}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={errors.description ? "description-message" : undefined}
              className={`py-2.5 ${controlClass}`}
            />
          </Field>
        </Section>

        <Section title="향수 노트와 향">
          <p className="text-sm text-gray-600">
            노트는 쉼표로 나눠 적어요. 모르는 칸은 비워 두고, 하나 이상만 넣으면 돼요.
          </p>
          <NoteInput
            name="top_notes"
            label="탑 노트"
            defaultNotes={perfume?.top_notes ?? []}
            known={options.notes}
            error={errors.top_notes}
          />
          <NoteInput
            name="middle_notes"
            label="미들 노트"
            defaultNotes={perfume?.middle_notes ?? []}
            known={options.notes}
            error={errors.middle_notes}
          />
          <NoteInput
            name="base_notes"
            label="베이스 노트"
            defaultNotes={perfume?.base_notes ?? []}
            known={options.notes}
            error={errors.base_notes}
          />
          <CheckboxGroup
            name="scent_families"
            label="향 계열"
            values={SCENT_FAMILIES}
            selected={perfume?.scent_families}
          />
          <CheckboxGroup
            name="seasons"
            label="추천 계절"
            values={SEASONS}
            selected={perfume?.seasons}
          />
        </Section>

        <Section title="향수 안내">
          <p className="text-sm text-gray-600">
            상세 화면의 목록에 보여요. 비워 둔 항목은 보이지 않아요.
          </p>
          <Input
            name="suits"
            label="어울리는 사람"
            defaultValue={perfume?.suits ?? ""}
            maxLength={SUITS_MAX}
            placeholder="예: 은은한 향을 남기고 싶은 사람"
            error={errors.suits}
          />
          <CheckboxGroup
            name="moods"
            label="분위기 (3개 정도가 보기 좋아요)"
            values={MOODS}
            selected={perfume?.moods}
          />
          <CheckboxGroup
            name="occasions"
            label="장소·상황 (3개 정도가 보기 좋아요)"
            values={OCCASIONS}
            selected={perfume?.occasions}
          />
        </Section>

        <Section title="판매 정보">
          <div className="grid gap-5 md:grid-cols-3">
            <Input
              name="price"
              label="가격 원 (필수)"
              inputMode="numeric"
              defaultValue={perfume?.price}
              error={errors.price}
            />
            <Input
              name="stock"
              label="재고 (필수)"
              inputMode="numeric"
              defaultValue={perfume?.stock ?? 0}
              error={errors.stock}
              hint="0이면 상세 화면에 품절로 보여요."
            />
            <Field
              id="status"
              label="판매 상태"
              error={errors.status}
              hint="숨김은 쇼핑몰에 보이지 않아요."
            >
              <select
                id="status"
                name="status"
                defaultValue={perfume?.status ?? "ON_SALE"}
                aria-invalid={errors.status ? true : undefined}
                aria-describedby="status-message"
                className={`h-11 ${controlClass}`}
              >
                {Object.entries(PERFUME_STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="flex flex-col gap-1">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start text-[15px]">
              <input
                type="checkbox"
                name="is_recommended"
                defaultChecked={perfume?.is_recommended}
                aria-invalid={errors.is_recommended ? true : undefined}
                aria-describedby="is_recommended-message"
                className="size-4 accent-gray-700"
              />
              메인 화면 추천 상품으로 표시
            </label>
            <FieldMessage
              id="is_recommended"
              error={errors.is_recommended}
              hint={`다른 추천 상품 ${options.otherRecommended}개 (최대 ${RECOMMENDED_MAX}개)`}
            />
          </div>
        </Section>

      </div>

      <div className={`${styles.column} ${styles.sticky}`}>
        <Section title="이미지">
          <PerfumeImage
            // 허용하지 않은 주소를 그리면 화면 전체가 오류로 바뀌므로 확인된 주소만 보여 준다
            src={imageUrl && !imageUrlError(imageUrl, imageHosts) ? imageUrl : null}
            alt="상품 이미지 미리보기"
            sizes="420px"
            className={styles.preview}
          />
          <Input
            name="image_url"
            label="이미지 주소 (URL)"
            type="url"
            defaultValue={perfume?.image_url ?? ""}
            maxLength={500}
            onBlur={(event) => setImageUrl(event.target.value.trim())}
            error={errors.image_url}
            hint={`쓸 수 있는 사이트: ${imageHosts.join(", ")}`}
            className="min-w-0"
          />
        </Section>

        <div className={styles.formEnd}>
          <LinkButton href="/admin/products">취소</LinkButton>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "저장 중..." : perfume ? "저장" : "상품 등록"}
          </Button>
          {message && (
            <p role="alert" className="text-sm">
              [!] {message}
            </p>
          )}
          <p role="status" className="text-sm text-gray-600 empty:hidden">
            {showSaved && !message && !pending ? "저장했습니다." : ""}
          </p>
        </div>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${styles.panel} ${styles.pad} ${styles.section}`}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

type MessageProps = { id: string; error?: string; hint?: string };

function FieldMessage({ id, error, hint }: MessageProps) {
  if (!error && !hint) return null;
  return (
    <p
      id={`${id}-message`}
      role={error ? "alert" : undefined}
      className={`text-[13px] ${error ? "text-gray-800" : "text-gray-600"}`}
    >
      {error ? `[!] ${error}` : hint}
    </p>
  );
}

/** 공통 Input 과 같은 모양의 선택 칸 · 여러 줄 칸 */
function Field({
  label,
  children,
  ...message
}: MessageProps & { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={message.id} className="text-sm text-gray-600">
        {label}
      </label>
      {children}
      <FieldMessage {...message} />
    </div>
  );
}

function CheckboxGroup({
  name,
  label,
  values,
  selected = [],
}: {
  name: string;
  label: string;
  values: string[];
  selected?: string[];
}) {
  return (
    <fieldset className="flex flex-wrap gap-x-5">
      <legend className="text-sm text-gray-600">{label}</legend>
      {values.map((value) => (
        <label
          key={value}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-[15px]"
        >
          <input
            type="checkbox"
            name={name}
            value={value}
            defaultChecked={selected.includes(value)}
            className="size-4 accent-gray-700"
          />
          {value}
        </label>
      ))}
    </fieldset>
  );
}
