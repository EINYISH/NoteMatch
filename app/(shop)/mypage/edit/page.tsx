import ScentLoading from "@/components/ui/ScentLoading";
import shop from "@/components/ui/Shop.module.css";
import { updateProfile } from "@/lib/actions/member";
import { Suspense } from "react";
import { getMyProfile } from "@/lib/member";
import styles from "../mypage.module.css";

async function EditForm() {
  const profile = await getMyProfile();

  if (!profile) {
    return <p>회원정보를 찾을 수 없습니다.</p>;
  }
  return (
    <section>
      <h2 className={`${shop.subtitle} ${styles.heading}`}>회원정보 수정</h2>

      <form
        action={updateProfile}
        className={`${shop.form} ${styles.form}`}
      >
        <p>
          <label className={shop.field}>
            이름
            <input
              name="name"
              type="text"
              required
              defaultValue={profile.name ?? ""}
            />
          </label>
        </p>

        <p>
          <label className={shop.field}>
            연락처
            <input
              name="phone"
              type="tel"
              defaultValue={profile.phone ?? ""}
            />
          </label>
        </p>

        <p>
          <label className={shop.field}>
            주소
            <input
              name="address"
              type="text"
              defaultValue={profile.address ?? ""}
            />
          </label>
        </p>

        <button
          type="submit"
          className={shop.primary}
        >
          저장
        </button>
      </form>
    </section>
  );
}
export default function EditPage() {
  return (
    <Suspense fallback={<ScentLoading label="회원정보를 불러오는 중이에요" />}>
      <EditForm />
    </Suspense>
  );
}
