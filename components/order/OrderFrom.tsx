// 4.1 주문서 화면 + 4.2 모의 결제 창
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { placeOrder, removeOrderLine } from "@/app/(shop)/order/actions";
import {
  calcAmounts,
  FREE_SHIPPING_MIN,
  PHONE_RE,
  SHIPPING_FEE,
  won,
  type OrderLine,
  type ShippingDefaults,
} from "@/app/(shop)/order/order-utils";

const PAY_METHODS = ["카드 (모의)", "계좌이체 (모의)"] as const;

const input =
  "h-11 w-full rounded-md border-[1.5px] border-gray-500 bg-white px-3 text-[15px] focus:border-black focus:outline-none";

function Num({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-black text-xs font-bold text-white"
    >
      {n}
    </span>
  );
}

export default function OrderForm({
  lines,
  defaults,
}: {
  lines: OrderLine[];
  defaults: ShippingDefaults;
}) {
  // 2. 배송지 · 연락처 (회원 정보로 미리 채움)
  const [recipientName, setRecipientName] = useState(defaults.name);
  const [recipientPhone, setRecipientPhone] = useState(defaults.phone);
  const [shippingAddress, setShippingAddress] = useState(defaults.address);
  const [formError, setFormError] = useState("");

  // 4.2 모의 결제 창
  const [payOpen, setPayOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<string>(PAY_METHODS[0]);
  const [payError, setPayError] = useState("");
  const [paying, startPaying] = useTransition();
  const [removing, startRemoving] = useTransition();

  const { subtotal, shipping, total } = calcAmounts(lines);
  const blocked = lines.find(
    (l) => l.status !== "ON_SALE" || l.stock < l.quantity,
  );

  // 결제하기 (모의): 입력값을 확인하고 모의 결제 창을 열어요.
  function openPay() {
    if (blocked) {
      setFormError(
        blocked.status !== "ON_SALE"
          ? `${blocked.name}은(는) 지금 판매하지 않아요. 빼고 주문해 주세요.`
          : `${blocked.name}의 재고가 ${blocked.stock}개뿐이에요. 장바구니에서 수량을 줄여 주세요.`,
      );
      return;
    }
    if (!recipientName.trim())
      return setFormError("받는 사람을 입력해 주세요.");
    if (!PHONE_RE.test(recipientPhone.trim()))
      return setFormError("연락처를 010-0000-0000 형식으로 입력해 주세요.");
    if (!shippingAddress.trim()) return setFormError("주소를 입력해 주세요.");
    setFormError("");
    setPayError("");
    setPayOpen(true);
  }

  // 결제 완료하기: 주문을 만들고 주문 완료 화면으로 가요. 한 번만 누를 수 있어요.
  function completePay() {
    if (paying) return;
    startPaying(async () => {
      const result = await placeOrder({
        recipientName,
        recipientPhone,
        shippingAddress,
      });
      // 성공하면 서버가 주문 완료로 이동시켜요. 여기 오면 실패한 거예요.
      if (result && !result.ok) setPayError(result.message);
    });
  }

  return (
    <>
      <div className="mt-7 flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-6">
          {/* 1. 주문 상품 */}
          <section className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-[19px] font-bold">
              <Num n={1} /> 주문 상품
            </h2>
            {lines.map((l) => (
              <div
                key={l.cartItemId}
                className="flex flex-wrap items-center gap-4 rounded-lg border-[1.5px] border-gray-800 p-3"
              >
                {l.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={l.imageUrl}
                    alt={l.name}
                    width={56}
                    height={56}
                    className="h-14 w-14 flex-none border border-gray-300 bg-gray-100 object-cover"
                  />
                ) : (
                  <div className="h-14 w-14 flex-none border border-gray-300 bg-gray-100" />
                )}
                <div className="flex flex-[1_1_160px] flex-col gap-1">
                  <span className="text-sm text-gray-500">{l.brandName}</span>
                  <span className="font-semibold">
                    {l.name}{" "}
                    <span className="font-normal text-gray-500">
                      {l.volumeMl}ml
                    </span>
                  </span>
                  <span className="text-sm text-gray-600">{l.quantity}개</span>
                  {(l.status !== "ON_SALE" || l.stock < l.quantity) && (
                    <span className="text-sm text-red-600">
                      {l.status !== "ON_SALE"
                        ? "지금 판매하지 않는 향수예요."
                        : `재고가 ${l.stock}개 남았어요.`}
                    </span>
                  )}
                </div>
                <strong>{won(l.price * l.quantity)}</strong>
                <button
                  type="button"
                  disabled={removing || paying}
                  onClick={() =>
                    startRemoving(() => removeOrderLine(l.cartItemId))
                  }
                  aria-label={`${l.name} 빼기`}
                  className="min-h-11 text-sm underline disabled:opacity-40"
                >
                  빼기
                </button>
              </div>
            ))}
            <Link
              href="/perfumes"
              className="inline-flex min-h-11 items-center text-sm underline"
            >
              + 향수 더 담으러 가기
            </Link>
          </section>

          {/* 2. 배송지 · 연락처 */}
          <section className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-[19px] font-bold">
              <Num n={2} /> 배송지 · 연락처
            </h2>
            <div className="flex flex-wrap gap-4">
              <label className="flex flex-[1_1_200px] flex-col gap-1.5">
                <span className="text-sm font-bold">받는 사람</span>
                <input
                  className={input}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  maxLength={50}
                  autoComplete="name"
                  required
                />
              </label>
              <label className="flex flex-[1_1_200px] flex-col gap-1.5">
                <span className="text-sm font-bold">연락처</span>
                <input
                  className={input}
                  type="tel"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="010-0000-0000"
                  maxLength={20}
                  autoComplete="tel"
                  required
                />
              </label>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-bold">주소</span>
              <input
                className={input}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                maxLength={255}
                autoComplete="street-address"
                required
              />
            </label>
          </section>
        </div>

        {/* 3. 결제 정보 · 4. 결제하기 */}
        <aside
          aria-label="결제 정보"
          className="flex flex-[0_0_300px] flex-col gap-3.5 rounded-lg border-[1.5px] border-gray-800 bg-gray-100 p-5"
        >
          <strong className="flex items-center gap-2">
            <Num n={3} /> 결제 정보
          </strong>
          <div className="flex justify-between text-sm">
            <span>상품 합계</span>
            <span>{won(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>배송비</span>
            <span>{won(shipping)}</span>
          </div>
          <span className="text-xs text-gray-600">
            상품 합계 {FREE_SHIPPING_MIN / 10000}만 원 이상이면 무료, 아니면{" "}
            {won(SHIPPING_FEE)}
          </span>
          <div className="flex items-center justify-between border-t-2 border-gray-600 pt-3.5">
            <strong>결제 금액</strong>
            <strong className="text-[22px]">{won(total)}</strong>
          </div>
          {formError && (
            <p role="alert" className="text-sm text-red-600">
              {formError}
            </p>
          )}
          <div className="flex items-center gap-2">
            <Num n={4} />
            <button
              type="button"
              onClick={openPay}
              className="min-h-[52px] flex-1 rounded-md border-2 border-black bg-black font-semibold text-white"
            >
              결제하기 (모의)
            </button>
          </div>
        </aside>
      </div>

      {/* 4.2 모의 결제 창 */}
      {payOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-10"
          onClick={() => !paying && setPayOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payTitle"
            className="relative flex w-[420px] max-w-full flex-col gap-4 rounded-lg border-2 border-black bg-white p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="닫기"
              disabled={paying}
              onClick={() => setPayOpen(false)}
              className="absolute right-3 top-2 min-h-11 text-xl font-bold"
            >
              ×
            </button>
            <h2 id="payTitle" className="text-center text-[21px] font-bold">
              모의 결제
            </h2>
            <div className="flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-gray-100 px-3 py-2.5 text-sm">
              <Num n={1} /> 연습용 결제예요. 실제 돈은 나가지 않아요
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Num n={2} /> 결제 금액
              </span>
              <strong className="text-[22px]">{won(total)}</strong>
            </div>
            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-2 flex items-center gap-2 text-sm font-bold">
                <Num n={3} /> 결제 수단
              </legend>
              {PAY_METHODS.map((m) => (
                <label key={m} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="pay"
                    checked={payMethod === m}
                    onChange={() => setPayMethod(m)}
                    disabled={paying}
                  />
                  {m}
                </label>
              ))}
            </fieldset>
            {payError && (
              <p role="alert" className="text-sm text-red-600">
                {payError}
              </p>
            )}
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={paying}
                onClick={() => setPayOpen(false)}
                className="min-h-11 flex-[1_1_140px] rounded-md border-2 border-black bg-white font-semibold disabled:opacity-40"
              >
                취소
              </button>
              <button
                type="button"
                disabled={paying}
                onClick={completePay}
                className="inline-flex min-h-11 flex-[1_1_140px] items-center justify-center gap-2 rounded-md border-2 border-black bg-black font-semibold text-white disabled:opacity-60"
              >
                {paying ? "결제 중…" : "결제 완료하기"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
