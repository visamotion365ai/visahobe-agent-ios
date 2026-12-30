import { createFileRoute } from "@tanstack/react-router";

/**
 * E2B sandbox runner. Runs a snippet in an isolated cloud VM so the agent can
 * execute code without touching the host. Key: E2B_API_KEY (server only).
 */
const E2B_API = "https://api.e2b.dev";

function key(): string | undefined {
  return process.env["E2B_API_KEY"] ?? process.env["E2B_API_KEY_2"];
}

export const Route = createFileRoute("/api/e2b-run")({
  server: {
    handlers: {
      GET: async () =>
        Response.json({
          ok: Boolean(key()),
          provider: "e2b",
          hint: key() ? "POST { code } to run it in a sandbox" : "E2B_API_KEY is not set",
        }),
      POST: async ({ request }) => {
        const apiKey = key();
        if (!apiKey) return Response.json({ ok: false, error: "E2B_API_KEY is not set" }, { status: 501 });

        let code = "";
        try {
          const body = (await request.json()) as { code?: string };
          code = String(body.code ?? "");
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
        }
        if (!code.trim()) return Response.json({ ok: false, error: "code is required" }, { status: 400 });

        try {
          const create = await fetch(`${E2B_API}/sandboxes`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
            body: JSON.stringify({ templateID: "base", timeout: 60 }),
            signal: AbortSignal.timeout(20000),
          });
          const sandbox = (await create.json()) as { sandboxID?: string; message?: string };
          if (!create.ok || !sandbox.sandboxID) {
            return Response.json(
              { ok: false, error: sandbox.message ?? `E2B rejected the request (${create.status})` },
              { status: 502 },
            );
          }
          const sandboxId = sandbox.sandboxID;

          const run = await fetch(`${E2B_API}/sandboxes/${sandboxId}/commands`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
            body: JSON.stringify({ cmd: "bash", args: ["-lc", code], timeout: 60 }),
            signal: AbortSignal.timeout(70000),
          });
          const result = (await run.json()) as { stdout?: string; stderr?: string; exitCode?: number };

          await fetch(`${E2B_API}/sandboxes/${sandboxId}`, {
            method: "DELETE",
            headers: { "X-API-Key": apiKey },
          }).catch(() => {});

          return Response.json({
            ok: run.ok,
            sandboxId,
            stdout: result.stdout ?? "",
            stderr: result.stderr ?? "",
            exitCode: result.exitCode ?? null,
          });
        } catch (error) {
          return Response.json(
            { ok: false, error: error instanceof Error ? error.message : "E2B request failed" },
            { status: 502 },
          );
        }
      },
    },
  },
});
