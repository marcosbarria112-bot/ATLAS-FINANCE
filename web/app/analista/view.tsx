"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LEVELS } from "@/lib/level";
import { IconSend, IconSpark } from "@/components/icons";
import { Markdown } from "@/components/Markdown";
import { useStore } from "@/components/store";

interface Msg { role: "user" | "assistant"; content: string }

const SUGGEST = {
  principiante: ["¿Mi cartera está bien repartida?", "¿Qué es un CEDEAR?", "Contame sobre GGAL", "¿Qué es la volatilidad?"],
  intermedio: ["Compará AAPL y MSFT", "¿Cómo viene YPFD?", "¿Cuánto riesgo tiene mi cartera?", "¿Qué es el RSI?"],
  experto: ["NVDA vs NDX", "Analizá GD30", "Riesgo de mi cartera", "MELI vs AMZN"],
} as const;

export function AnalystView() {
  const params = useSearchParams();
  const { level, holdings, fx } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [engine, setEngine] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  const ask = useCallback(async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);
    const history = msgs;
    setMsgs([...history, { role: "user", content: q }, { role: "assistant", content: "" }]);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q, level, holdings, fx, history }),
      });
      setEngine(res.headers.get("x-atlas-engine"));
      if (!res.ok || !res.body) throw new Error(await res.text());
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: acc }]);
      }
    } catch {
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: "No pude responder ahora. Revisá tu conexión y volvé a intentar." }]);
    } finally {
      setBusy(false);
    }
  }, [busy, msgs, level, holdings, fx]);

  useEffect(() => {
    const q = params.get("q");
    if (q && !asked.current) {
      asked.current = true;
      ask(q);
    }
  }, [params, ask]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs]);

  const levelLabel = LEVELS.find((l) => l.id === level)?.label;

  return (
    <div className="chat">
      <div className="page-head" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">Analista</h1>
          <p className="page-lead">
            Conoce tu cartera y los datos de cada activo. Te responde en modo {levelLabel?.toLowerCase()}; cambiá el nivel desde el menú cuando quieras.
          </p>
        </div>
        <div className="chat-context">
          <span className="tag tag-brass">Nivel {levelLabel}</span>
          <span className="tag">{holdings.length} activos en cartera</span>
          {engine && <span className="tag">{engine === "claude" ? "Modelo de IA" : "Motor local"}</span>}
          {engine === "local-free" && (
            <Link href="/planes?f=ai-claude" className="tag tag-brass">Con Premium responde la IA avanzada</Link>
          )}
        </div>
      </div>

      <div className="chat-log" aria-live="polite">
        {msgs.length === 0 && (
          <div className="chat-empty">
            <span className="chat-empty-mark"><IconSpark width={24} height={24} /></span>
            <h2>¿Qué querés entender hoy?</h2>
            <p className="sub">Preguntá por un activo, pedí una comparación, revisá el riesgo de tu cartera o pedí que te explique un concepto.</p>
            <div className="chat-suggest">
              {SUGGEST[level].map((s) => <button key={s} className="btn" onClick={() => ask(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`msg msg-${m.role}`}>
            {m.role === "assistant" ? (
              <div className="prose">{m.content ? <Markdown text={m.content} /> : <span className="typing"><i /><i /><i /></span>}</div>
            ) : (
              <p>{m.content}</p>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form className="chat-input" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
        <label htmlFor="q" className="visually-hidden">Tu pregunta</label>
        <textarea
          id="q"
          rows={1}
          value={input}
          placeholder="Ej. ¿Conviene diversificar mi cartera con bonos?"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input); } }}
        />
        <button className="btn btn-primary" type="submit" disabled={busy || !input.trim()} aria-label="Enviar pregunta">
          <IconSend width={18} height={18} />
        </button>
      </form>
      <p className="sub" style={{ textAlign: "center", marginTop: 10, fontSize: 12 }}>
        El analista ofrece información educativa, no asesoramiento financiero. Puede equivocarse: verificá los datos importantes.
      </p>
    </div>
  );
}
