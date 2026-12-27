# PerfumeVisual

향수 사진과 병 위의 노트 효과만 렌더링한다. 배경, 그림자, 노트 버튼, 품절 배지, 상품 정보와 페이지 이동은 부모가 관리한다. DB를 직접 조회하지 않는다.

## 상세 화면에서 사용하기

부모가 크기를 정한 영역에 넣는다. 아래 예시의 `activeNote`에는 부모의 노트 버튼이 선택한 `"top" | "middle" | "base" | null` 값을 전달한다. 시안의 버튼 번호를 그대로 사용한다면 `(["top", "middle", "base"] as const)[selected] ?? null`로 변환한다.

```tsx
import PerfumeVisual from "@/components/perfume/visual/PerfumeVisual";

<div style={{ width: "100%", height: "clamp(280px, 60svh, 650px)" }}>
  <PerfumeVisual
    src={perfume.image_url}
    alt={`${perfume.brand_name} ${perfume.name}`}
    families={perfume.scent_families}
    top={perfume.top_notes}
    middle={perfume.middle_notes}
    base={perfume.base_notes}
    activeNote={activeNote}
  />
</div>
```

- `activeNote`를 생략하거나 `null`을 전달하면 처음에는 사진만 보인다. 병 몸통을 가리키거나 터치하는 동안 해당 구역의 노트를 우선 표시한다. 손을 떼면 이전 효과가 0.9초 동안 움직이며 흐려지고 외부 선택으로 돌아간다. 사라지기 전에 같은 노트로 돌아오면 흐름이 이어진다. 빈 단계에는 효과가 없다.
- 외부 버튼에서 키보드나 터치로 노트를 선택하고 해제할 수 있게 한다. 모션 줄이기 설정에서는 선택한 효과를 정지 화면으로 보여준다.
- 부모가 높이를 지정하지 않으면 기본 비율은 1:1이다. `className`으로 래퍼를 꾸미고 `sizes`로 이미지 표시 폭을 지정할 수 있다. 이미지가 없으면 아무것도 렌더링하지 않는다.

## 표현 규칙과 한계

- `profile.ts`에서 향조별 크기, 둥글기, 정렬도, 선명도, 속도, 지연값을 정한다. 중복을 제외하고 등록된 향조를 단순 평균한다. 각 단계에서 [공용 노트 사전](../../../lib/notes/catalog.json)에 등록된 원료의 색과 질감을 같은 비중으로 평균한다. 같은 대표명의 별칭은 한 번만 계산한다. 모두 미등록이면 중립값을 쓴다. 이 수치는 시각화용 가정값이다.
- `bottle.ts`는 투명도 또는 밝기 차이로 병을 추정한다. 병 전체 높이의 24~98%를 세 구역으로 나눈다. 배경이 복잡하거나 병이 여러 개면 위치가 어긋날 수 있다. 영역을 찾지 못하면 사진만 보인다. 원본에 인쇄된 배경은 제거하지 않으므로 투명한 단독 사진을 권장한다.
- `render.ts`는 활성 구역에만 Canvas 효과를 그린다. 탭이 숨겨지거나 효과가 화면을 벗어나면 재생을 멈춘다.

`node --test tests/perfume-visual.test.mjs`로 향조와 노트 매칭, 위치 추정, 프레임 변화를 확인한다.
