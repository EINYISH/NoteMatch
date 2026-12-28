// 관리자 화면 아이콘 (design/NoteMatch-Admin.html 의 선 아이콘)
const PATHS = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  perfume: "M9 3h6v4H9z M10 7v3m4-3v3 M7 10h10q2 0 2 2v7q0 2-2 2H7q-2 0-2-2v-7q0-2 2-2Z M9 14h6v3H9z",
  leaf: "M5 18C-1 5 15 6 21 3q1 19-16 15Zm-2 3 12-11",
  cart: "M4 7h16l1 14H3L4 7Z M8 9V6a4 4 0 0 1 8 0v3",
  users: "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 3a4 4 0 0 1 0 8m1 3q5 1 5 6v1",
  wallet: "M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12q0 2 2 2h15V8m0 4h-5v4h5",
  store: "M4 12v9h16v-9M2 9l3-6h14l3 6a3.33 3.33 0 0 1-6.66 0 3.34 3.34 0 0 1-6.68 0A3.33 3.33 0 0 1 2 9M9 21v-6h6v6",
  out: "M9 3H4v18h5m1-9h12m-5-5 5 5-5 5",
  prev: "m15 6-6 6 6 6",
  plus: "M12 4v16M4 12h16",
};

export type AdminIconName = keyof typeof PATHS;

export default function AdminIcon({ name, size = 19 }: { name: AdminIconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
