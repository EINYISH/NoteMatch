# PerfumeBlotter

향수 누끼와 시향지를 한 장의 Canvas에 표시한다. 컴포넌트에는 사진 주소와 향조, 노트만 전달한다. 상품 ID는 시향지에 인쇄하는 번호로 쓰인다. DB 조회와 사진 선택은 부모가 담당한다.

## 개발 화면

프로젝트 루트에서 기존 DB 환경 설정으로 `npm run dev`를 실행하고 [시향지 미리보기](http://localhost:3000/preview/blotter)를 연다. 개발 모드에서만 열리는 페이지다. 상품 상세페이지는 그대로 유지했다.

- 미리보기는 투명 배경으로 시작한다. ‘투명 배경’을 해제하면 기존 베이지색 촬영면을 볼 수 있다. 재생 막대를 움직여 장면을 멈춘 뒤 배경을 바꾸면 같은 순간을 비교할 수 있다.
- 병의 상단·중단·하단 또는 노트에 마우스를 올리면 번진다. 포인터가 떠나면 0.9초 동안 움직이며 사라진다. 클릭하면 단계가 고정되고 다음 상품에서도 같은 단계를 볼 수 있다. Esc 또는 시향지 초기화로 해제한다.
- 새 누끼는 최초 19개를 제외한 상품이며 새 향조 조합은 그 19개에 없던 조합이다. 공통 병은 사진과 무관하게 비교할 수 있도록 필로시코스 병을 사용한다.
- [서버 페이지](../../../app/preview/blotter/page.tsx)는 공개 상품의 향조·노트와 이미지 주소를 읽는다. [사진 선택 함수](photo.ts)는 `perfumes.cutout_image_url`을 우선 사용하고, 별도 누끼가 없으면 원본이 투명한 것으로 확인한 13개만 `image_url`로 표시한다. 로컬 파일 목록은 조회하지 않는다.
- 최초 등록한 Supabase Storage 사진은 101개다. 57번은 뚜껑이 제거됐고 69번은 신형 용기다. 파일이 없는 82번과 115번은 공통 병 비교에서 확인할 수 있다.

## 누끼 추가

[마이그레이션](../../../supabase/migrations/20261224090000_add_perfume_cutout_image_url.sql)은 nullable 텍스트 컬럼을 추가한다. 기존 상품 이미지와 관리자 폼은 계속 `image_url`을 쓴다.

권한이 있는 관리자가 Supabase Storage의 공개 읽기용 `perfume-cutouts` 버킷에 512 KiB 이하의 투명 WebP를 새 경로로 업로드한다. 해당 상품의 `cutout_image_url`에 만료되지 않는 공개 URL을 저장하고 개발 화면을 새로고침한다. 기존 주소를 덮어쓰지 않도록 사진 교체 시에도 새 파일 경로를 사용한다.

## 독립적으로 사용하기

```tsx
import PerfumeBlotter from "@/components/perfume/blotter/PerfumeBlotter";
import { blotterPhoto } from "@/components/perfume/blotter/photo";

<PerfumeBlotter
  id={perfume.id}
  src={blotterPhoto(perfume)}
  background="transparent"
  alt={perfume.name}
  families={perfume.scent_families}
  top={perfume.top_notes}
  middle={perfume.middle_notes}
  base={perfume.base_notes}
/>
```

가로폭에 맞춰 600 × 440 비율로 표시한다. 기본값은 마른 시향지이며 재생 막대는 `controls`로 켠다. 모션 줄이기 설정에서는 완료된 그림을 바로 보여준다.

상세페이지에서 부모 영역의 배경색이나 그라데이션을 보이려면 위 예제처럼 `background="transparent"`를 지정한다. Canvas에는 병, 시향지, 그림자와 번지는 잉크가 남는다. 속성을 생략하면 기존 `"studio"` 배경을 사용한다.

외부 버튼이 선택을 관리할 때는 `activeNote`에 `"top" | "middle" | "base" | null`을 전달하고 `onNoteSelect`에서 선택 상태를 갱신한다. 병 호버를 외부 UI에 표시하려면 `onNoteHover`를 사용한다. [미리보기 예제](../../../app/preview/blotter/Preview.tsx)를 참고한다.

## 표현과 검증

- [향조 설정](../visual/profile.ts)에서 외곽과 무늬, 움직임 여섯 값을 함께 정한다. [mapping.ts](mapping.ts)는 중복을 제외하고 움직임 값을 단순 평균한다. 정렬도가 낮은 향조의 외곽과 높은 향조의 내부 선을 사용한다. 미등록 향조만 있으면 기본 번짐을 사용한다.
- [노트 사전](../../../lib/notes/catalog.json)의 `color`와 `grain`을 사용한다. 등록된 별칭은 한 단계에서 한 번만 반영한다. [notePalette.ts](notePalette.ts)의 `notePalette({ top, middle, base })`를 쓰면 동일한 잉크에서 단계별 배경색과 밝은 색, 어두운 색을 얻는다. 노트가 전부 비어 있으면 null을 반환한다.
- [전체 상품 화면](http://localhost:3000/preview/blotter/design?scope=all&id=1)은 018 사전을 기본으로 쓴다. 기존 `palette=dictionary` 링크도 열 수 있다. 과거 38색은 커밋 `28ea0c7`의 기본 모드에서 확인할 수 있다. [검토 기록과 변경 기준](../../../docs/perfume-visual/README.md)을 참고한다.
- [paint.ts](paint.ts)는 종이와 병을 한 번 그리고 향조별 선과 원료색이 번지는 부분을 갱신한다. [병 위치 측정](../visual/bottle.ts)이 가능한 단독 투명 사진을 사용한다. 빈 노트는 선택할 수 없다.
- `node --test tests/perfume-blotter.test.mjs tests/perfume-visual.test.mjs`로 조합, 잉크, 위치 계산과 공유 설정을 확인한다. 애니메이션과 병 이미지의 조화는 미리보기에서 직접 확인한다.
