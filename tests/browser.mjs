import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { lookup, start } from "../src/quiz.ts";

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const url = "http://127.0.0.1:" + server.httpServer.address().port;
const browser = await chromium.launch({
  channel: process.env.QUIZ_BROWSER || "msedge",
  headless: true,
});
const dir = join(tmpdir(), "iks-layout-checks");
const errors = [],
  external = [];
const key = "iks-practice.v2";
await mkdir(dir, { recursive: true });
async function pageAt(width = 390, height = 844) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    reducedMotion: "reduce",
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  p.on("request", (r) => {
    if (!r.url().startsWith(url)) external.push(r.url());
  });
  await p.goto(url);
  return p;
}
const btn = (p, name) => p.getByRole("button", { name, exact: true });
const data = (p) =>
  p.evaluate((k) => JSON.parse(localStorage.getItem(k)).attempt, key);
async function seed(p, a, path = "/quiz") {
  await p.evaluate(
    ([k, attempt]) =>
      localStorage.setItem(
        k,
        JSON.stringify({
          version: 2,
          bank: "iks-290.1",
          revision: "fixture",
          attempt,
        }),
      ),
    [key, a],
  );
  await p.goto(url + path);
  await p.reload();
}
async function finish(p) {
  await btn(p, "Finish").click();
  await btn(p, "Submit attempt").click();
  await p.waitForURL("**/results");
}
async function fits(p) {
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "horizontal overflow at " + p.url(),
  );
}
async function snap(p, name) {
  await p.evaluate(() => document.fonts.ready);
  await fits(p);
  await p.screenshot({ path: join(dir, name + ".png") });
}

const first = lookup.get("3-1");
const second = lookup.get("3-2");
const secondAnswer = second.options.find((o) => o.id === second.correct).text;

async function waitForQuestionFocus(p, question) {
  await p.getByRole("heading", { name: question.text, exact: true })
    .and(p.locator(":focus")).waitFor();
}

async function answerSecondAndRevisitBoth(p) {
  await btn(p, "Next").click();
  await waitForQuestionFocus(p, second);
  const attempt = await data(p);
  assert.equal(attempt.items[attempt.pos].id, second.id);
  const position = attempt.items[1].order.indexOf(second.correct);
  for (let n = 0; n <= position; n++) await p.keyboard.press("Tab");
  const choice = p.locator(".option").filter({ hasText: secondAnswer });
  assert(await choice.evaluate((el) => el === document.activeElement));
  await p.keyboard.press("Enter");
  await choice.getByText("✓ Correct", { exact: true }).waitFor();

  for (const [action, question, answer, label] of [
    ["Previous", first, "b", "× Your answer · Incorrect"],
    ["Next", second, second.correct, "✓ Correct"],
  ]) {
    await btn(p, action).click();
    await waitForQuestionFocus(p, question);
    const text = question.options.find((o) => o.id === answer).text;
    await p.locator(".option").filter({ hasText: text })
      .getByText(label, { exact: true }).waitFor();
    const saved = await data(p);
    assert.equal(saved.items[saved.pos].id, question.id);
    assert.deepEqual(
      saved.items.filter((i) => i.answer !== null).map((i) => [i.id, i.answer]),
      [[first.id, "b"], [second.id, second.correct]],
    );
  }
}

async function verifyTwoAnswerReview(p) {
  const rows = p.locator(".review");
  await rows.last().waitFor();
  assert.equal(await rows.count(), 90);
  const attempt = await data(p);
  for (const [index, question, answer] of [[0, first, "b"], [1, second, second.correct]]) {
    const row = rows.filter({ has: p.getByRole("heading", { name: question.text, exact: true }) });
    const item = attempt.items[index];
    assert.equal(item.id, question.id);
    for (const [label, id] of [["Your answer", answer], ["Correct answer", question.correct]]) {
      const letter = "ABCD"[item.order.indexOf(id)];
      const text = question.options.find((o) => o.id === id).text;
      await row.getByText(label + " · " + letter + " · " + text, { exact: true }).waitFor();
    }
  }
  assert.equal(await rows.getByText("Your answer · Unanswered", { exact: true }).count(), 88);
  assert.match(await p.locator(".results").innerText(), /1 correct · 1 incorrect · 88 unanswered/);
}

