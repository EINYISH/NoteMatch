// 6.1 공통 푸터: 서비스 이름 · 한 줄 소개 · 저작권
export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-gray-300 bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-10 py-8 text-sm text-gray-600">
        <p className="text-base font-bold text-gray-900">NoteMatch</p>
        <p>향수 노트 매칭 &amp; 듀프 찾기 쇼핑몰</p>
        <p>&copy; {year} NoteMatch. All rights reserved.</p>
      </div>
    </footer>
  );
}
