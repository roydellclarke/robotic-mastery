/** Fixed local optional service. No browser-supplied URLs, keys or code tools. */
const api = "http://127.0.0.1:8100/api/agents";
export async function GET() {
  try {
    const r = await fetch(api, {
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!r.ok) throw Error();
    return Response.json(await r.json(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({
      available: false,
      serviceAvailable: false,
      mode: "authored_local",
      reason:
        "Optional specialist API is offline. The authored lesson guide below works locally.",
    });
  }
}
export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    `${new URL(request.url).protocol}//${request.headers.get("host")}`
  )
    return Response.json(
      { error: "Same-origin requests required." },
      { status: 403 },
    );
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return Response.json({ error: "JSON required." }, { status: 415 });
  try {
    const reader = request.body?.getReader();
    if (!reader) throw Error();
    const decoder = new TextDecoder();
    let size = 0,
      text = "";
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 20000) {
        await reader.cancel();
        return Response.json({ error: "Question too large." }, { status: 413 });
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    const body = JSON.parse(text + decoder.decode());
    if (
      !Number.isInteger(body.lesson) ||
      body.lesson < 1 ||
      body.lesson > 50 ||
      typeof body.question !== "string" ||
      !body.question.trim() ||
      body.question.length > 2000
    )
      return Response.json(
        { error: "Choose a lesson and enter a bounded question." },
        { status: 400 },
      );
    const response = await fetch(api, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://127.0.0.1:8100",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.any([AbortSignal.timeout(65000), request.signal]),
    });
    const result = await response.json();
    return Response.json(result, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      {
        error:
          "The specialist service is unavailable or timed out. Your question is preserved; local lesson support is still available.",
      },
      { status: 503 },
    );
  }
}
