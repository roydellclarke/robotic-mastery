/** Fixed local service; learner source is forwarded, never evaluated by Next.js. */
const api = "http://127.0.0.1:8100/api/code";
export async function GET() {
  try {
    const r = await fetch(api, {
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    return Response.json(await r.json(), { status: r.status });
  } catch {
    return Response.json({
      available: false,
      reason:
        "Optional Python API is offline. Start the local API with ACADEMY_CODE_RUNNER=1.",
    });
  }
}
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (
    !origin ||
    origin !==
      `${new URL(request.url).protocol}//${request.headers.get("host")}`
  )
    return Response.json(
      { status: "error", error: "Same-origin requests required." },
      { status: 403 },
    );
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return Response.json(
      { status: "error", error: "JSON required." },
      { status: 415 },
    );
  try {
    const reader = request.body?.getReader();
    if (!reader) throw Error("Missing body");
    let size = 0,
      text = "";
    const decoder = new TextDecoder();
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.length;
      if (size > 100000) {
        await reader.cancel();
        return Response.json(
          { status: "error", error: "Request too large." },
          { status: 413 },
        );
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    const body = JSON.parse(text);
    if (
      !["fk", "ik", "jacobian"].includes(body.exercise) ||
      typeof body.source !== "string" ||
      body.source.length > 16000 ||
      !body.source.trim()
    )
      return Response.json(
        { status: "error", error: "Invalid exercise or source." },
        { status: 400 },
      );
    const r = await fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exercise: body.exercise, source: body.source }),
      signal: AbortSignal.timeout(15000),
    });
    return Response.json(await r.json(), { status: r.status });
  } catch {
    return Response.json(
      {
        status: "unavailable",
        error:
          "Execution unavailable. Check the local Python API and Docker runner; no source was executed on the host.",
      },
      { status: 503 },
    );
  }
}
