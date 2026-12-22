"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  RotateCcw,
  X,
  BookOpen,
} from "lucide-react";
import { motion, useReducedMotion, MotionConfig } from "motion/react";
import { gsap } from "gsap";
import {
  editions,
  chapters,
  art,
  pad,
  initial,
  key,
  label,
  nextChapters,
  type Memory,
} from "./book";
import { Build, Dialogue, Next, Quiz, Recall, WordAudio, Save } from "./Reader";

type View = "shelf" | "lesson" | "contents" | "words" | "review";
function restoreMemory(raw: string): Memory {
  const clean: Memory = { ...initial, pages: {}, reviews: {}, place: {} };
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return clean;
  }
  if (!value || typeof value !== "object") return clean;
  const valid = (n: unknown, max: number): n is number =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n < max;
  const word = (v: unknown): v is string =>
    typeof v === "string" && /^(?:[0-9]|1[0-4])-[01]$/.test(v);
  if (valid(value.edition, 5)) clean.edition = value.edition;
  if (Array.isArray(value.saved))
    clean.saved = [...new Set<string>(value.saved.filter(word))];
  for (const [k, t] of Object.entries(value.reviews ?? {}))
    if (word(k) && typeof t === "number" && Number.isFinite(t) && t >= 0)
      clean.reviews[k] = t;
  chapters.forEach((_, i) => {
    const p = value.pages?.[i];
    if (valid(p?.step, 7))
      clean.pages[i] = {
        step: p.step,
        assisted: p.assisted === true,
        done: p.done === true,
        card: p.card === 1 ? 1 : 0,
      };
  });
  editions.forEach((_, i) => {
    const d = value.place?.[i];
    if (valid(d, 15) && Math.floor(d / 3) === i && clean.pages[d])
      clean.place[i] = d;
  });
  if (valid(value.latest, 15) && clean.pages[value.latest])
    clean.latest = value.latest;
  return clean;
}
function Logo() {
  return (
    <span className="logo" aria-label="ATLAS">
      ATL<span>A</span>S
    </span>
  );
}
function Jacket({ i }: { i: number }) {
  return (
    <div
      className={"jacket j" + i}
      style={{ backgroundColor: editions[i].ink }}
    >
      <img
        decoding="async"
        fetchPriority={i === 0 ? "high" : "auto"}
        src={art("cover", i)}
        alt=""
      />
      <span lang={editions[i].lang}>{editions[i].title}</span>
      <small>ATLAS</small>
      <b aria-hidden="true" />
    </div>
  );
}
export default function Atlas() {
  const [m, M] = useState<Memory>(initial),
    [ready, hydrate] = useState(false),
    [warn, W] = useState(false);
  const [view, V] = useState<View>("shelf"),
    [id, I] = useState(0),
    [step, S] = useState(0),
    [card, C] = useState(0),
    [panel, P] = useState(""),
    [search, Q] = useState(""),
    [review, R] = useState<string[]>([]),
    [returnView, backTo] = useState<View>("shelf"),
    bookPosition = useRef([0, 0, 0]);
  const reduce = useReducedMotion(),
    origin = useRef<DOMRect | null>(null),
    dlg = useRef<HTMLDialogElement>(null);
  const [gloss, G] = useState(-1);
  const [hover, H] = useState(-1),
    [anew, A] = useState(0);
  const idx = m.edition,
    e = editions[idx],
    c = chapters[id],
    num = id % 3,
    ids = nextChapters(idx),
    last = m.place[idx] ?? idx * 3;
  const page = m.pages[last],
    resume = page && page.step < 6,
    code = id + "-" + card;
  const chapterCount = ids.filter((i) => m.pages[i]?.done).length;
  const update = (patch: Partial<Memory>) => M((old) => ({ ...old, ...patch }));
  const memoryRef = useRef(m);
  useEffect(() => {
    memoryRef.current = m;
  }, [m]);
  function pageUpdate(
    i: number,
    s: number,
    extras: Partial<Memory["pages"][number]> = {},
  ) {
    M((old) => ({
      ...old,
      edition: Math.floor(i / 3),
      latest: i,
      place: { ...old.place, [Math.floor(i / 3)]: i },
      pages: {
        ...old.pages,
        [i]: {
          ...(old.pages[i] ?? { assisted: false, done: false }),
          step: s,
          ...extras,
        },
      },
    }));
  }
  function save(value: string) {
    M((old) => ({
      ...old,
      saved: old.saved.includes(value)
        ? old.saved.filter((x) => x !== value)
        : [value, ...old.saved],
    }));
  }
  function move(to: View, d = id, s = step, w = 0, push = true) {
    document.querySelectorAll("audio").forEach((x) => x.pause());
    if (push && to !== "review")
      history.pushState(
        { to, d, s },
        "",
        to === "shelf"
          ? location.pathname
          : "#" + to + "/" + d + (to === "lesson" ? "/" + s : ""),
      );
    V(to);
    I(d);
    S(s);
    C(w);
    G(-1);
    H(-1);
    Q("");
    A((x) => x + 1);
  }
  function begin(d: number, fresh = false) {
    const prev = m.pages[d],
      s = fresh || prev?.step === 6 ? 0 : (prev?.step ?? 0);
    pageUpdate(
      d,
      s,
      fresh || prev?.step === 6 ? { assisted: false, card: 0 } : {},
    );
    move("lesson", d, s, s === 2 ? (prev?.card ?? 0) : 0);
  }
  function advance(s = step + 1) {
    pageUpdate(id, s, s === 6 ? { done: true } : { card: 0 });
    move("lesson", id, s);
  }
  function home() {
    move("shelf");
  }
  function select(i: number) {
    update({ edition: i });
  }
  function openBook() {
    origin.current =
      document
        .querySelector('.book[aria-checked="true"] .jacket')
        ?.getBoundingClientRect() ?? null;
    begin(last);
  }
  function goWords() {
    if (view !== "words" && view !== "review") {
      bookPosition.current = [id, step, card];
      backTo(view);
    }
    move("words");
  }
  function closeWords() {
    move(
      returnView === "lesson" && m.latest === null ? "shelf" : returnView,
      bookPosition.current[0],
      bookPosition.current[1],
      bookPosition.current[2],
    );
  }
  function startReview(values: string[]) {
    R(values);
    const [d, w] = values[0].split("-").map(Number);
    move("review", d, step, w);
  }
  function rate(easy: boolean) {
    const value = id + "-" + card;
    M((old) => ({
      ...old,
      reviews: { ...old.reviews, [value]: easy ? Date.now() + 86400000 : 0 },
    }));
    if (view === "review") {
      if (review.length > 1) startReview(review.slice(1));
      else
        move(
          "words",
          m.latest ?? id,
          m.pages[m.latest ?? id]?.step ?? 0,
          0,
          false,
        );
    } else if (card === 0) {
      pageUpdate(id, 2, { card: 1 });
      C(1);
      A((x) => x + 1);
    } else advance();
  }
  function reset() {
    localStorageSafe();
    M(initial);
    P("");
    R([]);
    backTo("shelf");
    history.replaceState({}, "", location.pathname);
    move("shelf", 0, 0, 0, false);
  }
  function localStorageSafe() {
    try {
      localStorage.removeItem(key);
    } catch {
      W(true);
    }
  }
  useEffect(() => {
    let start = initial;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        start = restoreMemory(raw);
      }
    } catch {
      W(true);
    }
    memoryRef.current = start;
    M(start);
    hydrate(true);
    function restore() {
      const match = location.hash.match(
        /^#(lesson|contents|words)\/(\d+)(?:\/(\d+))?$/,
      );
      if (!match || !chapters[+match[2]]) {
        V("shelf");
        A((x) => x + 1);
        return;
      }
      const to = match[1] as View,
        d = +match[2],
        s = Number(match[3]) || 0;
      if (to !== "words") select(Math.floor(d / 3));
      move(
        to,
        d,
        s > 6 || (s === 6 && !memoryRef.current.pages[d]?.done) ? 0 : s,
        s === 2 ? (memoryRef.current.pages[d]?.card ?? 0) : 0,
        false,
      );
    }
    if (location.hash) restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify(m));
      } catch {
        W(true);
      }
  }, [m, ready]);
  useEffect(() => {
    if (panel) {
      document.querySelectorAll("audio").forEach((a) => a.pause());
      dlg.current?.showModal();
    } else dlg.current?.close();
  }, [panel]);
  useLayoutEffect(() => {
    if (!anew) return;
    window.scrollTo(0, 0);
    const heading = document.querySelector<HTMLElement>("main h1");
    if (view === "shelf") {
      document
        .querySelector<HTMLElement>('.book[aria-checked="true"]')
        ?.focus({ preventScroll: true });
    } else heading?.focus({ preventScroll: true });
    const start = origin.current;
    origin.current = null;
    if (reduce || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const fig = document.querySelector<HTMLElement>(".scene");
    const ctx = gsap.context(() => {
      if (view === "lesson" && fig && start && innerWidth >= 900) {
        const b = fig.getBoundingClientRect(),
          ghost = document.createElement("img");
        ghost.src = art("cover", idx);
        ghost.className = "travelling";
        ghost.alt = "";
        document.body.appendChild(ghost);
        const shape = [
          ["ellipse(5% 3% at 45% 60%)", "ellipse(100% 100% at 45% 60%)"],
          ["inset(38% 46% 38% 46%)", "inset(0% 0% 0% 0%)"],
          [
            "polygon(0% 95%,100% 70%,100% 100%,0% 100%)",
            "polygon(0% 0%,100% 0%,100% 100%,0% 100%)",
          ],
          ["circle(1% at 92% 65%)", "circle(125% at 92% 65%)"],
          [
            "polygon(80% 25%,80% 25%,50% 95%,0% 90%)",
            "polygon(0% 0%,100% 0%,100% 100%,0% 100%)",
          ],
        ][idx];
        const tl = gsap.timeline({ onComplete: () => ghost.remove() });
        gsap.set(ghost, {
          left: start.left,
          top: start.top,
          width: start.width,
          height: start.height,
        });
        tl.to(ghost, { y: 3, duration: 0.09 })
          .to(ghost, {
            x: b.left - start.left,
            y: b.top - start.top,
            scaleX: b.width / start.width,
            scaleY: b.height / start.height,
            duration: 0.24,
            ease: "power2.inOut",
          })
          .to(ghost, { clipPath: "inset(0% 100% 0% 0%)", duration: 0.26 }, 0.28)
          .fromTo(
            fig,
            { clipPath: shape[0] },
            { clipPath: shape[1], duration: 0.3, clearProps: "clipPath" },
            0.24,
          )
          .from(
            ".reading",
            {
              clipPath: "inset(0% 100% 0% 0%)",
              duration: 0.24,
              clearProps: "clipPath",
            },
            0.36,
          );
      } else if (view === "shelf") {
        gsap.from('.book[aria-checked="true"] .jacket', {
          y: -16,
          rotate: -1.5,
          duration: 0.32,
          ease: "power2.out",
          clearProps: "transform",
        });
      } else if (fig)
        gsap.from(fig, {
          clipPath: "inset(0% 0% 90% 0%)",
          duration: innerWidth < 900 ? 0.2 : 0.29,
          clearProps: "clipPath",
        });
      if (document.querySelector(".chapterRibbon"))
        gsap.from(".chapterRibbon", {
          scaleY: 0,
          transformOrigin: "top",
          duration: 0.22,
          delay: start ? 0.35 : 0,
        });
    });
    return () => {
      ctx.revert();
      document.querySelectorAll(".travelling").forEach((x) => x.remove());
    };
  }, [anew, reduce]);
  const filtered = m.saved.filter((v) => {
    const [d, w] = v.split("-").map(Number);
    return [
      ...chapters[d].words[w],
      editions[Math.floor(d / 3)].title,
      chapters[d].title,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });
  const due = Object.keys(m.reviews).filter((x) => m.reviews[x] <= Date.now());
  const isHome = view === "shelf";
  const selection =
    m.latest !== null && m.pages[m.latest]?.step < 6 ? m.latest : null;
  const active = editions[Math.floor(id / 3)];
  return (
    <MotionConfig reducedMotion="user">
      <div className="wrap" style={{ "--accent": e.ink } as CSSProperties}>
        <header className="flex justify-between items-center">
          <div className="flex items-center gap-6">
            <button className="brand" aria-label="ATLAS home" onClick={home}>
              <Logo />
            </button>
            {!isHome && view !== "words" && (
              <button
                className="crumb"
                onClick={() => {
                  select(Math.floor(id / 3));
                  move("contents", id);
                }}
              >
                {active.name} <i>/</i>{" "}
                {view === "contents" ? "Contents" : "Chapter " + pad(num + 1)}
              </button>
            )}
          </div>
          <nav className="flex items-center">
            <button onClick={() => P("help")} className={!isHome ? "wide" : ""}>
              How it works
            </button>
            {view === "words" || view === "review" ? (
              <button onClick={closeWords}>
                Back <ArrowLeft />
              </button>
            ) : (
              <button onClick={goWords}>
                My words {m.saved.length > 0 && <span>({m.saved.length})</span>}{" "}
                <Bookmark />
              </button>
            )}
          </nav>
        </header>
        {warn && (
          <div role="alert">
            Storage is unavailable. Progress will last for this visit only.
          </div>
        )}
        <main>
          {isHome && (
            <>
              <div className="intro">
                <h1 tabIndex={-1}>
                  A world of{" "}
                  <em>
                    words<span>.</span>
                    <svg
                      key={idx}
                      viewBox="0 0 400 35"
                      aria-hidden="true"
                      preserveAspectRatio="none"
                    >
                      <motion.path
                        initial={anew || ready ? { pathLength: 0 } : false}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: reduce ? 0 : 0.36 }}
                        d={
                          [
                            "M5 27 Q60 8 240 13 T394 6",
                            "M4 28 Q110 10 302 15 C377 17 385 0 363 4 Q331 13 397 23",
                            "M4 28 Q92 9 289 15 L390 4 L355 20",
                            "M5 26 Q105 9 300 16 Q340 15 390 3 Q380 20 335 20",
                            "M5 28 Q90 10 306 14 L391 4 L380 19",
                          ][idx]
                        }
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        strokeLinecap="round"
                      />
                    </svg>
                  </em>
                </h1>
                <div className="dek">
                  {selection === null ? (
                    <>
                      Learn a language through
                      <br /> illustrated conversations.
                    </>
                  ) : (
                    <button
                      onClick={() => begin(selection)}
                      className="resumeTop"
                    >
                      <span className="eyebrow">Continue reading</span>
                      {chapters[selection].title} <ArrowUpRight />
                    </button>
                  )}
                </div>
              </div>
              <div
                role="radiogroup"
                aria-label="Choose a language"
                className="shelf"
              >
                {editions.map((x, i) => (
                  <button
                    type="button"
                    key={i}
                    className="book"
                    aria-label={x.name + " · " + x.title}
                    aria-checked={idx === i}
                    role="radio"
                    tabIndex={idx === i ? 0 : -1}
                    onMouseEnter={() => H(i)}
                    onMouseLeave={() => H(-1)}
                    onKeyDown={(ev) => {
                      if (
                        [
                          "ArrowLeft",
                          "ArrowRight",
                          "ArrowUp",
                          "ArrowDown",
                          "Home",
                          "End",
                        ].includes(ev.key)
                      ) {
                        ev.preventDefault();
                        const j =
                          ev.key === "Home"
                            ? 0
                            : ev.key === "End"
                              ? 4
                              : (i +
                                  (["ArrowLeft", "ArrowUp"].includes(ev.key)
                                    ? 4
                                    : 1)) %
                                5;
                        select(j);
                        document
                          .querySelectorAll<HTMLButtonElement>(".book")
                          [j]?.focus();
                      }
                      if (ev.key === "Enter") {
                        ev.preventDefault();
                        openBook();
                      }
                    }}
                    onClick={() => select(i)}
                  >
                    <motion.div
                      className="cover"
                      animate={{
                        y: reduce ? 0 : idx === i ? -15 : hover === i ? -7 : 0,
                      }}
                      initial={false}
                      transition={{
                        duration: reduce ? 0 : 0.19,
                        ease: "easeOut",
                      }}
                    >
                      <motion.span
                        className="bookmark"
                        initial={false}
                        animate={{ scaleY: i === idx ? 1 : 0 }}
                        transition={{ duration: reduce ? 0 : 0.2 }}
                      />
                      <Jacket i={i} />
                    </motion.div>
                    <span className="phoneName">{x.name}</span>
                  </button>
                ))}
              </div>
              <div className="caption">
                <span className="editionNum">{pad(idx + 1)} / 05</span>
                <strong>{e.name}</strong>
                <span className="city">
                  {e.place} · {chapters[last].title}
                </span>
                <Next
                  title={(resume ? "Resume " : "Open ") + e.name}
                  go={openBook}
                />
              </div>
              <div className="below">
                <button onClick={() => move("contents", last)}>
                  <BookOpen /> {e.name} contents
                </button>
                <span>{chapterCount} of 3 chapters complete</span>
              </div>
            </>
          )}
          {view === "contents" && (
            <div className="spread contents">
              <figure className="scene">
                <Jacket i={idx} />
              </figure>
              <section className="reading">
                <div className="eyebrow">
                  {e.name} · A1 · {e.place}
                </div>
                <h1 tabIndex={-1}>Contents</h1>
                <p>{chapterCount} of 3 chapters complete</p>
                {ids.map((d, i) => (
                  <button
                    className={d === last ? "chapter active" : "chapter"}
                    key={d}
                    onClick={() => begin(d)}
                  >
                    <span className="editionNum">{pad(i + 1)}</span>
                    <span>
                      <strong>{chapters[d].title}</strong>
                      <small>{chapters[d].goal}</small>
                      <small>
                        {m.pages[d]?.step === 6
                          ? "Completed · Read again"
                          : m.pages[d]
                            ? "Resume · " + label[m.pages[d].step]
                            : "Start chapter"}
                      </small>
                    </span>
                    {m.pages[d]?.done ? <Check /> : <ArrowRight />}
                  </button>
                ))}
                <button className="textLink" onClick={home}>
                  <ArrowLeft /> All editions
                </button>
              </section>
            </div>
          )}
          {(view === "lesson" || view === "review") && (
            <div className="reader" key={view + id + "-" + step + "-" + card}>
              <div className="spread">
                <figure
                  className={
                    "scene " +
                    ((step === 2 || view === "review") && card === 0
                      ? "objectArt"
                      : "")
                  }
                >
                  <img
                    alt={
                      (step === 2 || view === "review") && card === 0
                        ? ""
                        : c.alt
                    }
                    src={art(
                      (step === 2 || view === "review") && card === 0
                        ? "word"
                        : "scene",
                      id,
                    )}
                  />
                  <figcaption>
                    Fig. {pad(id + 1)} <i>·</i> {active.place}, {active.country}
                  </figcaption>
                </figure>
                <section className="reading">
                  <span className="chapterRibbon" />
                  <div className="eyebrow">
                    {view === "review"
                      ? "My words · Review"
                      : label[step] + "  /  A1"}
                    {(view === "review" || step === 2) &&
                      "   ·   " +
                        (view === "review"
                          ? review.length + " left"
                          : pad(card + 1) + " of 02")}
                  </div>
                  <h1 tabIndex={-1}>
                    {view === "review"
                      ? "Recall"
                      : step < 2
                        ? c.title
                        : label[step]}
                  </h1>
                  {view === "review" || step === 2 ? (
                    <Recall
                      id={id}
                      index={card}
                      saved={m.saved.includes(code)}
                      toggle={() => save(code)}
                      rate={rate}
                    />
                  ) : (
                    <>
                      {step === 0 && <p className="goal">{c.goal}</p>}
                      {step < 2 && (
                        <Dialogue
                          id={id}
                          hidden={step === 1}
                          help={() => pageUpdate(id, step, { assisted: true })}
                        />
                      )}
                      {step === 0 && (
                        <>
                          <div className="wordlist">
                            {c.words.map(([w], i) => {
                              const value = id + "-" + i;
                              return (
                                <div key={w}>
                                  <div className="flex items-center justify-between gap-2">
                                    <button
                                      className="paperWord"
                                      lang={active.lang}
                                      aria-expanded={gloss === i}
                                      onClick={() => G(gloss === i ? -1 : i)}
                                    >
                                      {w}
                                    </button>
                                    <Save
                                      saved={m.saved.includes(value)}
                                      toggle={() => save(value)}
                                    />
                                  </div>
                                  {gloss === i && (
                                    <div className="definition flex items-center gap-3">
                                      <WordAudio code={value} />
                                      <span lang={id < 3 ? "fr" : "en"}>
                                        {c.words[i][1]}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          <Next go={() => advance()} title="Start listening" />
                        </>
                      )}
                      {[1, 4, 5].includes(step) && (
                        <Quiz
                          id={id}
                          q={step === 1 ? 0 : step - 3}
                          help={() => pageUpdate(id, step, { assisted: true })}
                          next={() => advance()}
                        />
                      )}
                      {step === 3 && (
                        <Build
                          id={id}
                          next={() => advance()}
                          help={() => pageUpdate(id, step, { assisted: true })}
                        />
                      )}
                      {step === 6 && (
                        <>
                          <h2 className="prompt">{c.title}</h2>
                          <p>
                            You finished the dialogue, practised two words and
                            built a sentence{" "}
                            {m.pages[id]?.assisted
                              ? "with help."
                              : "on your own."}
                          </p>
                          <p className="feedback">
                            {chapterCount} of 3 {active.name} chapters complete.
                          </p>
                          <Next
                            title={num < 2 ? "Next chapter" : "View contents"}
                            go={() =>
                              num < 2 ? begin(id + 1) : move("contents")
                            }
                          />
                          <button
                            className="textLink"
                            onClick={() => begin(id, true)}
                          >
                            <RotateCcw /> Read again
                          </button>
                        </>
                      )}
                    </>
                  )}
                </section>
              </div>
              {view === "lesson" ? (
                <div className="readerFooter">
                  <button onClick={() => move("contents")}>
                    <ArrowLeft /> Contents
                  </button>
                  {step > 0 && step < 6 && (
                    <button onClick={() => advance(step - 1)}>
                      Previous step
                    </button>
                  )}
                  <span>{pad(step + 1)} / 07</span>
                </div>
              ) : (
                <button
                  className="textLink"
                  onClick={() =>
                    move(
                      "words",
                      m.latest ?? 0,
                      m.pages[m.latest ?? 0]?.step ?? 0,
                    )
                  }
                >
                  End review
                </button>
              )}
            </div>
          )}
          {view === "words" && (
            <section className="library">
              <div className="eyebrow">
                Personal index · {m.saved.length} saved
              </div>
              <h1 tabIndex={-1}>My words</h1>
              {due.length > 0 && (
                <button className="textLink" onClick={() => startReview(due)}>
                  Review {due.length} due {due.length === 1 ? "word" : "words"}{" "}
                  <ArrowRight />
                </button>
              )}
              {!m.saved.length ? (
                <>
                  <p>
                    Use “Save word” in a conversation or flashcard to add a word
                    here.
                  </p>
                  <Next go={closeWords} title="Back to reading" />
                </>
              ) : (
                <>
                  <div className="search">
                    <input
                      aria-label="Search words"
                      placeholder="Find a word, chapter or language"
                      type="search"
                      value={search}
                      onChange={(ev) => Q(ev.target.value)}
                    />
                    {filtered.length > 0 && (
                      <Next
                        go={() => startReview(filtered)}
                        title="Review saved"
                      />
                    )}
                  </div>
                  {!filtered.length && <p>No matching words.</p>}
                  {filtered.map((v) => {
                    const [d, w] = v.split("-").map(Number),
                      ch = chapters[d],
                      ed = editions[Math.floor(d / 3)];
                    return (
                      <div key={v} className="saved">
                        <img
                          loading="lazy"
                          decoding="async"
                          src={art(w ? "scene" : "word", d)}
                          alt=""
                        />
                        <div>
                          <strong lang={ed.lang}>{ch.words[w][0]}</strong>
                          <p>{ch.words[w][1]}</p>
                          <button
                            onClick={() => {
                              select(Math.floor(d / 3));
                              move("lesson", d, 0);
                            }}
                          >
                            {ed.name} · {ch.title} ↗
                          </button>
                        </div>
                        <WordAudio code={v} />
                        <button
                          className="icon"
                          aria-label={"Remove " + ch.words[w][0]}
                          onClick={() => save(v)}
                        >
                          <X />
                        </button>
                      </div>
                    );
                  })}
                </>
              )}
            </section>
          )}
        </main>
        <footer>
          <button onClick={home}>ATLAS · A world of words.</button>
          <button onClick={() => P("reset")}>
            <RotateCcw size={15} /> Reset demo
          </button>
        </footer>
        <dialog
          ref={dlg}
          aria-label={panel === "help" ? "How it works" : "Reset demo"}
          onCancel={() => P("")}
        >
          <button
            aria-label="Close"
            className="icon close"
            onClick={() => P("")}
          >
            <X />
          </button>
          {panel === "help" ? (
            <>
              <div className="eyebrow">A reader’s guide</div>
              <h2>How it works</h2>
              <p>
                <b>01 · Pick a book.</b> Choose a language and open its first
                conversation. Use Contents to jump between three beginner
                chapters.
              </p>
              <p>
                <b>02 · Listen and reply.</b> Play the dialogue, tap any line to
                hear it again, then practise a sentence and check your
                understanding.
              </p>
              <p>
                <b>03 · Keep the words.</b> Save vocabulary to My words. Choose
                “Practise again” for immediate review or “I knew it” for
                tomorrow.
              </p>
              <p className="muted">
                Progress stays in this browser. English has French translations.
                Other editions have English translations. Speech is synthesized.
                The illustrations are AI-generated with ImageGen.
              </p>
              <Next title="Got it" go={() => P("")} />
            </>
          ) : (
            <>
              <h2>Reset demo?</h2>
              <p>
                This clears your saved words, reviews and reading progress for
                all five books in this browser.
              </p>
              <button className="solid" onClick={reset}>
                Clear all progress
              </button>
              <button className="textLink" onClick={() => P("")}>
                Cancel
              </button>
            </>
          )}
        </dialog>
      </div>
    </MotionConfig>
  );
}
