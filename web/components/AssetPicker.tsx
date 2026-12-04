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
    <div ref={box} style={{ position: "relative", minWidth: 200 }}>
      <label className="visually-hidden" htmlFor={id}>{label}</label>
      <div style={{ position: "relative" }}>
        <IconSearch style={{ position: "absolute", left: 11, top: 9, width: 16, height: 16, color: "var(--muted)", pointerEvents: "none" }} />
        <input
          id={id}
          className="input"
          style={{ paddingLeft: 34 }}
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
          position: "absolute", zIndex: 70, top: 40, left: 0, right: 0, margin: 0, padding: 6, listStyle: "none",
          background: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: 8, boxShadow: "var(--shadow-pop)", minWidth: 300,
        }}>
          {results.map((a, i) => (
            <li key={a.symbol} role="option" aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); choose(a.symbol); }}
              onMouseEnter={() => setActive(i)}
              style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "7px 10px", borderRadius: 6, cursor: "pointer", background: i === active ? "var(--surface-3)" : "transparent" }}>
              <span><b>{a.symbol}</b> <span className="sub">{a.name}</span></span>
              <span className="sub">{TYPE_LABEL[a.type]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
