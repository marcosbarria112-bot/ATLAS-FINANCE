"use client";

import Link from "next/link";
import { useState } from "react";
import type { Level } from "@/lib/level";
import { SignInButton } from "./Account";
import { Logo } from "./icons";
import { useStore } from "./store";

// Tres preguntas para ubicar al usuario. Siempre puede cambiar el nivel después.
const QUESTIONS = [
  {
    q: "¿Cuánto tiempo hace que invertís?",
    a: [
      { t: "Todavía no invertí", s: 0 },
      { t: "Menos de 2 años", s: 1 },
      { t: "Más de 2 años", s: 2 },
    ],
  },
  {
    q: "Si un activo tiene RSI en 75, ¿qué te dice?",
    a: [
      { t: "No sé qué es el RSI", s: 0 },
      { t: "Que subió fuerte y podría frenar", s: 1 },
      { t: "Sobrecompra; lo cruzo con tendencia y volumen", s: 2 },
    ],
  },
  {
    q: "¿Qué esperás de Atlas?",
    a: [
      { t: "Aprender y que me expliquen", s: 0 },
      { t: "Seguir mi cartera y algunos análisis", s: 1 },
      { t: "Herramientas y datos para operar", s: 2 },
    ],
  },
];

export function Onboarding() {
  const { completeOnboarding, mode } = useStore();
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);

  const pick = (s: number) => {
    const total = score + s;
    if (step < QUESTIONS.length - 1) {
      setScore(total);
      setStep(step + 1);
      return;
    }
    const level: Level = total <= 1 ? "principiante" : total <= 4 ? "intermedio" : "experto";
    completeOnboarding(level);
  };

  const current = QUESTIONS[step];
  return (
    <div className="backdrop" role="dialog" aria-modal="true" aria-labelledby="onb-title">
      <div className="modal">
        <div className="onb-brand">
          <Logo className="brand-mark" />
          <span className="brand-name">Atlas</span>
        </div>
        <div className="steps" aria-hidden="true">
          {QUESTIONS.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}
        </div>
        <div className="sub" style={{ marginBottom: 8 }}>
          Pregunta {step + 1} de {QUESTIONS.length}
        </div>
        <h2 id="onb-title">{current.q}</h2>
        <p className="onb-lead">
          Con tus respuestas ajustamos el lenguaje, las métricas y las herramientas que ves.
        </p>
        <div className="onb-options">
          {current.a.map((a) => (
            <button key={a.t} className="onb-option" onClick={() => pick(a.s)}>
              {a.t}
            </button>
          ))}
        </div>
        <button className="btn btn-ghost btn-sm" style={{ marginTop: 18 }} onClick={() => completeOnboarding("principiante")}>
          Omitir y empezar como principiante
        </button>
        {mode === "guest" && (
          <div className="onb-account">
            <span>¿Ya usás Atlas en otro dispositivo?</span>
            <SignInButton label="Entrar con Google" />
          </div>
        )}
        <p className="sub" style={{ marginTop: 14, fontSize: 12 }}>
          Al continuar aceptás los <Link href="/legal/terminos" style={{ textDecoration: "underline" }}>Términos</Link> y la{" "}
          <Link href="/legal/privacidad" style={{ textDecoration: "underline" }}>Política de privacidad</Link>. Atlas es una
          herramienta educativa: no es asesoramiento financiero.
        </p>
      </div>
    </div>
  );
}
