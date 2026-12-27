"use client";
// 헤더 메뉴 버튼: 누르면 왼쪽에서 브랜드 목록이 열리고, 고르면 /products?brand=번호 로 간다
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import type { groupBrands } from "@/lib/brand-groups";
import styles from "./BrandMenu.module.css";

export default function BrandMenu({
  groups,
}: {
  /** 아직 불러오는 중이면 비워 둔다 */
  groups?: ReturnType<typeof groupBrands>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  // 다른 레이아웃으로 갔다가 돌아왔을 때 열린 채로 남지 않게 한다
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="브랜드 메뉴"
        aria-haspopup="dialog"
        className={styles.trigger}
        onClick={() => dialog.current?.showModal()}
      >
        <span>브랜드</span>
      </button>

      {/* showModal 이 초점 가두기, Esc 로 닫기, 닫은 뒤 버튼으로 초점 되돌리기를 맡는다 */}
      <dialog
        ref={dialog}
        aria-labelledby="brand-menu-title"
        className={styles.menu}
        // 안쪽은 panel 이 다 덮으므로 dialog 자체가 눌리면 바깥(배경)이다
        onClick={(event) => event.target === event.currentTarget && close()}
      >
        <div className={styles.panel}>
          <div className={styles.head}>
            <h2 id="brand-menu-title">브랜드</h2>
            <button type="button" aria-label="메뉴 닫기" onClick={close}>
              <Icon d="M5 5l14 14M5 19 19 5" />
            </button>
          </div>
          {!groups?.length && (
            <p className={styles.empty}>
              {groups
                ? "브랜드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
                : "불러오는 중..."}
            </p>
          )}
          <nav aria-label="브랜드별 향수">
            {groups?.map(({ initial, brands }) => (
              <section key={initial} className={styles.group}>
                <h3>{initial}</h3>
                <ul>
                  {brands.map(({ id, name, count }) => (
                    <li key={id}>
                      <Link
                        href={`/products?brand=${id}`}
                        prefetch={false}
                        onNavigate={close}
                      >
                        {name}
                        <span>{count}개</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
