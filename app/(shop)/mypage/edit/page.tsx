import { updateProfile } from "@/lib/actions/member";
import { Suspense } from "react";
import { getMyProfile } from "@/lib/member";
async function EditForm() {
  const profile = await getMyProfile();

  if (!profile) {
    return <p>회원정보를 찾을 수 없습니다.</p>;
  }
  return (
    <main>
      <h1 className="mb-6 text-2xl font-bold">회원정보 수정</h1>

      <form
        action={updateProfile}
        className="max-w-sm space-y-4 rounded-lg border border-gray-300 bg-white p-5 text-black"
      >
        <p>
          <label className="block text-sm font-medium">
            이름
            <input
              name="name"
              type="text"
              required
              defaultValue={profile.name ?? ""}
              className="mt-2 w-full rounded-lg border border-gray-400 p-2"
            />
          </label>
        </p>

        <p>
          <label className="block text-sm font-medium">
            연락처
            <input
              name="phone"
              type="tel"
              defaultValue={profile.phone ?? ""}
              className="mt-2 w-full rounded-lg border border-gray-400 p-2"
            />
          </label>
        </p>

        <p>
          <label className="block text-sm font-medium">
            주소
            <input
              name="address"
              type="text"
              defaultValue={profile.address ?? ""}
              className="mt-2 w-full rounded-lg border border-gray-400 p-2"
            />
          </label>
        </p>

        <button
          type="submit"
          className="w-full rounded-lg bg-gray-700 p-3 font-bold text-white hover:bg-gray-600"
        >
          저장
        </button>
      </form>
    </main>
  );
}
export default function EditPage() {
  return (
    <Suspense fallback={<p>불러오는 중...</p>}>
      <EditForm />
    </Suspense>
  );
}
