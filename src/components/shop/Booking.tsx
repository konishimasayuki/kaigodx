"use client";

import { useState } from "react";
import { useReady } from "./cart";

const TIMES = ["10:00", "10:30", "11:00", "13:00", "13:30", "14:00", "14:30", "15:00"];
const TOPICS = ["食事・飲みこみ", "入浴・着替え", "移動・車いす", "睡眠・トイレ", "用品の選び方", "その他"];
const W = "日月火水木金土";

// 相談予約(サンプル)。明日から平日10日分を候補に出す
export default function Booking({ today }: { today: string }) {
  const ready = useReady();
  const days: { v: string; label: string }[] = [];
  for (let i = 1; days.length < 10; i++) {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const w = d.getUTCDay();
    if (w && w < 6) days.push({ v: d.toISOString().slice(0, 10), label: `${d.getUTCMonth() + 1}月${d.getUTCDate()}日(${W[w]})` });
  }
  const [day, setDay] = useState(days[0].v);
  const [time, setTime] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const label = days.find((d) => d.v === day)!.label;
  if (done)
    return (
      <div className="sh-done" role="status">
        <h3>
          {label} {time} からのご相談
        </h3>
        <p>開店後は、このあとカードで2,000円をお支払いいただくと予約が確定し、ビデオ通話のURLをメールでお送りします。</p>
        <p>今はサンプルのため、予約は入っていません。入力した内容は、どこにも送られていません。</p>
        <button type="button" className="sh-btn" onClick={() => setDone(false)}>
          日時を選び直す
        </button>
      </div>
    );
  return (
    <form
      className="sh-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!time) return setErr("ご希望の時間を選んでください");
        setErr("");
        setDone(true);
      }}
    >
      <fieldset disabled={!ready}>
        <label>
          希望日
          <select value={day} onChange={(e) => setDay(e.target.value)}>
            {days.map((d) => (
              <option key={d.v} value={d.v}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <div role="group" aria-label="時間" className="sh-times">
          <span>時間</span>
          {TIMES.map((t) => (
            <button type="button" key={t} aria-pressed={time === t} onClick={() => setTime(t)}>
              {t}
            </button>
          ))}
        </div>
        <label>
          相談したいこと
          <select>
            {TOPICS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          お名前
          <input required autoComplete="name" />
        </label>
        <label>
          メールアドレス
          <input required type="email" autoComplete="email" />
        </label>
        {err && (
          <p role="alert" className="sh-err">
            {err}
          </p>
        )}
        <button className="sh-btn wide">この日時で予約へ進む</button>
        <p className="sh-note">サンプルのため、予約は確定しません。入力内容は送信も保存もされません。</p>
      </fieldset>
    </form>
  );
}
