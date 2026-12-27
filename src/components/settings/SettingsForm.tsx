"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Field, Button, inputCls, api } from "@/components/ui";

export type FieldDef = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "select" | "color" | "checkbox";
  options?: { value: string | number; label: string }[];
  hint?: string;
  placeholder?: string;
  wide?: boolean;
};

type Props = {
  section: "shop" | "company" | "docs" | "accounting";
  title: string;
  fields: FieldDef[];
  initial: Record<string, unknown>;
};

export default function SettingsForm({ section, title, fields, initial }: Props) {
  const router = useRouter();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, initial[f.key] as string | number | boolean])));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (k: string, v: string | number | boolean) => setValues((s) => ({ ...s, [k]: v }));

  async function save() {
    setSaving(true);
    setMsg(null);
    const r = await api("/api/settings", "PUT", {
      // この画面の項目だけを送る(ほかの設定を古い値で上書きしないため)
      [section]: Object.fromEntries(fields.map((f) => [f.key, values[f.key]])),
    });
    setSaving(false);
    setMsg(r.ok ? { ok: true, text: "保存しました" } : { ok: false, text: r.message || "保存できませんでした" });
    router.refresh();
  }

  return (
    <Card className="p-5 mb-6">
      <h2 className="text-sm font-bold text-slate-700 mb-4">{title}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((f) => {
          const v = values[f.key];
          const cls = f.wide || f.type === "textarea" ? "md:col-span-2" : "";
          if (f.type === "checkbox")
            return (
              <label key={f.key} className={`flex items-start gap-2 ${cls}`}>
                <input type="checkbox" className="mt-1 h-4 w-4" checked={Boolean(v)} onChange={(e) => set(f.key, e.target.checked)} />
                <span>
                  <span className="block text-sm text-slate-700">{f.label}</span>
                  {f.hint && <span className="block text-[11px] text-slate-400">{f.hint}</span>}
                </span>
              </label>
            );
          return (
            <Field key={f.key} label={f.label} hint={f.hint} className={cls}>
              {f.type === "textarea" ? (
                <textarea className={inputCls} rows={3} value={String(v ?? "")} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
              ) : f.type === "select" ? (
                <select
                  className={inputCls}
                  value={String(v)}
                  onChange={(e) => {
                    const opt = f.options?.find((o) => String(o.value) === e.target.value);
                    set(f.key, opt ? opt.value : e.target.value);
                  }}
                >
                  {f.options?.map((o) => (
                    <option key={String(o.value)} value={String(o.value)}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.type === "color" ? (
                <div className="flex items-center gap-2">
                  <input type="color" className="h-9 w-14 rounded border border-slate-300" value={String(v)} onChange={(e) => set(f.key, e.target.value)} />
                  <span className="text-sm text-slate-500">{String(v)}</span>
                </div>
              ) : (
                <input
                  type={f.type === "number" ? "number" : "text"}
                  className={inputCls}
                  value={String(v ?? "")}
                  placeholder={f.placeholder}
                  onChange={(e) => set(f.key, f.type === "number" ? Number(e.target.value) : e.target.value)}
                />
              )}
            </Field>
          );
        })}
      </div>
      <div className="flex items-center justify-end gap-3 mt-5">
        {msg && <span className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</span>}
        <Button onClick={save} disabled={saving}>
          {saving ? "保存中..." : "保存"}
        </Button>
      </div>
    </Card>
  );
}
