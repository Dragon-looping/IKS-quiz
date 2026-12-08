import test from "node:test";
import assert from "node:assert/strict";
import { lookup, start, status } from "../src/quiz.ts";
test("bank has complete, ordered units and one validated source key per question", () => {
  assert.equal(lookup.size, 290);
  for (const [unit, size] of [
    [1, 100],
    [2, 100],
    [3, 90],
  ]) {
    const a = start("Unit " + unit);
    assert.equal(a.items.length, size);
    a.items.forEach((i, n) => {
      const q = lookup.get(i.id);
      assert.equal(q.id, unit + "-" + (n + 1));
      assert(q.text.trim() && q.topic.trim());
      assert.deepEqual(
        q.options.map((o) => o.id),
        ["a", "b", "c", "d"],
      );
      assert(q.options.every((o) => o.text.trim()));
      assert.equal(q.correct, "a");
      assert.deepEqual([...i.order].sort(), ["a", "b", "c", "d"]);
    });
  }
});
test("500 mixed draws span all extra units and correct-answer positions", () => {
  const extra = new Set(),
    positions = new Set();
  for (let n = 0; n < 500; n++) {
    const a = start("Mixed 100");
    assert.equal(new Set(a.items.map((i) => i.id)).size, 100);
    const sizes = [1, 2, 3].map(
      (u) => a.items.filter((i) => lookup.get(i.id).unit === u).length,
    );
    extra.add(sizes.indexOf(34));
    assert.deepEqual(sizes.sort(), [33, 33, 34]);
    for (const i of a.items) {
      const key = lookup.get(i.id).correct;
      positions.add(i.order.indexOf(key));
      assert.equal(status(i), "Unanswered");
      for (const id of i.order)
        assert.equal(
          status({ ...i, answer: id }),
          id === key ? "Correct" : "Incorrect",
        );
    }
  }
  assert.equal(positions.size, 4);
  assert.equal(extra.size, 3);
});
