import { lookup, type Attempt, type Item } from "./quiz";
export const key = "iks-practice.v2";
export const bankVersion = "iks-290.1";
export type Save = {
  version: 2;
  bank: string;
  revision: string;
  attempt: Attempt;
};
function validItem(value: unknown): value is Item {
  if (!value || typeof value !== "object") return false;
  const i = value as Item,
    q = lookup.get(i.id);
  return (
    !!q &&
    typeof i.marked === "boolean" &&
    Array.isArray(i.order) &&
    i.order.length === 4 &&
    new Set(i.order).size === 4 &&
    i.order.every((id) => q.options.some((o) => o.id === id)) &&
    (i.answer === null || i.order.includes(i.answer))
  );
}
export function validAttempt(value: unknown): value is Attempt {
  if (!value || typeof value !== "object") return false;
  const a = value as Attempt;
  if (
    typeof a.done !== "boolean" ||
    !Number.isInteger(a.pos) ||
    !Array.isArray(a.items) ||
    a.pos < 0 ||
    a.pos >= a.items.length ||
    !a.items.every(validItem) ||
    new Set(a.items.map((i) => i.id)).size !== a.items.length
  )
    return false;
  if (a.mode === "Missed questions") return true;
  if (a.mode === "Mixed 100") {
    const counts = [1, 2, 3]
      .map((u) => a.items.filter((i) => lookup.get(i.id)!.unit === u).length)
      .sort();
    return counts.join(",") === "33,33,34";
  }
  const unit = ["Unit 1", "Unit 2", "Unit 3"].indexOf(a.mode) + 1;
  return (
    unit > 0 &&
    a.items.length === (unit === 3 ? 90 : 100) &&
    a.items.every((i, n) => i.id === unit + "-" + (n + 1))
  );
}
export function read() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
    if (!raw) {
      const legacy = localStorage.getItem("iks-practice.v1");
      if (!legacy) return { raw, attempt: null, notice: "" };
      const prior = JSON.parse(legacy);
      if (validAttempt(prior.attempt))
        return { raw, attempt: prior.attempt, notice: "" };
    }
    const s = raw && JSON.parse(raw);
    if (
      s?.version === 2 &&
      s.bank === bankVersion &&
      typeof s.revision === "string" &&
      validAttempt(s.attempt)
    )
      return { raw, attempt: s.attempt as Attempt, notice: "" };
  } catch (e) {
    if (!(e instanceof SyntaxError))
      return { raw, attempt: null, notice: storageNotice };
  }
  return {
    raw,
    attempt: null,
    notice:
      "This saved attempt could not be restored. Start a fresh quiz below.",
  };
}
export const storageNotice =
  "Progress cannot be saved on this device. You can continue in this tab.";
