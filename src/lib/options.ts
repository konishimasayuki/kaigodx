// オーダー商品の選択肢と、金額の計算(画面・サーバーの両方で使う)
export type ProductOption = {
  key: string;
  label: string;
  hint?: string;
  kind: "select" | "number" | "text";
  optional?: boolean;
  choices?: { label: string; add?: number }[];
  unit?: string;
  min?: number;
  max?: number;
  plus?: number; // 入力した長さに足して仕上がりの長さにする
  over?: { than: number; add: number }; // 仕上がりが than を超えたら add 円
  from?: { n: number; add: number }; // n 以上なら add 円
  step?: { than: number; every: number; add: number }; // than を超えた分、every ごとに add 円
  showIf?: { key: string; value: string };
};
export type Values = Record<string, string>;

export const shownOptions = (opts: ProductOption[], v: Values) => opts.filter((o) => !o.showIf || v[o.showIf.key] === o.showIf.value);
export const initialValues = (opts: ProductOption[]): Values => Object.fromEntries(opts.map((o) => [o.key, o.kind === "select" ? (o.choices?.[0].label ?? "") : ""]));

export function quote(base: number, opts: ProductOption[], v: Values) {
  let price = base;
  const errors: Record<string, string> = {};
  const lines: { label: string; value: string; add: number }[] = [];
  for (const o of shownOptions(opts, v)) {
    const raw = (v[o.key] ?? "").normalize("NFKC").trim();
    let add = 0;
    let value = raw;
    if (!raw) {
      if (!o.optional) errors[o.key] = `${o.label}を入力してください`;
      continue;
    }
    if (o.kind === "select") {
      const c = o.choices?.find((x) => x.label === raw);
      if (!c) {
        errors[o.key] = `${o.label}を選んでください`;
        continue;
      }
      add = c.add ?? 0;
    } else if (o.kind === "number") {
      const n = Number(raw);
      if (!Number.isFinite(n) || n < (o.min ?? 0) || n > (o.max ?? 9999)) {
        errors[o.key] = `${o.min}〜${o.max}${o.unit ?? ""}の数字で入力してください`;
        continue;
      }
      const size = n + (o.plus ?? 0);
      if (o.over && size > o.over.than) add += o.over.add;
      if (o.from && size >= o.from.n) add += o.from.add;
      if (o.step && size > o.step.than) add += Math.ceil((size - o.step.than) / o.step.every) * o.step.add;
      value = `${n}${o.unit ?? ""}${o.plus ? `(仕上がり ${size}${o.unit ?? ""})` : ""}`;
    }
    price += add;
    lines.push({ label: o.label, value, add });
  }
  return { price, errors, lines, ok: Object.keys(errors).length === 0 };
}
