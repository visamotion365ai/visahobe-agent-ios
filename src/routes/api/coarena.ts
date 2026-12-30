import { createFileRoute } from "@tanstack/react-router";

/**
 * Coarena agent proxy. Keeps the key server-side and forwards an
 * OpenAI-compatible chat completion. Set COARENA_BASE_URL + COARENA_API_KEY.
 */
function config() {
  const apiKey = process.env["COARENA_API_KEY"];
  const baseUrl = (process.env["COARENA_BASE_URL"] ?? "https://api.coarena.ai/v1").replace(/\/$/, "");
  const model = process.env["COARENA_MODEL"] ?? "coarena-agent";
  return { apiKey, baseUrl, model };
}

export const Route = createFileRoute("/api/coarena")({
  server: {
    handlers: {
      GET: async () => {
        const { apiKey, baseUrl, model } = config();
        return Response.json({
          ok: Boolean(apiKey),
          provider: "coarena",
          baseUrl,
          model,
          hint: apiKey ? "POST { messages } to talk to the agent" : "COARENA_API_KEY is not set",
        });
      },
      POST: async ({ request }) => {
        const { apiKey, baseUrl, model } = config();
        if (!apiKey) {
          return Response.json({ ok: false, error: "COARENA_API_KEY is not set" }, { status: 501 });
        }
        let messages: unknown;
        try {
          const body = (await request.json()) as { messages?: unknown };
          messages = body.messages;
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
        }
        if (!Array.isArray(messages) || messages.length === 0) {
          return Response.json({ ok: false, error: "messages array is required" }, { status: 400 });
        }
        try {
          const upstream = await fetch(`${baseUrl}/chat/completions`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({ model, messages, stream: false }),
            signal: AbortSignal.timeout(60000),
          });
          const text = await upstream.text();
          if (!upstream.ok) {
            return Response.json(
              { ok: false, status: upstream.status, error: text.slice(0, 400) },
              { status: 502 },
            );
          }
          return new Response(text, {
            status: 200,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          });
        } catch (error) {
          return Response.json(
            { ok: false, error: error instanceof Error ? error.message : "Coarena request failed" },
            { status: 502 },
          );
        }
      },
    },
  },
});
