import rawMaterials from "./course-materials.json";
export type CourseMaterial = {
  why: string;
  explanation: string[];
  equation: string;
  symbols: string;
  derivation: string[];
  example: { problem: string; steps: string[]; result: string };
  misconception: string;
  practice: {
    prompt: string;
    answer: number | string;
    unit: string;
    tolerance: number;
    solution: string[];
    choices?: string[];
  };
  python: string;
  references: { label: string; url: string }[];
};
export const courseMaterials = rawMaterials as unknown as Record<
  string,
  CourseMaterial
>;
export function checkPractice(id: number, response: string): boolean | null {
  const practice = courseMaterials[id]?.practice;
  if (!practice || !response.trim()) return null;
  if (practice.unit === "choice") return response === practice.answer;
  const number = Number(response);
  if (!Number.isFinite(number)) return null;
  return Math.abs(number - Number(practice.answer)) <= practice.tolerance;
}
