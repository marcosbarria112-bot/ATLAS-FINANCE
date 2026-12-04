import Anthropic from "@anthropic-ai/sdk";
import { buildContext, localAnswer, systemPrompt, type AnalystRequest } from "@/lib/analyst";
import { getProvider } from "@/lib/market";
import { getSessionUser } from "@/lib/auth/session";
import { isBillingConfigured } from "@/lib/billing/mercadopago";
import { isPremium } from "@/lib/billing/service";

export const runtime = "nodejs";

interface Body extends AnalystRequest {
  history?: { role: "user" | "assistant"; content: string }[];
}

function textStream(text: string, engine: string): Response {
  const enc = new TextEncoder();
  // Entrega en trozos para que la interfaz muestre la respuesta progresivamente.
  const chunks = text.match(/[\s\S]{1,24}/g) ?? [];
  const stream = new ReadableStream({
    async start(controller) {
      for (const c of chunks) {
        controller.enqueue(enc.encode(c));
        await new Promise((r) => setTimeout(r, 12));
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "x-atlas-engine": engine } });
}

export async function POST(req: Request) {
  const body = (await req.json()) as Body;
  if (!body?.question?.trim()) return new Response("Falta la pregunta", { status: 400 });
  const provider = getProvider();
  const request: AnalystRequest = {
    question: body.question.slice(0, 2000),
    level: body.level ?? "principiante",
    holdings: Array.isArray(body.holdings) ? body.holdings.slice(0, 100) : [],
    fx: Number(body.fx) || 1200,
    focus: body.focus,
  };

  // La IA avanzada (Claude) es del plan Premium; el plan gratis usa el motor local.
  // Sin cobro configurado (desarrollo) se mantiene el comportamiento anterior.
  const premium = isBillingConfigured() ? await isPremium((await getSessionUser())?.id) : true;
  if (!process.env.ANTHROPIC_API_KEY || !premium) {
    return textStream(await localAnswer(request, provider), premium ? "local" : "local-free");
  }

  const client = new Anthropic();
  const context = await buildContext(request, provider);
  const history = (body.history ?? []).slice(-8).filter((m) => m.content?.trim());
  const enc = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Si el modelo declina por política, la API reintenta en un modelo alternativo (fallbacks).
        const s = client.beta.messages.stream({
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          model: process.env.ATLAS_AI_MODEL || "claude-opus-5-5",
          max_tokens: 4000,
          output_config: { effort: "low" },
          system: systemPrompt(request.level, provider.live),
          messages: [
            ...history,
            { role: "user", content: `DATOS:\n${context || "(sin datos de mercado para esta consulta)"}\n\nPREGUNTA:\n${request.question}` },
          ],
        });
        for await (const event of s) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(enc.encode(event.delta.text));
          }
        }
        const final = await s.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(enc.encode("\n\nNo puedo responder esa consulta. Probá reformularla."));
        }
      } catch (e) {
        // Si la API falla, se responde con el motor local para no dejar al usuario sin respuesta.
        console.error("[atlas-ai]", e);
        controller.enqueue(enc.encode(await localAnswer(request, provider)));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "x-atlas-engine": "claude" } });
}
