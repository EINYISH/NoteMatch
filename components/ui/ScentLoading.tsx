import { useId } from "react";
import styles from "./ScentLoading.module.css";

// 상세 화면의 "향의 흐름"과 같은 순서. 시향지 위쪽부터 탑, 미들, 베이스가 차례로 번진다
const inks = [
  { name: "Top", shape: "M-10 30C4 8 20 34 36 14S62 12 80 26L78 84C58 104 42 78 26 98S0 92-10 88Z" },
  { name: "Middle", shape: "M-10 92C8 70 22 100 38 80S62 76 80 90L78 152C56 170 42 146 24 166S0 158-10 154Z" },
  { name: "Base", shape: "M-10 158C10 138 24 168 40 148S62 146 80 158L78 212C58 232 40 208 24 226S0 218-10 214Z" },
];

type Props = {
  /** 무엇을 불러오는지 알려 주는 한 문장 */
  label?: string;
  /** 화면 전체를 차지하는 자리에서 높이와 배경을 바꿀 때 쓴다 */
  className?: string;
};

/** 쇼핑몰 화면이 함께 쓰는 로딩 표시. 자바스크립트 없이 CSS 로만 움직인다 */
export default function ScentLoading({ label = "향을 불러오는 중이에요", className = "" }: Props) {
  const filter = `ink${useId()}`;
  return (
    <div role="status" className={`${styles.loading} ${className}`}>
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.paper}>
          {inks.map(({ name, shape }, i) => (
            <svg key={name} viewBox="0 0 64 236" className={styles.ink}>
              <filter id={`${filter}${i}`} x="-30%" y="-30%" width="160%" height="160%">
                <feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="4" seed={i + 3} result="noise" />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale="24" xChannelSelector="R" yChannelSelector="G" result="blot" />
                {/* 물감이 고인 곳과 옅은 곳을 만들고, 가장자리는 종이에 스며들게 흐린다 */}
                <feColorMatrix in="noise" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -.5" result="pool" />
                <feComposite in="blot" in2="pool" operator="in" result="grain" />
                <feGaussianBlur in="blot" stdDeviation="5" result="bleed" />
                <feMerge><feMergeNode in="bleed" /><feMergeNode in="grain" /></feMerge>
              </filter>
              <path d={shape} filter={`url(#${filter}${i})`} />
            </svg>
          ))}
        </div>
        <ol className={styles.notes}>
          {inks.map(({ name }) => <li key={name}>{name}<i /></li>)}
        </ol>
      </div>
      <p>{label}</p>
    </div>
  );
}
