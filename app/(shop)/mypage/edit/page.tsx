import Link from "next/link";

export default function EditPage() {
  return (
    <main>
      <h1 className="mb-6 text-2xl font-bold">회원정보 수정</h1>

      <form className="max-w-sm space-y-4 rounded-lg border border-gray-300 bg-white p-5 text-black">
        <p>
          <label className="mt-2 w-full rounded-lg border border-gray-400 p-2">
            이름
            <input
              name="name"
              type="text"
              defaultValue="유길동"
              className="mt-2 w-full rounded-lg border border-gray-400 p-2"
            />
          </label>
        </p>

        <p>
          <label>
            연락처
            <input
              name="phone"
              type="tel"
              defaultValue="010-0000-0000"
              className="ml-3 rounded-lg border border-gray-400 p-2"
            />
          </label>
        </p>

        <p>
          <label>
            주소
            <input
              name="address"
              type="text"
              defaultValue="서울특별시"
              className="ml-3 rounded-lg border border-gray-400 p-2"
            />
          </label>
        </p>

        <button
          type="button"
          className="w-full rounded-lg bg-gray-700 p-3 font-bold text-white hover:bg-gray-600"
        >
          저장
        </button>
      </form>
    </main>
  );
}