async function keyboardRegression() {
  const p = await pageAt();
  await p.getByRole("button", { name: /Unit 3 · 90/ }).click();
  const wrong = p.locator(".option").filter({ hasText: "To worship" });
  await wrong.click();
  await wrong.getByText("× Your answer · Incorrect", { exact: true }).waitFor();
  await answerSecondAndRevisitBoth(p);
  await btn(p, "Finish").click();
  assert.match(await p.locator("dialog").innerText(), /88 unanswered questions/);
  await btn(p, "Submit attempt").click();
  await p.waitForURL("**/results");
  await verifyTwoAnswerReview(p);
}

async function fullSuite() {
  const p = await pageAt();
  await p.goto(url + "/results");
  await btn(p, "Start a quiz").click();
  await p.goto(url + "/unknown");
  await btn(p, "Back to home").click();
  await snap(p, "mobile-home");
  await p.getByRole("button", { name: /Unit 3 · 90/ }).click();
  await p.waitForURL("**/quiz");
  let a = await data(p);
  // Exercise a real non-A presentation of the Sanskrit example.
  while (a.items[0].order[0] === "a") {
    a = start("Unit 3");
    await seed(p, a);
  }
  const good = p.locator(".option").filter({ hasText: "To know" }),
    bad = p.locator(".option").filter({ hasText: "To worship" });
  const order = await p.locator(".letter").allTextContents(),
    texts = await p.locator(".option > span:nth-child(2)").allTextContents();
  await bad.dblclick();
  await good.dispatchEvent("click");
  await p.locator(".wrong").waitFor();
  assert.match(await bad.innerText(), /Your answer · Incorrect/);
  assert.match(await good.innerText(), /Correct answer/);
  await btn(p, "☆ Bookmark").click();
  await btn(p, "Questions").click();
  await btn(p, "Question 45, Unanswered").click();
  await p.locator("dialog").waitFor({ state: "hidden" });
  assert.equal(
    await p.evaluate(() => document.activeElement?.textContent),
    "Questions",
  );
  await p.reload();
  assert.equal((await data(p)).pos, 44);
  await btn(p, "Questions").click();
  await btn(p, "Question 1, Incorrect, bookmarked").click();
  assert.deepEqual(await p.locator(".letter").allTextContents(), order);
  assert.deepEqual(
    await p.locator(".option > span:nth-child(2)").allTextContents(),
    texts,
  );
  assert.equal((await data(p)).items[0].answer, "b");
  await snap(p, "mobile-quiz");
  await answerSecondAndRevisitBoth(p);
  const peer = await p.context().newPage();
  await peer.addInitScript(() =>
    window.addEventListener(
      "storage",
      (e) => e.stopImmediatePropagation(),
      true,
    ),
  );
  await peer.goto(url + "/quiz");
  await btn(p, "Finish").click();
  assert.match(await p.locator("dialog").innerText(), /88 unanswered/);
  await btn(p, "Return to quiz").click();
  await finish(p);
  await btn(peer, "Next").click();
  await peer.waitForURL("**/results");
  await peer.close();
  await p.reload();
  await verifyTwoAnswerReview(p);
  await snap(p, "mobile-results");
  await btn(p, "Review mistakes").click();
  assert.equal(await p.locator(".review").count(), 89);
  for (const [name, n] of [
    ["Incorrect", 1],
    ["Bookmarked", 1],
    ["Unanswered", 88],
  ]) {
    await p.getByLabel("Filter").selectOption(name);
    assert.equal(await p.locator(".review").count(), n);
  }
  await btn(p, "Practice missed questions").click();
  await p.waitForURL("**/quiz");
  assert.equal((await data(p)).items.length, 89);
  await btn(p, "IKS Practice").click();
  await btn(p, "Start mixed quiz").click();
  await btn(p, "Resume attempt").click();
  assert.equal((await data(p)).mode, "Missed questions");
  await btn(p, "IKS Practice").click();
  await btn(p, "Start mixed quiz").click();
  await btn(p, "Start new quiz").click();
  await p.waitForURL("**/quiz");
  a = await data(p);
  await p.locator(".option").nth(a.items[0].order.indexOf("b")).click();
  await p.locator(".wrong").waitFor();
  assert.equal(await p.locator(".right").count(), 1);
  await p.goBack();
  assert.equal(new URL(p.url()).pathname, "/");
  await p.goForward();
  assert.equal((await data(p)).items[0].answer, "b");
  await finish(p);
  assert.equal(await p.locator(".results section p").count(), 3);
  // Deterministic full-attempt score boundaries, including submission without any clicks.
  for (const value of ["a", "b", null]) {
    a = start("Unit 3");
    await seed(p, a);
    if (value) {
      for (const [n, i] of a.items.entries()) {
        await p.locator(".option").nth(i.order.indexOf(value)).click();
        await p.locator(".right").waitFor();
        if (n < a.items.length - 1) {
          await btn(p, "Next").click();
          await p
            .getByText("Question " + (n + 2) + " of 90", { exact: true })
            .waitFor();
        }
      }
    }
    await finish(p);
    assert.equal(
      await p.locator(".score strong").innerText(),
      value === "a" ? "90/90" : "0/90",
    );
    assert.equal(await p.locator(".review").count(), 90);
    if (value === "a")
      assert.match(await p.locator(".results").innerText(), /Perfect score/);
    else {
      await btn(p, "Practice missed questions").click();
      await p.waitForURL("**/quiz");
      assert((await data(p)).items.every((i) => i.answer === null));
    }
  }
  for (let pos = 0; pos < 4; pos++) {
    a = start("Unit 3");
    const o = ["b", "c", "d"];
    o.splice(pos, 0, "a");
    a.items[0].order = o;
    await seed(p, a);
    await p.locator(".option").nth(pos).press("Enter");
    await p.locator(".right").waitFor();
    assert.match(await p.locator(".right").innerText(), /✓ Correct$/);
  }
  for (const size of [
    [768, 1024],
    [1280, 900],
    [320, 700],
  ]) {
    await p.setViewportSize({ width: size[0], height: size[1] });
    await p.goto(url + "/");
    await snap(p, size[0] + "-home");
    const longest = [...lookup.values()].sort(
      (x, y) => y.text.length - x.text.length,
    )[0];
    a = start("Unit " + longest.unit);
    a.pos = a.items.findIndex((i) => i.id === longest.id);
    await seed(p, a);
    await snap(p, size[0] + "-quiz");
    const longOption = [...lookup.values()].sort(
      (x, y) =>
        Math.max(...y.options.map((o) => o.text.length)) -
        Math.max(...x.options.map((o) => o.text.length)),
    )[0];
    a = start("Unit " + longOption.unit);
    a.pos = a.items.findIndex((i) => i.id === longOption.id);
    await seed(p, a);
    await fits(p);
    await p.locator(".option").last().click();
    await btn(p, "Next").scrollIntoViewIfNeeded();
    await btn(p, "Next").click();
    if (size[0] === 1280) {
      await p.evaluate(() => (document.documentElement.style.zoom = "2"));
      await fits(p);
      await p.locator(".option").last().click();
      await p.evaluate(() => (document.documentElement.style.zoom = "1"));
    }
    await finish(p);
    await snap(p, size[0] + "-results");
  }
  await p.evaluate((k) => localStorage.setItem(k, "{"), key);
  await p.goto(url + "/quiz");
  await btn(p, "Start a quiz").click();
  assert.match(await p.locator(".notice").innerText(), /could not be restored/);
  for (const change of [
    (s) => (s.bank = "old"),
    (s) => (s.attempt.items[0].order = ["a", "a", "c", "d"]),
    (s) => (s.attempt.pos = -1),
  ]) {
    const s = {
      version: 2,
      bank: "iks-290.1",
      revision: "test",
      attempt: start("Unit 1"),
    };
    change(s);
    await p.evaluate(
      ([k, v]) => localStorage.setItem(k, JSON.stringify(v)),
      [key, s],
    );
    await p.reload();
    assert.equal(await p.locator(".resume").count(), 0);
  }
  for (const method of ["getItem", "setItem"]) {
    const m = await pageAt();
    await m.addInitScript((method) => {
      Storage.prototype[method] = () => {
        throw new DOMException("Storage unavailable", "SecurityError");
      };
    }, method);
    await m.reload();
    await m.getByRole("button", { name: /Unit 1 · 100/ }).click();
    await m.locator(".option").first().click();
    await m.locator(".right").waitFor();
    assert.match(await m.locator(".notice").innerText(), /cannot be saved/);
    await finish(m);
    await m.close();
  }
  await p.route("**/*.woff*", (route) => route.abort());
  await p.reload();
  await fits(p);
  assert(await p.locator("h1").isVisible());
}

try {
  if (process.argv.includes("--keyboard")) {
    await keyboardRegression();
    console.log("Two-answer keyboard regression passed");
  } else {
    await fullSuite();
    console.log("Production browser checks passed. Layout screenshots: " + dir);
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
} finally {
  await browser.close();
  await server.close();
}
