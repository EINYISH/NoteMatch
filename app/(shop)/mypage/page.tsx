<<<<<<< HEAD
// 마이페이지
import { redirect } from "next/navigation";

export default function Mypage() {
  redirect("/mypage/myinfo");
=======
// 5.1 회원정보 조회

export default function Page() {
  return (
    <div className="mx-auto max-w-[1200px] px-10 py-10">
      <h1 className="text-2xl font-bold">5.1 회원정보 조회</h1>
      <p className="mt-2 text-gray-600">아직 만들지 않은 화면이에요.</p>
    </div>
  );
>>>>>>> 34a0ca5abe57a009a4d8cd29d8235664d63f242f
}
