-- 기존 상품 사진과 시향지용 투명 사진의 수명 주기를 분리한다.
ALTER TABLE public.perfumes
  ADD COLUMN IF NOT EXISTS cutout_image_url text;
