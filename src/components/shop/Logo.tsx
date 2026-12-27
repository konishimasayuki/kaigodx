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
