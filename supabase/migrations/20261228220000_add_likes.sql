-- 좋아요: 회원이 하트를 누른 향수. 새 표만 만들고 기존 표와 데이터는 바꾸지 않는다.
-- 회원이나 향수가 지워지면 좋아요도 함께 지워진다. 같은 향수는 한 번만 저장된다.
BEGIN;

CREATE TABLE IF NOT EXISTS public.likes (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  perfume_id integer NOT NULL REFERENCES public.perfumes(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, perfume_id)
);

-- 향수를 지울 때 그 향수의 좋아요를 빨리 찾는다
CREATE INDEX IF NOT EXISTS likes_perfume_id_idx ON public.likes (perfume_id);

-- 다른 표와 같이 브라우저에서 직접 읽고 쓰지 못하게 막는다. 서버(lib/likes.ts)만 쓴다.
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;

COMMIT;
