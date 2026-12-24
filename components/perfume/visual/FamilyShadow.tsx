import { memo } from "react";
import { shadowPair, type Shadow } from "./profile";

// 560 × 520 안에서 창밖 물체의 윤곽만 그린다. 밝기와 초점은 배경 쪽 CSS가 담당한다.
function Stem({ d, width = 6 }: { d: string; width?: number }) {
  return <path d={d} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" />;
}

function Leaf({ at }: { at: string }) {
  return <path transform={at} d="M0 0 C25 -25 62 -36 113 -8 C78 -4 57 34 0 0Z" />;
}

function Bloom({ at }: { at: string }) {
  return (
    <g transform={at}>
      {[0, 76, 143, 213, 284].map((a) => (
        <path key={a} transform={`rotate(${a})`}
          d="M0 4 C-6 -13 -31 -47 -19 -65 Q-10 -76 0 -72 C28 -75 30 -42 0 4Z" />
      ))}
    </g>
  );
}

function Blossom() {
  return (
    <>
      <Stem d="M-24 13 Q120 53 250 67 T414 105 M96 42 Q173 74 200 153 M292 73 Q324 62 351 28" />
      <Leaf at="translate(123 48) rotate(-20) scale(.94)" />
      <Leaf at="translate(221 65) rotate(30) scale(1.26 .92)" />
      <Leaf at="translate(156 81) rotate(75) scale(.82)" />
      <Bloom at="translate(413 111) rotate(21) scale(1.07 .94)" />
      <Bloom at="translate(214 163) rotate(-7) scale(.79 .68)" />
      <Bloom at="translate(337 18) rotate(36) scale(.45)" />
    </>
  );
}

function Cedar() {
  return (
    <>
      <Stem d="M-30 0 C148 72 239 48 438 146" width={10} />
      {[[74, 30, 53, 1.18], [155, 52, -23, 1.02], [185, 61, 57, .99],
        [282, 88, 45, .86], [301, 93, -15, .99], [369, 119, 19, .93]].map(([x,y,r,s]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
          <Stem d="M0 0 Q65 -9 143 1" />
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} transform={`translate(${i * 22} -3) scale(${1 - i * .085})`}
              d="M0 3 Q-3 -22 42 -48 Q17 -17 13 1 Q34 19 39 52 Q25 32 0 3Z" />
          ))}
        </g>
      ))}
    </>
  );
}

function Fern() {
  return (
    <g transform="translate(0 16)">
      <Stem d="M-20 4 Q278 0 467 169" />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 82 + i * 39;
        const y = .00073 * x * x;
        const scale = 1.26 - .084 * i;
        return (
          <g key={x} transform={`translate(${x} ${y}) rotate(${i * 3.4 + 6}) scale(${scale})`}>
            <Leaf at="rotate(60) scale(1 .60)" />
            <Leaf at="translate(12 2) rotate(-47) scale(.91 .52)" />
          </g>
        );
      })}
      <Leaf at="translate(412 124) rotate(42) scale(.92 .63)" />
    </g>
  );
}

function Berries() {
  return (
    <>
      <Stem d="M-10 15 Q113 62 279 45 Q349 42 445 113 M202 48 Q206 115 169 158 M202 49 Q215 112 253 141 M355 61 L339 119 M355 61 Q360 113 397 146" />
      <Leaf at="translate(121 45) rotate(51) scale(1.09 1.23)" />
      <Leaf at="translate(203 48) rotate(-18) scale(1.13)" />
      <Leaf at="translate(335 56) rotate(151) scale(.74)" />
      <Leaf at="translate(386 78) rotate(25) scale(1.21 .99)" />
      <circle cx="164" cy="173" r="35" />
      <circle cx="255" cy="151" r="32" />
      <circle cx="338" cy="133" r="23" />
      <circle cx="401" cy="160" r="27" />
    </>
  );
}

function Lemon() {
  return (
    <>
      <Stem d="M-18 12 Q142 74 377 62 L462 96 M182 47 Q207 78 207 109 M370 60 L364 95" />
      <Leaf at="translate(129 43) rotate(72) scale(1.19 .86)" />
      <Leaf at="translate(191 53) rotate(18) scale(1.08 .89)" />
      <Leaf at="translate(245 61) rotate(-23) scale(1.3 .78)" />
      <Leaf at="translate(382 62) rotate(31) scale(1.28 .95)" />
      <Leaf at="translate(398 71) rotate(-5) scale(.88 .78)" />
      {["translate(207 98) rotate(-31)", "translate(365 85) rotate(22) scale(.78)"].map((at) => (
        <path key={at} transform={at}
          d="M-7 0 Q0 -12 8 0 C49 6 58 74 12 103 Q2 120 -9 106 C-49 91 -61 20 -7 0Z" />
      ))}
    </>
  );
}

function Vanilla() {
  return (
    <>
      <Stem d="M-32 42 Q77 94 163 57 T328 55 Q378 93 458 56" width={8} />
      <Leaf at="translate(101 73) rotate(31) scale(1.02 .84)" />
      <Leaf at="translate(283 41) rotate(163) scale(1.03 .76)" />
      <Leaf at="translate(364 71) rotate(-31) scale(1.16 .82)" />
      <g transform="translate(308 53) rotate(-17)">
        {[0, 74, 139, 221, 284].map((a) => (
          <Leaf key={a} at={`rotate(${a}) scale(.68 .89)`} />
        ))}
      </g>
      <g transform="translate(203 43)">
        {[12, -11, -31].map((a) => (
          <path key={a} transform={`rotate(${a}) scale(1 ${1 + a * .006})`}
            d="M0 0 C-11 37 -18 124 21 176 Q34 193 34 172 C9 105 16 60 5 0Z" />
        ))}
      </g>
      <path d="M390 70 C413 82 437 142 506 144 Q526 160 495 162 Q409 158 390 70" />
    </>
  );
}

function Silk() {
  return (
    <>
      <path opacity=".66" d="M-15 -110 C122 218 305 -46 557 119 C336 20 142 266 -15 24Z" />
      <path d="M-20 47 C139 257 293 38 482 157 C307 100 173 287 -20 99Z" />
      <path opacity=".48" d="M60 164 Q191 211 302 157 T526 213 Q421 132 315 178 T60 164Z" />
    </>
  );
}

const motifs = {
  blossom: Blossom, cedar: Cedar, fern: Fern, berries: Berries, lemon: Lemon, vanilla: Vanilla, silk: Silk,
} satisfies Record<Shadow, React.ComponentType>;

type Props = { families: string[]; className: string; lowerClassName: string };

export default memo(function FamilyShadow({ families, className, lowerClassName }: Props) {
  const pair = shadowPair(families);
  if (!pair) return null;
  const Main = motifs[pair.main], Side = motifs[pair.side];
  return (
    <>
      <svg className={className} viewBox="0 0 560 520" fill="currentColor" aria-hidden="true"
        data-shadow={pair.main} data-side={pair.side}>
        <g transform="translate(18 26)"><Main /></g>
        <g transform="translate(43 8) rotate(53) scale(.88)" opacity=".89"><Side /></g>
      </svg>
      <svg className={lowerClassName} viewBox="0 0 560 520" fill="currentColor" aria-hidden="true">
        <g transform="translate(2 85) rotate(16) scale(1.13)"><Side /></g>
      </svg>
    </>
  );
});
