import { describe, it, expect, vi, afterEach } from "vitest";
import {
  validSceneRequest,
  parseTutorReply,
  type SceneContext,
} from "../lib/scene-tutor";
import { verifiedSceneContext } from "../lib/scene-context";
import { initialTransform, transformIds } from "../lib/transforms";
import { spatialIds, spatialInitial } from "../lib/spatial";
import { initialAdvanced, advancedIds } from "../lib/advanced-spatial";
import { engineeringIds, labMechanism, mechanisms } from "../lib/engineering";
import { GET, POST } from "../app/api/scene-tutor/route";
const context = (): SceneContext => ({
  version: 1,
  labId: "rotation",
  concept: "Proper rotation",
  parameters: initialTransform(),
  results: { point: [999, 999, 999] },
  view: { timeline: 0 },
  guidance: {
    notice: "Compare axes",
    change: "Change yaw",
    takeaway: "Distances stay fixed",
  },
  action: { id: "guided-experiment", label: "Load worked setup" },
});
const request = (payload: unknown, origin = "http://localhost") =>
  new Request("http://localhost/api/scene-tutor", {
    method: "POST",
    headers: { "Content-Type": "application/json", origin },
    body: JSON.stringify(payload),
  });
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("scene-aware professor boundary", () => {
  it("validates bounded finite scene data and forbids arbitrary action identifiers", () => {
    const c = context();
    expect(
      validSceneRequest({ question: "Why?", context: c, history: [] }),
    ).toBe(true);
    expect(
      validSceneRequest({
        question: "Why?",
        context: { ...c, action: { id: "eval", label: "execute" } },
        history: [],
      }),
    ).toBe(false);
    expect(
      validSceneRequest({
        question: "Why?",
        context: { ...c, results: { point: [Infinity] } },
        history: [],
      }),
    ).toBe(false);
    expect(
      validSceneRequest({
        question: "x".repeat(2001),
        context: c,
        history: [],
      }),
    ).toBe(false);
  });
  it("recomputes deterministic results for all supported scene families and rejects fabricated state", () => {
    for (const labId of transformIds) {
      const m = verifiedSceneContext({ ...context(), labId });
      expect(m.results.serverVerified).toBe(true);
      expect(m.results.point).not.toEqual([999, 999, 999]);
    }
    for (const labId of spatialIds)
      expect(
        verifiedSceneContext({
          ...context(),
          labId,
          parameters: spatialInitial(),
        }).results.serverVerified,
      ).toBe(true);
    for (const labId of advancedIds)
      expect(
        verifiedSceneContext({
          ...context(),
          labId,
          parameters: initialAdvanced(),
        }).results.serverVerified,
      ).toBe(true);
    for (const labId of engineeringIds) {
      const model = labMechanism(labId),
        q = mechanisms[model].home;
      expect(
        verifiedSceneContext({
          ...context(),
          labId,
          parameters: {
            mechanism: model,
            q,
            qd: q.map(() => 0),
            qdd: q.map(() => 0),
            desired: [0.1, 0, 0],
            force: [2, 0, 0],
            damping: 0.1,
            method: "damped",
          },
        }).results.serverVerified,
      ).toBe(true);
    }
    expect(() =>
      verifiedSceneContext({ ...context(), parameters: { bad: true } }),
    ).toThrow();
  });
  it("accepts explanation text but permits only the declared demonstration action", () => {
    expect(
      parseTutorReply(
        JSON.stringify({
          answer: "A turn preserves length.",
          suggestedAction: "eval(1)",
        }),
        context(),
      ).suggestedAction,
    ).toBeNull();
    expect(
      parseTutorReply(
        JSON.stringify({
          answer: "Compare the columns.",
          suggestedAction: "guided-experiment",
        }),
        context(),
      ).suggestedAction,
    ).toBe("guided-experiment");
    expect(parseTutorReply("Plain provider answer", context()).answer).toBe(
      "Plain provider answer",
    );
  });
  it("reports missing configuration honestly and does not call a provider", async () => {
    vi.stubEnv("ACADEMY_LLM_ENABLED", "0");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await (await GET()).json()).available).toBe(false);
    expect(
      (
        await POST(
          request({ question: "Why?", context: context(), history: [] }),
        )
      ).status,
    ).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("enforces origin and state validation before any provider call", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await POST(request({}, "https://unrelated.example"))).status).toBe(
      403,
    );
    expect(
      (
        await POST(
          request({
            question: "Why?",
            context: { ...context(), parameters: {} },
            history: [],
          }),
        )
      ).status,
    ).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("sends server-derived numbers and the bounded question to a mock provider while keeping its key out of responses", async () => {
    vi.stubEnv("ACADEMY_LLM_ENABLED", "1");
    vi.stubEnv("ACADEMY_LLM_BASE_URL", "http://127.0.0.1:9999/v1");
    vi.stubEnv("ACADEMY_LLM_MODEL", "test-model");
    vi.stubEnv("ACADEMY_LLM_API_KEY", "unit-test-secret");
    const fetch = vi
      .fn()
      .mockResolvedValue(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  answer: "The matrix preserves lengths.",
                  focus: "Basis vectors",
                  suggestedAction: "guided-experiment",
                }),
              },
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", fetch);
    const response = await POST(
        request({
          question: "Why did it turn?",
          context: context(),
          history: [],
        }),
      ),
      body = await response.json();
    expect(response.status).toBe(200);
    expect(body.model).toBe("test-model");
    expect(JSON.stringify(body)).not.toContain("unit-test-secret");
    const sent = JSON.parse(fetch.mock.calls[0][1].body),
      scene = JSON.parse(sent.messages.at(-1).content).scene;
    expect(scene.results.serverVerified).toBe(true);
    expect(scene.results.point).not.toEqual([999, 999, 999]);
    expect(sent.max_tokens).toBe(1400);
  });
});
