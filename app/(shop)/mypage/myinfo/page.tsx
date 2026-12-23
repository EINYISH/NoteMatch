import { Suspense } from "react";
import { getMyProfile } from "@/lib/member";
import MyInfoClient from "./MyInfoClient";

async function ProfileContent() {
  const profile = await getMyProfile();

  if (!profile) {
    return <p>회원정보를 찾을 수 없습니다.</p>;
  }

  return (
    <MyInfoClient
      profile={{
        email: profile.email,
        name: profile.name,
        phone: profile.phone,
        address: profile.address,
      }}
    />
  );
}

export default function MyInfoPage() {
  return (
    <Suspense fallback={<p>회원정보를 불러오는 중...</p>}>
      <ProfileContent />
    </Suspense>
  );
}
