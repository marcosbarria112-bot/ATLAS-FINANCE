"use client";

import { useEffect, useId, useRef, useState } from "react";
import { getAsset, searchAssets, TYPE_LABEL } from "@/lib/catalog";
import { IconSearch } from "./icons";

export function AssetPicker({ value, onChange, label = "Buscar activo", exclude }: { value?: string; onChange: (s: string) => void; label?: string; exclude?: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const results = searchAssets(q, 8).filter((a) => a.symbol !== exclude);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const choose = (s: string) => {
    onChange(s);
    setQ("");
    setOpen(false);
  };
  const current = value ? getAsset(value) : undefined;

  return (
    <div ref={box} style={{ position: "relative", minWidth: 240 }}>
      <label className="visually-hidden" htmlFor={id}>{label}</label>
      <div style={{ position: "relative" }}>
        <IconSearch style={{ position: "absolute", left: 12, top: 11, width: 18, height: 18, color: "var(--muted)" }} />
        <input
          id={id}
          className="input"
          style={{ paddingLeft: 38 }}
          placeholder={current ? `${current.symbol} · ${current.name}` : label}
          value={q}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter" && results[active]) { e.preventDefault(); choose(results[active].symbol); }
            if (e.key === "Escape") setOpen(false);
          }}
        />
      </div>
      {open && results.length > 0 && (
        <ul id={`${id}-list`} role="listbox" style={{
          position: "absolute", zIndex: 30, top: 46, left: 0, right: 0, margin: 0, padding: 6, listStyle: "none",
          background: "var(--ink-800)", border: "1px solid var(--line)", borderRadius: 12, boxShadow: "0 24px 50px -16px rgba(0,0,0,.6)",
        }}>
          {results.map((a, i) => (
            <li key={a.symbol} role="option" aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); choose(a.symbol); }}
              onMouseEnter={() => setActive(i)}
              style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 10px", borderRadius: 8, cursor: "pointer", background: i === active ? "var(--ink-700)" : "transparent" }}>
              <span><b>{a.symbol}</b> <span className="sub">{a.name}</span></span>
              <span className="sub">{TYPE_LABEL[a.type]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
