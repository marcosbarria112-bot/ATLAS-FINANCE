"use client";

import { GLOSSARY } from "@/lib/glossary";
import { useStore } from "./store";

/** Término con explicación al pasar el cursor. Solo se marca en principiante e intermedio. */
export function Term({ k, children }: { k: keyof typeof GLOSSARY | string; children?: React.ReactNode }) {
  const { level } = useStore();
  const g = GLOSSARY[k];
  const label = children ?? g?.term ?? k;
  if (!g || level === "experto") return <>{label}</>;
  return (
    <span className="term" tabIndex={0}>
      {label}
      <span className="term-tip" role="tooltip">
        <b>{g.term}</b>
        {g.short}
      </span>
    </span>
  );
}
