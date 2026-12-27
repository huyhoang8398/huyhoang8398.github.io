import { useEffect, useState } from "react";
import { GLYPHS } from "./glyphs";
import { calm } from "./store";

const random = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

/** Text that starts as code and resolves from left to right. */
export function Decode({ text }: { text: string }) {
  const [solved, setSolved] = useState(calm ? text.length : 0);
  useEffect(() => {
    if (calm) return;
    const timer = setInterval(() => setSolved((n) => {
      if (n >= text.length) clearInterval(timer);
      return n + 0.5;
    }), 28);
    return () => clearInterval(timer);
  }, [text]);

  if (solved >= text.length) return text;
  return (
    <>
      <span className="hidden">{text}</span>
      <span aria-hidden="true">
        {[...text].map((letter, i) => i < solved || letter === " " ? letter : <span key={i} className="code">{random()}</span>)}
      </span>
    </>
  );
}
