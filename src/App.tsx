import { useEffect, useRef, useState } from "react";
import {
  lookup,
  names,
  start,
  status,
  units,
  type Attempt,
  type Item,
} from "./quiz";
import { usePractice } from "./usePractice";
import { Stepwell } from "./Stepwell";

const descriptions = [
  "Traditional knowledge, Gurukula education and Indian civilization.",
  "Sustainability, ancient mathematics, astronomy and metallurgy.",
  "Classical literature, temple architecture, folk arts and music.",
];
function Home({
  a,
  begin,
  resume,
}: {
  a: Attempt | null;
  begin: (mode: string) => void;
  resume: () => void;
}) {
  return (
    <main className="cover">
      <div className="eyebrow">
        <i /> Student question bank
      </div>
      <h1>
        Indian Knowledge <em>Systems</em>
      </h1>
      <div className="coverline">
        <span>Select a quiz</span>
        <span>
          3 units <b>/</b> 290 questions
        </span>
      </div>
      {a && (
        <button className="resume" onClick={resume}>
          {a.done ? "View results" : "Resume attempt"} · {a.mode}
        </button>
      )}
      <div className="contents">
        <section>
          <div className="sectionhead">
            <h2>Practice by unit</h2>
            <span>Contents</span>
          </div>
          {units.map((u) => (
            <button
              className="entry"
              key={u}
              onClick={() => begin("Unit " + u)}
            >
              <strong aria-hidden="true">{["I", "II", "III"][u - 1]}</strong>
              <span>
                <small>
                  Unit {u} · {u === 3 ? 90 : 100} questions
                </small>
                <b>{names[u - 1]}</b>
                <span className="desc">{descriptions[u - 1]}</span>
              </span>
              <span className="startlink">Start</span>
            </button>
          ))}
        </section>
        <section className="mixed">
          <div className="sectionhead">
            <h2>Mixed 100</h2>
            <span>All units</span>
          </div>
          <div className="art">
            <div className="giant" aria-hidden="true">
              100
            </div>
            <Stepwell />
          </div>
          <div className="mixbottom">
            <p>A fresh draw from all three units.</p>
            <button onClick={() => begin("Mixed 100")}>Start mixed quiz</button>
          </div>
        </section>
      </div>
    </main>
  );
}
function Palette({ a, go }: { a: Attempt; go: (n: number) => void }) {
  return (
    <>
      <div className="legend">
        <span>□ Unanswered</span>
        <span>✓ Answered</span>
        <span>★ Bookmarked</span>
        <span>▣ Current</span>
      </div>
      <div className="numbers">
        {a.items.map((i, n) => (
          <button
            key={i.id}
            className={
              (i.answer ? "answered " : "") + (a.pos === n ? "current" : "")
            }
            aria-current={a.pos === n ? "step" : undefined}
            aria-label={
              "Question " +
              (n + 1) +
              ", " +
              status(i) +
              (i.marked ? ", bookmarked" : "")
            }
            onClick={() => go(n)}
          >
            {n + 1}
            {i.marked && <sup>★</sup>}
            {i.answer && <sub>✓</sub>}
          </button>
        ))}
      </div>
    </>
  );
}
function Review({ a, retry }: { a: Attempt; retry: (ids: string[]) => void }) {
  const [filter, filterBy] = useState("All"),
    review = useRef<HTMLHeadingElement>(null);
  const total = a.items.length,
    correct = a.items.filter((i) => status(i) === "Correct").length,
    skipped = a.items.filter((i) => !i.answer).length;
  const missed = a.items.filter((i) => status(i) !== "Correct");
  const visible = a.items
    .map((item, n) => ({ item, n }))
    .filter(
      ({ item: i }) =>
        filter === "All" ||
        (filter === "Bookmarked"
          ? i.marked
          : filter === "Missed"
            ? status(i) !== "Correct"
            : status(i) === filter),
    );
  return (
    <main className="results">
      <small>{a.mode} · Results</small>
      <h1>Your score</h1>
      <div className="score">
        <strong>
          {correct}/{total}
        </strong>
        <b>{Math.round((correct / total) * 100)}%</b>
      </div>
      <p>
        {correct} correct · {total - correct - skipped} incorrect · {skipped}{" "}
        unanswered
      </p>
      {a.mode === "Mixed 100" && (
        <section>
          <h2>By unit</h2>
          {units.map((u) => {
            const rows = a.items.filter((i) => lookup.get(i.id)!.unit === u);
            return (
              <p key={u}>
                Unit {u} · {rows.filter((i) => status(i) === "Correct").length}/
                {rows.length} correct
              </p>
            );
          })}
        </section>
      )}
      <div className="actions">
        {missed.length ? (
          <>
            <button
              className="dark"
              onClick={() => {
                filterBy("Missed");
                requestAnimationFrame(() => review.current?.focus());
              }}
            >
              Review mistakes
            </button>
            <button onClick={() => retry(missed.map((i) => i.id))}>
              Practice missed questions
            </button>
          </>
        ) : (
          <p>Perfect score. You answered every question correctly.</p>
        )}
      </div>
      <div className="reviewbar">
        <h2 ref={review} tabIndex={-1}>
          Question review
        </h2>
        <label>
          Filter{" "}
          <select value={filter} onChange={(e) => filterBy(e.target.value)}>
            {["All", "Missed", "Incorrect", "Unanswered", "Bookmarked"].map(
              (f) => (
                <option key={f}>{f}</option>
              ),
            )}
          </select>
        </label>
      </div>
      {!visible.length && <p>No questions match this filter.</p>}
      {visible.map(({ item: i, n }) => {
        const q = lookup.get(i.id)!;
        const choice = (id: string | null) =>
          id
            ? "ABCD"[i.order.indexOf(id)] +
              " · " +
              q.options.find((o) => o.id === id)!.text
            : "Unanswered";
        return (
          <article key={i.id} className="review">
            <small>
              {n + 1} / {total} · Unit {q.unit} · Q{q.number}
              {i.marked ? " · ★ Bookmarked" : ""}
            </small>
            <h3>{q.text}</h3>
            <b>{status(i)}</b>
            <p>Your answer · {choice(i.answer)}</p>
            <p>Correct answer · {choice(q.correct)}</p>
            <details>
              <summary>Review choices</summary>
              <ol type="A">
                {i.order.map((id) => (
                  <li key={id}>{q.options.find((o) => o.id === id)!.text}</li>
                ))}
              </ol>
            </details>
          </article>
        );
      })}
    </main>
  );
}
export default function App() {
  const { attempt: a, notice, update } = usePractice();
  const [path, route] = useState(location.pathname),
    [modal, dialog] = useState(""),
    [pending, replace] = useState("");
  const box = useRef<HTMLDialogElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    questions = useRef<HTMLButtonElement>(null);
  function navigate(to: string, replace = false) {
    if (location.pathname !== to)
      history[replace ? "replaceState" : "pushState"](null, "", to);
    route(to);
    dialog("");
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const pop = () => {
      route(location.pathname);
      dialog("");
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    if (a?.done && path === "/quiz") navigate("/results", true);
  }, [a?.done, path]);
  useEffect(() => {
    if (modal) box.current?.showModal();
    else box.current?.close();
  }, [modal]);
  async function begin(mode: string, ids?: string[]) {
    if (await update(() => start(mode, ids))) navigate("/quiz");
  }
  function request(mode: string) {
    if (a && !a.done) {
      replace(mode);
      dialog("replace");
    } else void begin(mode);
  }
  const item = a?.items[a.pos],
    q = item && lookup.get(item.id),
    total = a?.items.length || 0,
    answered = a?.items.filter((i) => i.answer !== null).length || 0;
  function edit(fn: (i: Item) => Item) {
    void update((prev) => {
      if (!prev || prev.done || prev.items[prev.pos].id !== item?.id)
        return prev;
      const changed = fn(prev.items[prev.pos]);
      return changed === prev.items[prev.pos]
        ? prev
        : {
            ...prev,
            items: prev.items.map((i, n) => (n === prev.pos ? changed : i)),
          };
    });
  }
  async function go(pos: number) {
    if (!a || pos < 0 || pos >= total) return;
    const fromPalette = modal === "questions";
    if (
      await update((prev) => (prev && !prev.done ? { ...prev, pos } : prev))
    ) {
      dialog("");
      window.scrollTo(0, 0);
      requestAnimationFrame(() =>
        (fromPalette ? questions.current : heading.current)?.focus({
          preventScroll: true,
        }),
      );
    }
  }
  const resume = () => navigate(a?.done ? "/results" : "/quiz");
  let content;
  if (path === "/") content = <Home a={a} begin={request} resume={resume} />;
  else if (path === "/results" && a?.done)
    content = (
      <Review a={a} retry={(ids) => void begin("Missed questions", ids)} />
    );
  else if (path === "/quiz" && a && !a.done && q && item)
    content = (
      <main className="session">
        <div className="sessionbar">
          <div>
            <small>Practice session</small>
            <h2>{a.mode}</h2>
          </div>
          <button onClick={() => dialog("finish")}>Finish</button>
        </div>
        <div className="progress">
          <i style={{ width: (answered / total) * 100 + "%" }} />
        </div>
        <div className="quizgrid">
          <article>
            <div className="tools">
              <small>
                Question {a.pos + 1} of {total}
              </small>
              <button
                ref={questions}
                className="mobile"
                onClick={() => dialog("questions")}
              >
                Questions
              </button>
              <button
                aria-pressed={item.marked}
                onClick={() => edit((i) => ({ ...i, marked: !i.marked }))}
              >
                {item.marked ? "★ Bookmarked" : "☆ Bookmark"}
              </button>
            </div>
            <p className="source">
              Unit {q.unit} · Q{q.number}
            </p>
            <h1 className="question" tabIndex={-1} ref={heading}>
              {q.text}
            </h1>
            <div className="choices">
              {item.order.map((id, n) => {
                const chosen = id === item.answer,
                  right = id === q.correct,
                  graded = item.answer !== null,
                  flag = graded && (chosen || right);
                return (
                  <button
                    key={item.id + id}
                    className={
                      "option " + (flag ? (right ? "right" : "wrong") : "")
                    }
                    aria-disabled={graded}
                    onClick={() =>
                      edit((i) =>
                        i.answer === null ? { ...i, answer: id } : i,
                      )
                    }
                  >
                    <span className="letter">{"ABCD"[n]}</span>
                    <span>{q.options.find((o) => o.id === id)?.text}</span>
                    <span className="feedback">
                      {flag
                        ? right
                          ? chosen
                            ? "✓ Correct"
                            : "✓ Correct answer"
                          : "× Your answer · Incorrect"
                        : ""}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="sr" role="status">
              {item.answer &&
                (item.answer === q.correct
                  ? "Correct."
                  : "Incorrect. Correct answer: " +
                    q.options.find((o) => o.id === q.correct)!.text)}
            </div>
            <nav>
              <button disabled={a.pos === 0} onClick={() => void go(a.pos - 1)}>
                Previous
              </button>
              {a.pos < total - 1 ? (
                <button className="dark" onClick={() => void go(a.pos + 1)}>
                  Next
                </button>
              ) : (
                <button className="dark" onClick={() => dialog("finish")}>
                  Finish quiz
                </button>
              )}
            </nav>
            <details className="topic" key={q.id}>
              <summary>Source topic</summary>
              {q.topic}
            </details>
          </article>
          <aside>
            <h2>Questions</h2>
            <p>
              {answered} of {total} answered
            </p>
            <Palette a={a} go={go} />
          </aside>
        </div>
      </main>
    );
  else {
    const known = path === "/quiz" || path === "/results";
    content = (
      <main className="empty">
        <h1>
          {known
            ? path === "/results"
              ? "No completed attempt"
              : "No quiz in progress"
            : "Page not found"}
        </h1>
        <p>
          {known
            ? "Quiz progress and results are saved on the device where you practise."
            : "Choose a quiz from the contents page."}
        </p>
        {known && a && !a.done && (
          <button onClick={resume}>Resume attempt</button>
        )}{" "}
        <button className="dark" onClick={() => navigate("/")}>
          {known ? "Start a quiz" : "Back to home"}
        </button>
      </main>
    );
  }
  return (
    <div className="shell">
      <header>
        <button className="brand" onClick={() => navigate("/")}>
          <span aria-hidden="true">✳</span> IKS Practice
        </button>
        <span>Indian Knowledge Systems</span>
      </header>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {content}
      <footer>Made by Ishaan Kombrabail</footer>
      <dialog
        ref={box}
        onCancel={() => dialog("")}
        aria-label={
          modal === "questions"
            ? "Questions"
            : modal === "replace"
              ? "Replace attempt"
              : "Finish quiz"
        }
      >
        {modal === "questions" && a ? (
          <>
            <div className="sectionhead">
              <h2>Questions</h2>
              <button onClick={() => dialog("")}>Close</button>
            </div>
            <Palette a={a} go={go} />
          </>
        ) : modal === "replace" ? (
          <>
            <h2>Continue your attempt?</h2>
            <p>
              Your {a?.mode} progress is saved. Starting {pending} replaces it.
            </p>
            <nav>
              <button onClick={resume}>Resume attempt</button>
              <button className="dark" onClick={() => void begin(pending)}>
                Start new quiz
              </button>
            </nav>
          </>
        ) : (
          <>
            <h2>Finish this attempt?</h2>
            <p>
              {total - answered} unanswered{" "}
              {total - answered === 1 ? "question" : "questions"}. Each earns
              zero points.
            </p>
            <nav>
              <button onClick={() => dialog("")}>Return to quiz</button>
              <button
                className="dark"
                onClick={async () => {
                  if (
                    await update((prev) =>
                      prev && !prev.done ? { ...prev, done: true } : prev,
                    )
                  )
                    navigate("/results");
                }}
              >
                Submit attempt
              </button>
            </nav>
          </>
        )}
      </dialog>
    </div>
  );
}
