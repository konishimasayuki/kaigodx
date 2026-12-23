"use client";

import { useState } from "react";
import { Card, Field, Button, inputCls, api } from "@/components/ui";

export default function LoginForm({ username: initialUser }: { username: string }) {
  const [current, setCurrent] = useState("");
  const [username, setUsername] = useState(initialUser);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setMsg(null);
    if (password.length < 8) return setMsg({ ok: false, text: "新しいパスワードは8文字以上にしてください" });
    if (password !== confirm) return setMsg({ ok: false, text: "確認用のパスワードが一致しません" });
    const r = await api("/api/auth/password", "POST", { current, username, password });
    if (r.ok) {
      setCurrent("");
      setPassword("");
      setConfirm("");
      setMsg({ ok: true, text: "変更しました。ほかの端末はログアウトになります" });
    } else setMsg({ ok: false, text: r.message || "変更できませんでした" });
  }

  return (
    <Card className="p-5 max-w-lg">
      <h2 className="text-sm font-bold text-slate-700 mb-4">ログインID・パスワードの変更</h2>
      <div className="space-y-3">
        <Field label="今のパスワード">
          <input type="password" className={inputCls} value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label="ユーザーID">
          <input className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} />
        </Field>
        <Field label="新しいパスワード" hint="8文字以上。ほかで使っていないものにしてください">
          <input type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label="新しいパスワード(確認)">
          <input type="password" className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
      </div>
      <div className="flex items-center justify-end gap-3 mt-5">
        {msg && <span className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</span>}
        <Button onClick={save}>変更する</Button>
      </div>
    </Card>
  );
}
