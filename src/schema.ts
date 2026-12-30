/**
 * 資料集 schema 解析。GET /api/v1/datasets/{slug} 回傳的 schema 位於
 * `meta.schema`（陣列，每欄含 name/type/description/alias/filter/multi/reference/children），
 * 授權引用文字在頂層 `citation`（後端從 meta.license 搬出），來源在 `meta.sources`。
 */

export interface SchemaColumn {
  name: string;
  type?: string;
  description?: string;
  alias?: string;
  filter?: boolean;
  multi?: boolean;
  reference?: string;
  children?: SchemaColumn[];
  [k: string]: unknown;
}

export interface DatasetDetail {
  slug: string;
  title?: string;
  description?: string;
  type?: string;
  access_level?: string;
  dataset_role?: unknown;
  tags?: unknown;
  warnings?: unknown;
  topic_slugs?: unknown;
  meta?: Record<string, unknown> & { schema?: unknown; sources?: unknown; update_frequency?: unknown };
  last_updated_at?: string;
  citation?: string;
  skill_md_url?: string;
}

export function getSchema(detail: DatasetDetail | null | undefined): SchemaColumn[] {
  const raw = detail?.meta?.schema;
  if (!Array.isArray(raw)) return [];
  return raw.filter((c): c is SchemaColumn => !!c && typeof c === "object" && typeof (c as SchemaColumn).name === "string");
}

export interface UpdateTime {
  /** API 回應中的欄位路徑 */
  field: string;
  kind: string;
  value: string;
}

const TINYDB_TIME_KINDS: Record<string, string> = {
  tinydb_last_updated_at: "平台自動同步時間",
  tinydb_data_updated_at: "平台資料異動時間",
};

/** 平台提供的各種時間，保留原字串並標示種類；其他 `tinydb_*_at` 一併列出，但不猜測其意義。 */
export function updateTimes(detail: DatasetDetail): UpdateTime[] {
  const times: UpdateTime[] = [];
  const add = (field: string, kind: string, value: unknown) => {
    if (typeof value === "string" && value.trim()) times.push({ field, kind, value });
  };
  add("last_updated_at", "平台後台手動維護的更新時間", detail.last_updated_at);
  const meta = detail.meta ?? {};
  const others = Object.keys(meta).filter((k) => /^tinydb_.+_at$/.test(k) && !Object.hasOwn(TINYDB_TIME_KINDS, k));
  for (const key of [...Object.keys(TINYDB_TIME_KINDS), ...others]) {
    add(`meta.${key}`, TINYDB_TIME_KINDS[key] ?? "平台時間（種類未說明）", meta[key]);
  }
  return times;
}

export const UPDATE_TIMES_NOTE =
  "以上是歐噴平台記錄的時間，不是原始機關的發布日。last_updated_at 由平台手動維護；沒有列出的時間表示 API 未提供，不代表同步失敗。";

export interface SchemaIndex {
  columns: SchemaColumn[];
  names: Set<string>;
  /** object 欄位中 filter:true 的子欄位，例如「董監事.姓名」 */
  subFilterKeys: Set<string>;
  typeOf: Map<string, string>;
}

export function indexSchema(columns: SchemaColumn[]): SchemaIndex {
  const names = new Set<string>();
  const subFilterKeys = new Set<string>();
  const typeOf = new Map<string, string>();
  for (const c of columns) {
    names.add(c.name);
    typeOf.set(c.name, c.type ?? "keyword");
    if (c.type === "object" && Array.isArray(c.children)) {
      for (const ch of c.children) {
        if (ch && typeof ch.name === "string" && ch.filter) {
          subFilterKeys.add(`${c.name}.${ch.name}`);
          typeOf.set(`${c.name}.${ch.name}`, ch.type ?? "keyword");
        }
      }
    }
  }
  return { columns, names, subFilterKeys, typeOf };
}

/** 給模型看的精簡 schema（保留所有欄位，不刪欄位） */
export function describeSchema(columns: SchemaColumn[]): unknown[] {
  return columns.map((c) => {
    const out: Record<string, unknown> = { name: c.name, type: c.type ?? "keyword" };
    if (c.description) out.description = c.description;
    if (c.filter) out.filter = true;
    if (c.multi) out.multi = true;
    if (c.alias) out.alias = c.alias;
    if (c.reference) out.reference = c.reference;
    if (Array.isArray(c.children) && c.children.length) out.children = describeSchema(c.children);
    return out;
  });
}

export function queryHints(idx: SchemaIndex): Record<string, string[]> {
  const exact: string[] = [];
  const numberOrDate: string[] = [];
  const text: string[] = [];
  const groupable: string[] = [];
  for (const c of idx.columns) {
    const t = c.type ?? "keyword";
    if (t === "text") text.push(c.name);
    else if (t !== "object") exact.push(c.name);
    if (["number", "integer", "long", "float", "double", "date", "datetime"].includes(t)) numberOrDate.push(c.name);
    if (c.filter && t !== "text") groupable.push(c.name);
  }
  return {
    exact_filter_fields: exact,
    object_sub_filter_fields: [...idx.subFilterKeys],
    range_candidate_fields: numberOrDate,
    text_search_fields: text,
    group_by_candidates: [...groupable, ...idx.subFilterKeys],
  };
}

export function listForMessage(items: Iterable<string>, max = 60): string {
  const arr = [...items];
  const shown = arr.slice(0, max).join("、");
  return arr.length > max ? `${shown}…（共 ${arr.length} 個）` : shown;
}
