// 향 취향을 고르는 칸. 가입 화면과 마이페이지의 내 취향이 함께 쓴다
import { PRICE_RANGES, type Taste } from "@/lib/taste";
import { SCENT_FAMILIES, SEASONS } from "@/lib/validators";
import styles from "./TasteFields.module.css";

function Choices({ type, name, legend, hint, options, picked }: {
  type: "checkbox" | "radio";
  name: string;
  legend: string;
  hint?: string;
  options: { value: string; label: string }[];
  picked: string[];
}) {
  return (
    <fieldset className={styles.group}>
      <legend>
        {legend}
        {hint && <span>{hint}</span>}
      </legend>
      <div className={styles.chips}>
        {options.map(({ value, label }) => (
          <label key={label}>
            <input type={type} name={name} value={value} defaultChecked={picked.includes(value)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const same = (values: string[]) => values.map((value) => ({ value, label: value }));

export default function TasteFields({ taste }: { taste: Taste }) {
  return (
    <>
      <Choices
        type="checkbox"
        name="scents"
        legend="좋아하는 향"
        hint="여러 개 선택 가능"
        options={same(SCENT_FAMILIES)}
        picked={taste.scents}
      />
      <Choices
        type="checkbox"
        name="seasons"
        legend="향수를 쓰고 싶은 계절"
        hint="여러 개 선택 가능"
        options={same(SEASONS)}
        picked={taste.seasons}
      />
      <Choices
        type="radio"
        name="price"
        legend="원하는 가격대"
        options={[{ value: "", label: "상관없음" }, ...same(PRICE_RANGES)]}
        picked={[taste.price ?? ""]}
      />
    </>
  );
}
