/** 노션 페이지 속성 값에서 순수 값만 뽑아내는 작은 헬퍼들 */

type PropertyValue = {
  type: string;
  [key: string]: unknown;
};

type PageProperties = Record<string, PropertyValue>;

function richTextToPlain(richText: unknown): string {
  if (!Array.isArray(richText)) return "";
  return richText.map((t) => (t as { plain_text?: string }).plain_text ?? "").join("");
}

export function getTitle(props: PageProperties, key: string): string {
  const prop = props[key];
  if (!prop || prop.type !== "title") return "";
  return richTextToPlain(prop.title);
}

export function getRichText(props: PageProperties, key: string): string {
  const prop = props[key];
  if (!prop || prop.type !== "rich_text") return "";
  return richTextToPlain(prop.rich_text);
}

export function getSelect(props: PageProperties, key: string): string | null {
  const prop = props[key];
  if (!prop || prop.type !== "select") return null;
  const select = prop.select as { name: string } | null;
  return select?.name ?? null;
}

export function getMultiSelect(props: PageProperties, key: string): string[] {
  const prop = props[key];
  if (!prop || prop.type !== "multi_select") return [];
  const options = prop.multi_select as { name: string }[];
  return options.map((o) => o.name);
}

export function getDate(props: PageProperties, key: string): string | null {
  const prop = props[key];
  if (!prop || prop.type !== "date") return null;
  const date = prop.date as { start: string } | null;
  return date?.start ?? null;
}

export function getNumber(props: PageProperties, key: string): number | null {
  const prop = props[key];
  if (!prop || prop.type !== "number") return null;
  return (prop.number as number | null) ?? null;
}

export function getRelationIds(props: PageProperties, key: string): string[] {
  const prop = props[key];
  if (!prop || prop.type !== "relation") return [];
  const relations = prop.relation as { id: string }[];
  return relations.map((r) => r.id);
}

export function getUrl(props: PageProperties, key: string): string | null {
  const prop = props[key];
  if (!prop || prop.type !== "url") return null;
  return (prop.url as string | null) || null;
}
