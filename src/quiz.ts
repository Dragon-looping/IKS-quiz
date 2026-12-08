import bank from "./questions.json" with { type: "json" };
export const units = [1, 2, 3];
export const names = [
  "Foundations of IKS",
  "Science & technology",
  "Literature & the arts",
];
export const lookup = new Map(bank.map((q) => [q.id, q]));
export type Item = {
  id: string;
  order: string[];
  answer: string | null;
  marked: boolean;
};
export type Attempt = {
  mode: string;
  items: Item[];
  pos: number;
  done: boolean;
};
function shuffle<T>(values: T[]) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function start(mode: string, missed?: string[]): Attempt {
  const extra = Math.floor(Math.random() * 3) + 1;
  const questions = missed
    ? missed.map((id) => lookup.get(id)!)
    : mode === "Mixed 100"
      ? shuffle(
          units.flatMap((u) =>
            shuffle(bank.filter((q) => q.unit === u)).slice(
              0,
              33 + Number(extra === u),
            ),
          ),
        )
      : bank.filter((q) => mode === "Unit " + q.unit);
  return {
    mode,
    pos: 0,
    done: false,
    items: questions.map((q) => ({
      id: q.id,
      order: shuffle(q.options.map((o) => o.id)),
      answer: null,
      marked: false,
    })),
  };
}
export function status(i: Item) {
  return i.answer === null
    ? "Unanswered"
    : i.answer === lookup.get(i.id)!.correct
      ? "Correct"
      : "Incorrect";
}
