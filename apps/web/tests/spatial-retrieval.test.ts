import { describe, it, expect } from "vitest";
import {
  DAY,
  emptyRetrieval,
  recordRetrieval,
  retrievalCase,
  retrievalIds,
  retrievalSchedule,
  loadRetrieval,
} from "../lib/spatial-retrieval";
describe("independent spatial retrieval evidence", () => {
  it("covers all twenty laboratories with reproducible finite cases", () => {
    expect(retrievalIds).toHaveLength(20);
    for (const lab of retrievalIds)
      for (let seed = 0; seed < 18; seed++) {
        const c = retrievalCase(lab, seed);
        expect(Number.isFinite(c.expected)).toBe(true);
        expect(c.prompt.length).toBeGreaterThan(40);
        const r = recordRetrieval(
          emptyRetrieval(),
          lab,
          seed,
          c.expected,
          1000,
        );
        expect(loadRetrieval(JSON.stringify(r.book))).toEqual(r.book);
      }
  });
  it("requires correct acquisition and a real elapsed day before retention credit", () => {
    let b = emptyRetrieval();
    const lab = "slerp",
      expected = retrievalCase(lab, 0).expected,
      at = 1000;
    b = recordRetrieval(b, lab, 0, 999, at).book;
    expect(retrievalSchedule(b, lab, at).baseline).toBeNull();
    b = recordRetrieval(b, lab, 0, expected, at).book;
    expect(retrievalSchedule(b, lab, at)).toMatchObject({
      baseline: at,
      due: at + DAY,
      delayedPasses: 0,
      ready: false,
    });
    b = recordRetrieval(b, lab, 0, expected, at + DAY - 1).book;
    expect(retrievalSchedule(b, lab, at + DAY - 1)).toMatchObject({
      due: at + DAY,
      delayedPasses: 0,
    });
    expect(retrievalSchedule(b, lab, at + DAY).ready).toBe(true);
    b = recordRetrieval(b, lab, 0, expected, at + DAY).book;
    expect(retrievalSchedule(b, lab, at + DAY)).toMatchObject({
      delayedPasses: 1,
      streak: 1,
      due: at + 4 * DAY,
    });
    b = recordRetrieval(b, lab, 0, 999, at + 4 * DAY).book;
    expect(retrievalSchedule(b, lab, at + 4 * DAY)).toMatchObject({
      delayedPasses: 1,
      streak: 0,
      due: at + 5 * DAY,
    });
  });
  it("does not count future evidence or early failures as due reviews", () => {
    let b = recordRetrieval(
      emptyRetrieval(),
      "linear",
      0,
      retrievalCase("linear", 0).expected,
      100,
    ).book;
    b = recordRetrieval(b, "linear", 0, 999, 200).book;
    b = recordRetrieval(
      b,
      "linear",
      0,
      retrievalCase("linear", 0).expected,
      100 + DAY,
    ).book;
    expect(retrievalSchedule(b, "linear", 200)).toMatchObject({
      delayedPasses: 0,
      due: 100 + DAY,
    });
    expect(retrievalSchedule(b, "rotation", 100 + DAY).baseline).toBeNull();
  });
  it("rejects fabricated results, invalid cases, corrupt inputs and nonfinite values", () => {
    const b = recordRetrieval(
      emptyRetrieval(),
      "composition",
      2,
      retrievalCase("composition", 2).expected,
      100,
    ).book;
    const tampered = structuredClone(b);
    tampered.attempts[0].expected = 999;
    expect(loadRetrieval(JSON.stringify(tampered)).attempts).toEqual([]);
    tampered.attempts[0] = { ...b.attempts[0], passed: false };
    expect(loadRetrieval(JSON.stringify(tampered)).attempts).toEqual([]);
    expect(loadRetrieval("invalid")).toEqual(emptyRetrieval());
    expect(() => recordRetrieval(b, "linear", -1, 2, 100)).toThrow();
    expect(() => recordRetrieval(b, "linear", 0, NaN, 100)).toThrow();
  });
});
