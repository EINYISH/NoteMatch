// 관리자 로딩 화면: 불러온 뒤와 같은 자리에 회색 칸을 먼저 놓는다
import type { CSSProperties, ReactNode } from "react";
import styles from "./Admin.module.css";

const list = (length: number) => Array.from({ length }, (_, i) => i);
/** 줄마다 길이를 조금씩 달리해 글자가 놓인 것처럼 보이게 한다 */
const WIDTHS = ["60%", "80%", "50%", "72%"];

function Bar({ width, height = 14 }: { width: CSSProperties["width"]; height?: number }) {
  return <span className={styles.bar} style={{ width, height, maxWidth: "100%" }} />;
}

function Loading({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={styles.column}>{children}</div>
    </div>
  );
}

function Table({ columns, rows }: { columns: number; rows: number }) {
  return (
    <div>
      {list(rows + 1).map((row) => (
        <div key={row} className={styles.waitRow}>
          {list(columns).map((i) => (
            <span key={i}>
              <span className={`${styles.bar} ${styles.wait}`} style={{ width: row ? WIDTHS[(row + i) % 4] : 44, height: row ? 14 : 10 }} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function Box({ rows }: { rows: number }) {
  return (
    <div className={`${styles.panel} ${styles.pad}`}>
      <div className={`${styles.column} ${styles.wait}`}>
        <Bar width={90} height={20} />
        {list(rows).map((i) => (
          <div key={i} className={styles.info}>
            <Bar width={48} />
            <Bar width={WIDTHS[i % 4]} />
          </div>
        ))}
      </div>
    </div>
  );
}

type ListProps = {
  label: string;
  columns: number;
  /** 검색 칸이 있는 화면 */
  search?: boolean;
  /** 상태 버튼 개수 */
  filters?: number;
};

/** 상품, 노트, 주문, 회원 목록 */
export function ListSkeleton({ label, columns, search, filters = 0 }: ListProps) {
  return (
    <Loading label={label}>
      <div className={styles.panel}>
        <div className={styles.toolbar}>
          {search && (
            <div className={styles.search}>
              <span className={styles.waitField} style={{ flex: 1 }} />
              <Bar width={54} height={40} />
            </div>
          )}
          {filters > 0 && (
            <div className={styles.filters}>
              {list(filters).map((i) => <Bar key={i} width={68} height={34} />)}
            </div>
          )}
        </div>
        <Table columns={columns} rows={8} />
      </div>
    </Loading>
  );
}

/** 회원 상세: 정보 상자와 주문 표 */
export function MemberSkeleton() {
  return (
    <Loading label="회원 정보를 불러오는 중입니다.">
      <Box rows={7} />
      <div className={styles.panel}>
        <div className={styles.blockhead}><Bar width={150} height={24} /></div>
        <Table columns={5} rows={3} />
      </div>
    </Loading>
  );
}

/** 주문 상세: 상태, 상품 표, 결제와 배송 상자 */
export function OrderSkeleton() {
  return (
    <Loading label="주문을 불러오는 중입니다.">
      <Box rows={2} />
      <div className={styles.panel}>
        <div className={styles.blockhead}><Bar width={90} height={24} /></div>
        <Table columns={4} rows={2} />
      </div>
      <div className={styles.two}>
        <Box rows={4} />
        <Box rows={4} />
      </div>
    </Loading>
  );
}

/** 상품 등록, 수정: 왼쪽 입력 칸, 오른쪽 이미지 */
export function FormSkeleton({ label }: { label: string }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={styles.edit}>
        <div className={styles.column}>
          {list(2).map((section) => (
            <div key={section} className={`${styles.panel} ${styles.pad} ${styles.section}`}>
              <Bar width={90} height={22} />
              <div className={styles.two}>
                {list(4).map((i) => (
                  <div key={i}>
                    <Bar width={64} height={12} />
                    <div className={styles.waitField} style={{ marginTop: 8 }} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className={`${styles.panel} ${styles.pad} ${styles.section}`}>
          <Bar width={60} height={22} />
          <span className={`${styles.bar} ${styles.wait}`} style={{ height: 275 }} />
          <div className={styles.waitField} />
        </div>
      </div>
    </div>
  );
}

/** 권한을 확인하는 동안 보이는 관리자 화면 틀. 확인 전이므로 메뉴 이름과 데이터는 보여 주지 않는다 */
export function ConsoleSkeleton() {
  return (
    <div className={styles.console}>
      <div className={styles.side}>
        <div className={styles.sideInner}>
          <div className={styles.logo}>NoteMatch<span>관리자</span></div>
          <div aria-hidden="true" className={`${styles.menu} ${styles.wait}`}>
            {list(5).map((i) => (
              <div key={i} className={styles.item}><Bar width={96} /></div>
            ))}
          </div>
        </div>
      </div>
      <main className={styles.main}>
        <div className={styles.body}>
          <div className={styles.head}>
            <p role="status" className={styles.muted}>권한을 확인하는 중입니다.</p>
          </div>
          <div aria-hidden="true" className={styles.panel}>
            <div className={styles.toolbar}><span className={styles.waitField} style={{ width: 260 }} /></div>
            <Table columns={5} rows={8} />
          </div>
        </div>
      </main>
    </div>
  );
}
