"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isEmailTaken, isWithdrawn } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { hasTaste, parseTaste, type Taste } from "@/lib/taste";
import { createClient } from "../supabase/server";

// 에러 메시지를 URL에 안전하게 담아 /login으로 돌려보냅니다.
// next: 로그인하면 돌아갈 화면. 다시 시도할 때도 잊지 않도록 함께 넘깁니다.
function backWithError(text: string, next: string): never {
  const params = new URLSearchParams({ error: text });
  if (next !== "/") params.set("next", next);
  redirect(`/login?${params}`);
}

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? ""));

  // 1) 서버에서도 한 번 더 검사합니다 (브라우저 검사는 우회될 수 있음)
  if (!email || !password)
    backWithError("이메일과 비밀번호를 입력해 주세요.", next);

  const supabase = await createClient();

  // 2) Supabase에 로그인 요청
  //    성공하면 server.ts의 setAll이 토큰을 쿠키에 저장합니다.
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    // 이메일 인증을 아직 안 한 경우
    if (error.code === "email_not_confirmed") {
      backWithError("메일함에서 인증 링크를 먼저 눌러 주세요.", next);
    }
    // 계정이 없는지, 비밀번호가 틀렸는지는 일부러 구분하지 않습니다 (보안상)
    backWithError("이메일 또는 비밀번호가 올바르지 않아요.", next);
  }

  // 3) 탈퇴한 회원이면 방금 만든 로그인을 지우고 돌려보냅니다.
  if (await isWithdrawn(data.user.id)) {
    await supabase.auth.signOut();
    backWithError("탈퇴한 계정이에요. 다른 이메일로 가입해 주세요.", next);
  }

  // 4) 로그인 상태가 바뀌었으니 캐시된 화면을 새로 그리게 하고 이동합니다.
  revalidatePath("/", "layout");
  redirect(next);
}

// 로그아웃
export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

/** 이메일 중복 검사. 가입 화면의 중복 확인 버튼과 signup이 함께 씁니다. */
export async function checkEmail(input: string): Promise<{ ok: boolean; message: string }> {
  const email = String(input ?? "").trim();
  if (!email) return { ok: false, message: "이메일을 입력해 주세요." };
  try {
    return (await isEmailTaken(email))
      ? { ok: false, message: "이미 가입된 이메일이에요. 다른 이메일을 입력해 주세요." }
      : { ok: true, message: "사용할 수 있는 이메일이에요." };
  } catch (error) {
    console.error("이메일 중복 검사 실패", error);
    return { ok: false, message: "이메일을 확인하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}

/** 가입에 실패했을 때 화면에 돌려주는 값. 비밀번호는 돌려주지 않습니다. */
export type SignupState = { error: string; email: string; nickname: string; taste: Taste };

export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const passwordConfirm = String(formData.get("passwordConfirm") ?? "");
  const nickname = String(formData.get("nickname") ?? "").trim();
  const taste = parseTaste(formData);
  const fail = (error: string): SignupState => ({ error, email, nickname, taste });

  // 1) 서버에서도 한 번 더 검사합니다 (브라우저 검사는 우회될 수 있음). 취향은 선택이라 검사하지 않습니다.
  if (!email || !password || !nickname)
    return fail("이메일, 비밀번호, 닉네임을 모두 입력해 주세요.");
  if (password.length < 6) return fail("비밀번호는 6자 이상이어야 해요.");
  if (password !== passwordConfirm) return fail("비밀번호가 서로 달라요.");
  // 중복 확인 버튼을 누르지 않았거나, 누른 뒤에 다른 사람이 먼저 가입했을 수 있습니다.
  const checked = await checkEmail(email);
  if (!checked.ok) return fail(checked.message);

  const supabase = await createClient();

  // 2) 이메일·비밀번호는 auth.users로,
  //    nickname은 raw_user_meta_data에 담겨 트리거가 public.profiles로 복사합니다.
  //    취향(taste)은 복사하지 않고 계정의 user_metadata에 그대로 둡니다 (lib/taste.ts).
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: hasTaste(taste) ? { nickname, taste } : { nickname },
      // 인증 메일 링크를 누르면 돌아올 주소 (app/auth/callback/route.ts)
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  });

  if (error) return fail(error.message);

  // 3) 이메일 인증이 꺼져 있으면 가입과 동시에 세션이 생기므로 바로 이동합니다.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(hasTaste(taste) ? "/mypage/taste" : "/");
  }

  // 이메일 인증이 켜져 있으면 아직 로그인 전이므로 안내 문구를 보여줍니다.
  const message = "확인 메일을 보냈어요. 메일의 링크를 눌러 가입을 완료해 주세요.";
  redirect(`/signup?message=${encodeURIComponent(message)}`);
}
