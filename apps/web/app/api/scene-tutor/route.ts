import { verifiedSceneContext } from "../../../lib/scene-context";
import {
  validSceneRequest,
  tutorSystem,
  parseTutorReply,
} from "../../../lib/scene-tutor";
export const runtime = "nodejs";
function configuration() {
  const enabled = process.env.ACADEMY_LLM_ENABLED === "1",
    base = process.env.ACADEMY_LLM_BASE_URL || process.env.KIMI_BASE_URL,
    model = process.env.ACADEMY_LLM_MODEL || process.env.KIMI_MODEL,
    key = process.env.ACADEMY_LLM_API_KEY || process.env.KIMI_API_KEY;
  let endpoint: URL | null = null;
  try {
    const url = new URL((base || "").replace(/\/$/, "") + "/chat/completions");
    if (
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))
    )
      endpoint = url;
  } catch {}
  return {
    enabled,
    endpoint,
    model,
    key,
    available: !!(
      enabled &&
      endpoint &&
      model &&
      (key ||
        (process.env.ACADEMY_LLM_LOCAL === "1" &&
          ["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname)))
    ),
  };
}
export async function GET() {
  const c = configuration();
  return Response.json(
    {
      available: c.available,
      model: c.available ? c.model : null,
      reason: c.available
        ? "Configured; requests are sent only when you press Ask."
        : "LLM not connected. Configure the server-side model settings to enable questions. The experiment guide works now.",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
let recent: number[] = [];
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json(
      { error: "Same-origin requests required." },
      { status: 403 },
    );
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return Response.json({ error: "JSON required." }, { status: 415 });
  let body: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) throw Error();
    let size = 0,
      text = "";
    const decoder = new TextDecoder();
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.length;
      if (size > 40000) {
        await reader.cancel();
        return Response.json(
          { error: "Scene context is too large." },
          { status: 413 },
        );
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    body = JSON.parse(text + decoder.decode());
  } catch {
    return Response.json(
      { error: "Invalid question or scene context." },
      { status: 400 },
    );
  }
  if (!validSceneRequest(body))
    return Response.json(
      { error: "Invalid question or scene context." },
      { status: 400 },
    );
  let context;
  try {
    context = verifiedSceneContext(body.context);
  } catch {
    return Response.json(
      { error: "The scene state could not be validated." },
      { status: 400 },
    );
  }
  const c = configuration();
  if (!c.available)
    return Response.json(
      {
        error:
          "No LLM is connected. Your question remains here; the local experiment guide is available.",
      },
      { status: 503 },
    );
  const now = Date.now();
  recent = recent.filter((t) => now - t < 60000);
  if (recent.length >= 4)
    return Response.json(
      { error: "Please wait before sending another question." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  recent.push(now);
  try {
    const response = await fetch(c.endpoint!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(c.key ? { Authorization: `Bearer ${c.key}` } : {}),
      },
      body: JSON.stringify({
        model: c.model,
        messages: [
          { role: "system", content: tutorSystem },
          ...body.history,
          {
            role: "user",
            content: JSON.stringify({
              question: body.question,
              scene: context,
            }),
          },
        ],
        max_tokens: 1400,
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!response.ok)
      return Response.json(
        {
          error:
            "The model provider could not answer. Check the server configuration or try again.",
        },
        { status: 502 },
      );
    const data = await response.json(),
      raw = data?.choices?.[0]?.message?.content;
    if (typeof raw !== "string") throw Error();
    return Response.json(
      {
        ...parseTutorReply(raw, context),
        model: c.model,
        labId: body.context.labId,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      {
        error:
          "The model request failed or timed out. Your question and experiment state are preserved.",
      },
      { status: 502 },
    );
  }
}
