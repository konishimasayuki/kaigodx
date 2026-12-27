import type { ReactNode } from "react";

// 商品のイメージイラスト(写真が用意できるまでの仮)。IDで選び、なければカテゴリの絵、それもなければ箱
const O = { stroke: "#3B3A4A", strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const ART: Record<string, ReactNode> = {
  p1: (
    <g {...O}>
      <path d="M42 18c-10 6-20 22-20 44v32c0 8 6 12 13 12h50c7 0 13-4 13-12V62c0-22-10-38-20-44-1 13-8 20-18 20s-17-7-18-20z" fill="#FF8A80" />
      <path d="M24 78h72v16c0 8-6 12-13 12H37c-7 0-13-4-13-12z" fill="#FFB3AB" />
      <circle cx="60" cy="58" r="9" fill="#FFC234" />
      <path d="M56 60q4 4 8 0" fill="none" strokeWidth="2" />
    </g>
  ),
  p2: (
    <g {...O}>
      <ellipse cx="60" cy="82" rx="50" ry="22" fill="#7DD3C0" />
      <path d="M22 84h.1M36 94h.1M60 98h.1M84 94h.1M98 84h.1" strokeWidth="5" stroke="#fff" />
      <path d="M30 52h60c0 20-12 30-30 30S30 72 30 52z" fill="#fff" />
      <ellipse cx="60" cy="52" rx="30" ry="8" fill="#FFE08A" />
    </g>
  ),
  p3: (
    <g {...O}>
      <path d="M32 22h52l4 80c0 4-3 6-6 6H34c-3 0-6-2-6-6z" fill="#fff" />
      <path d="M32 22h52l1 14H31z" fill="#3A7BC8" />
      <path d="M58 52c10 12 14 18 14 25a14 14 0 0 1-28 0c0-7 4-13 14-25z" fill="#9CCBF2" />
      <path d="M84 74l22-14" strokeWidth="6" stroke="#FFC234" />
      <ellipse cx="84" cy="78" rx="12" ry="9" fill="#FFE08A" transform="rotate(-30 84 78)" />
    </g>
  ),
  p4: (
    <g {...O}>
      <path d="M22 98L52 68" strokeWidth="5" />
      <circle cx="18" cy="102" r="8" fill="#FFC234" />
      <path d="M52 68L98 22" strokeWidth="22" stroke="#7DD3C0" />
      <path d="M56 54l12 12M66 44l12 12M76 34l12 12M86 24l12 12" strokeWidth="2.5" stroke="#23917A" />
      <path d="M52 68L98 22" strokeWidth="3" />
    </g>
  ),
  p5: (
    <g {...O}>
      <path d="M36 84V46a24 24 0 0 1 48 0v8c4-8 18-8 18 4 0 10-10 18-18 24v2z" fill="#FFC234" />
      <rect x="32" y="84" width="56" height="20" rx="6" fill="#fff" />
      <path d="M52 48h.1M68 48h.1" strokeWidth="6" />
      <path d="M54 60q6 6 12 0" fill="none" />
    </g>
  ),
  p6: (
    <g {...O}>
      <path d="M44 34V22a16 12 0 0 1 32 0v12" fill="none" strokeWidth="5" />
      <rect x="22" y="32" width="76" height="74" rx="14" fill="#3A7BC8" />
      <g stroke="#fff" strokeWidth="5" fill="none">
        <circle cx="55" cy="46" r="3" fill="#fff" />
        <path d="M55 56v18h18l8 16M56 64h14" />
        <path d="M48 70a15 15 0 1 0 20 20" />
      </g>
    </g>
  ),
  p7: (
    <g {...O}>
      <path d="M20 60l34-18h46v36L66 98H20z" fill="#DDEBFA" />
      <path d="M20 60h46v38H20zM66 60l34-18" fill="#9CCBF2" />
      <path d="M20 72h46M20 85h46M66 72l34-18M66 85l34-18" fill="none" strokeWidth="2.5" />
      <path d="M78 10c7 8 9 12 9 17a9 9 0 0 1-18 0c0-5 2-9 9-17z" fill="#3A7BC8" />
    </g>
  ),
  p8: (
    <g {...O}>
      <path d="M22 74c0-28 16-46 38-46s38 18 38 46z" fill="#A98BDD" />
      <path d="M60 28v46M40 34c-5 10-7 24-7 40M80 34c5 10 7 24 7 40" fill="none" strokeWidth="2.5" />
      <rect x="16" y="70" width="88" height="16" rx="8" fill="#CDB9F0" />
      <path d="M30 86c4 14 14 20 26 20" fill="none" strokeWidth="4" />
      <circle cx="60" cy="24" r="6" fill="#FFC234" />
    </g>
  ),
  p9: (
    <g {...O}>
      <ellipse cx="40" cy="32" rx="15" ry="19" fill="#fff" />
      <rect x="33" y="50" width="14" height="56" rx="7" fill="#FF8A80" />
      <path d="M68 14v22a13 13 0 0 0 26 0V14M81 14v22" fill="#fff" strokeWidth="5" />
      <rect x="74" y="50" width="14" height="56" rx="7" fill="#7DD3C0" />
    </g>
  ),
  p10: (
    <g {...O}>
      <path d="M28 26c6-6 40-6 46 0l6 62c0 6-4 10-10 10H32c-6 0-10-4-10-10z" fill="#fff" />
      <path d="M27 40h48l3 26H24z" fill="#FFC234" />
      <path d="M44 53h.1M52 49h.1M59 55h.1" strokeWidth="7" stroke="#fff" />
      <path d="M58 80h50c0 18-10 28-25 28S58 98 58 80z" fill="#FF8A80" />
      <ellipse cx="83" cy="80" rx="25" ry="7" fill="#FFF7E0" />
    </g>
  ),
  box: (
    <g {...O}>
      <path d="M20 42l40-20 40 20v44L60 106 20 86z" fill="#FFE08A" />
      <path d="M20 42l40 20 40-20M60 62v44" fill="none" />
    </g>
  ),
};
const BY_CATEGORY: Record<string, string> = { お食事: "p9", とろみ調整: "p3", "食品・栄養補助": "p10", "医療ケア・衛生用品": "p5", 車いす関連: "p6", "トイレ・排泄": "p7", 衣料品: "p8" };

export default function Art({ id, category = "", title }: { id: string; category?: string; title?: string }) {
  return (
    <svg viewBox="0 0 120 120" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {ART[id] ?? ART[BY_CATEGORY[category] ?? "box"]}
    </svg>
  );
}

// ロゴ(「にじ」案)
export function Logo() {
  return (
    <span className="sh-logo" role="img" aria-label="KOU+ コウプラス">
      <span aria-hidden style={{ color: "#D8432F" }}>K</span>
      <svg viewBox="8 8 84 84" aria-hidden>
        <circle cx="50" cy="50" r="40" fill="#FFC234" />
        <circle cx="39" cy="46" r="4.5" fill="#5A3A00" />
        <circle cx="61" cy="46" r="4.5" fill="#5A3A00" />
        <path d="M40 58Q50 67 60 58" stroke="#5A3A00" strokeWidth="3.4" strokeLinecap="round" fill="none" />
        <circle cx="29" cy="57" r="5.5" fill="#FF9E9E" />
        <circle cx="71" cy="57" r="5.5" fill="#FF9E9E" />
      </svg>
      <span aria-hidden style={{ color: "#1E806C" }}>U</span>
      <span aria-hidden style={{ color: "#3A7BC8" }}>+</span>
    </span>
  );
}
