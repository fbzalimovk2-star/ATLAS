import { useEffect, useRef, useState } from "react";
import { motion, LayoutGroup, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Undo2,
  Check,
} from "lucide-react";
import {
  editions,
  chapters,
  pad,
  art,
  sound,
  reading,
  checkOrder,
} from "./book";
import waves from "./waves.json";
import cues from "./cues.json";

export function Save({
  saved,
  toggle,
}: {
  saved: boolean;
  toggle: () => void;
}) {
  return (
    <button
      className="textLink inline-flex items-center gap-2"
      aria-pressed={saved}
      onClick={toggle}
    >
      {saved ? <BookmarkCheck /> : <Bookmark />}
      {saved ? "Saved · Undo" : "Save word"}
    </button>
  );
}
export function WordAudio({ code }: { code: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [err, error] = useState(false);
  return (
    <>
      <audio preload="none" ref={audio} src={sound(code)} />
      <button
        aria-label="Listen to word"
        className="icon"
        onClick={() => {
          const a = audio.current!;
          document.querySelectorAll("audio").forEach((x) => x.pause());
          a.currentTime = 0;
          error(false);
          a.play().catch(() => error(true));
        }}
      >
        <Volume2 />
      </button>
      {err && <span role="alert">Audio unavailable. Try again.</span>}
    </>
  );
}
function clock(n: number) {
  return Math.floor(n / 60) + ":" + pad(Math.floor(n % 60));
}
export function Dialogue({
  id,
  hidden,
  help,
}: {
  id: number;
  hidden: boolean;
  help: () => void;
}) {
  const c = chapters[id],
    e = editions[Math.floor(id / 3)],
    a = useRef<HTMLAudioElement>(null),
    cue = cues[id],
    total = cue[4];
  const [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0),
    [speed, setSpeed] = useState(1),
    [shown, show] = useState(!hidden),
    [translations, tr] = useState(false),
    [kana, k] = useState(false),
    [fail, err] = useState(false);
  const line = Math.max(
    0,
    Math.min(3, cue.filter((t) => time >= t).length - 1),
  );
  const until = useRef<number | null>(null);
  function play(t?: number, single = false) {
    until.current = single && t !== undefined ? cue[cue.indexOf(t) + 1] : null;
    document.querySelectorAll("audio").forEach((x) => {
      if (x !== a.current) x.pause();
    });
    const audio = a.current!;
    err(false);
    if (t !== undefined) {
      audio.currentTime = t;
      setTime(t);
    }
    if (audio.error) audio.load();
    audio.playbackRate = speed;
    audio.play().catch((x) => {
      if (x.name !== "AbortError") {
        err(true);
        show(true);
        help();
      }
    });
  }
  useEffect(() => {
    let frame = 0,
      previous = -1;
    function sync() {
      if (a.current) {
        if (
          until.current !== null &&
          a.current.currentTime >= until.current - 0.1
        ) {
          a.current.pause();
          a.current.currentTime = until.current - 0.1;
          until.current = null;
        }
        // Only redraw when the displayed waveform or active line changes.
        const t = a.current.currentTime;
        if (
          Math.abs(t - previous) >= 0.05 ||
          cue.some((x) => previous < x && x <= t)
        ) {
          previous = t;
          setTime(t);
        }
      }
      frame = requestAnimationFrame(sync);
    }
    if (playing) sync();
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return (
    <>
      <audio
        ref={a}
        preload="metadata"
        src={sound(id)}
        onPlay={() => setPlaying(true)}
        onPause={(ev) => {
          setPlaying(false);
          setTime(ev.currentTarget.currentTime);
        }}
        onEnded={() => {
          setTime(total);
          setPlaying(false);
        }}
      />
      <div className="player flex items-center gap-3">
        <button
          className="play"
          aria-label={playing ? "Pause dialogue" : "Play dialogue"}
          onClick={() =>
            playing ? a.current?.pause() : play(time >= total ? 0 : undefined)
          }
        >
          {playing ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
        </button>
        <label className="wave relative flex-1">
          <span className="sr-only">Seek dialogue</span>
          <span className="soundline">
            {waves[id].map((v, i) => (
              <i
                key={i}
                style={{
                  height: v + "%",
                  background:
                    i / 80 < time / total ? "var(--red)" : "var(--ink)",
                }}
              />
            ))}
          </span>
          <input
            type="range"
            step=".01"
            min={0}
            max={total}
            value={Math.min(time, total)}
            onChange={(ev) => {
              const t = +ev.target.value;
              until.current = null;
              setTime(t);
              a.current!.currentTime = t;
            }}
          />
        </label>
        <span className="tabular-nums text-sm">
          {clock(time)} / {clock(total)}
        </span>
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(ev) => {
            setSpeed(+ev.target.value);
            a.current!.playbackRate = +ev.target.value;
          }}
        >
          {[0.75, 1, 1.25].map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </div>
      {fail && (
        <p role="alert">
          Audio unavailable. Read the transcript or retry playback.
        </p>
      )}
      <div className="options flex items-center gap-x-5 flex-wrap">
        <button onClick={() => play(cue[line], true)}>
          <RotateCcw size={15} /> Replay line
        </button>
        {hidden && (
          <button
            aria-expanded={shown}
            onClick={() => {
              if (!shown) help();
              show(!shown);
            }}
          >
            {shown ? "Hide" : "Show"} transcript
          </button>
        )}
        {shown && (
          <button aria-pressed={translations} onClick={() => tr(!translations)}>
            {translations ? "Hide" : "Show"} {id < 3 ? "French" : "English"}
          </button>
        )}
        {shown && id >= 12 && (
          <button aria-pressed={kana} onClick={() => k(!kana)}>
            Readings
          </button>
        )}
      </div>
      {shown && (
        <div className="lines">
          {c.lines.map(([text, translation], i) => (
            <button
              key={i}
              data-line={i}
              onClick={() => play(cue[i], true)}
              aria-current={line === i && playing ? "true" : undefined}
              className={
                "line " +
                (line === i && (playing || (time > 0 && time < total))
                  ? "speaking"
                  : "")
              }
            >
              <span className="eyebrow">{i % 2 ? c.second : c.first}</span>
              <span lang={e.lang} className="speech">
                <span>{text}</span>
              </span>
              {kana && (
                <span lang="ja" className="gloss">
                  {reading[id - 12][i]}
                </span>
              )}
              {translations && (
                <span className="gloss" lang={id < 3 ? "fr" : "en"}>
                  {translation}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
export function Quiz({
  id,
  q,
  next,
  help,
}: {
  id: number;
  q: number;
  next: () => void;
  help: () => void;
}) {
  const question = chapters[id].questions[q];
  const [choice, set] = useState("");
  const correct = choice === question.answer;
  return (
    <section className="quiz">
      <h2 className="prompt">{question.prompt}</h2>
      {question.options.map((s, i) => (
        <button
          key={s}
          aria-pressed={s === choice}
          aria-disabled={correct}
          className={
            "answer " + (s === choice ? (correct ? "right" : "wrong") : "")
          }
          onClick={() => {
            if (!correct) {
              set(s);
              if (s !== question.answer) help();
            }
          }}
        >
          <span>{String.fromCharCode(65 + i)}</span>
          {s}
          {correct && s === choice && <Check className="ml-auto" />}
        </button>
      ))}
      <div role="status">
        {choice && (
          <p className="feedback">
            <b>{correct ? "Correct. " : "Try again. "}</b>
            {question.why}
          </p>
        )}
      </div>
      {correct && <Next go={next} />}
    </section>
  );
}
export function Next({
  go,
  title = "Continue",
}: {
  go: () => void;
  title?: string;
}) {
  return (
    <button className="solid" onClick={go}>
      {title}
      <ArrowRight />
    </button>
  );
}
export function Recall({
  id,
  index,
  saved,
  toggle,
  rate,
}: {
  id: number;
  index: number;
  saved: boolean;
  toggle: () => void;
  rate: (easy: boolean) => void;
}) {
  const [open, reveal] = useState(false);
  const [word, meaning, clue] = chapters[id].words[index],
    code = id + "-" + index,
    e = editions[Math.floor(id / 3)];
  const reduce = useReducedMotion();
  return (
    <section className="recall">
      <p className="prompt">{clue}</p>
      {!open ? (
        <button className="solid" onClick={() => reveal(true)}>
          Reveal answer <ArrowRight />
        </button>
      ) : (
        <motion.div
          initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          transition={{ duration: 0.21 }}
          className="reveal"
        >
          <div role="status">
            <div className="flex items-center gap-4">
              <h2 lang={e.lang} className="prompt">
                {word}
              </h2>
              <WordAudio code={code} />
            </div>
            {reading[id - 12] && (
              <div lang="ja">{reading[id - 12][4 + index]}</div>
            )}
            <p lang={id < 3 ? "fr" : "en"}>{meaning}</p>
          </div>
          <Save saved={saved} toggle={toggle} />
          <div className="options flex gap-3 flex-wrap">
            <button className="outlineBtn" onClick={() => rate(false)}>
              Practise again
            </button>
            <button className="solid" onClick={() => rate(true)}>
              I knew it <Check />
            </button>
          </div>
        </motion.div>
      )}
    </section>
  );
}
export function Build({
  id,
  help,
  next,
}: {
  id: number;
  help: () => void;
  next: () => void;
}) {
  const tiles = chapters[id].tiles;
  const [order, set] = useState<number[]>([]),
    [result, mark] = useState(""),
    [typed, type] = useState(false),
    [value, edit] = useState("");
  const sep = id >= 12 ? "" : " ",
    correct = result === "Correct.",
    e = editions[Math.floor(id / 3)],
    reduce = useReducedMotion();
  const bank = tiles.map(
    (_, i) => (i + Math.ceil(tiles.length / 2)) % tiles.length,
  );
  const norm = (s: string) =>
    s
      .normalize("NFKC")
      .trim()
      .toLocaleLowerCase(e.lang)
      .replace(/[,.!?¿。！？]/gu, "")
      .replace(/\s+/gu, sep);
  const target = tiles.join(sep),
    translation = chapters[id].lines.find((x) => x[0] === target)![1];
  function validate() {
    const kanaTarget =
      reading[id - 12]?.[chapters[id].lines.findIndex((x) => x[0] === target)];
    const ok = typed
      ? norm(value) === norm(target) ||
        (!!kanaTarget && norm(value) === norm(kanaTarget))
      : checkOrder(id, order);
    if (!ok) help();
    mark(
      ok
        ? "Correct."
        : "Try again. Start with “" +
            tiles[0] +
            "” and follow the word order from the conversation.",
    );
  }
  const text = order.map((i) => tiles[i]).join(sep);
  function tile(i: number, placed: boolean) {
    return (
      <motion.button
        layoutId={reduce ? undefined : "tile" + i}
        transition={{ duration: 0.14 }}
        className="tile"
        key={i}
        lang={e.lang}
        aria-disabled={correct}
        onClick={() => {
          if (correct) return;
          mark("");
          set(placed ? order.filter((x) => x !== i) : [...order, i]);
          requestAnimationFrame(() =>
            document
              .getElementById("piece" + i)
              ?.focus({ preventScroll: true }),
          );
        }}
        id={"piece" + i}
        aria-label={(placed ? "Remove " : "Add ") + tiles[i]}
      >
        {tiles[i]}
      </motion.button>
    );
  }
  return (
    <section>
      <p className="prompt">
        {id < 3 ? "Rebuild the line from the conversation." : translation}
      </p>
      <p className="muted">
        {id < 3
          ? "French cue · " + translation
          : "Use the exact line you heard."}
      </p>
      <button
        className="textLink"
        onClick={() => {
          type(!typed);
          mark("");
        }}
        disabled={correct}
      >
        {typed ? "Use pieces" : "Type instead"}
      </button>
      {typed ? (
        <input
          className="entry"
          aria-label="Your sentence"
          value={value}
          disabled={correct}
          lang={e.lang}
          onChange={(ev) => {
            mark("");
            edit(ev.target.value);
          }}
          onKeyDown={(ev) => {
            if (
              ev.key === "Enter" &&
              !ev.nativeEvent.isComposing &&
              value.trim()
            )
              validate();
          }}
        />
      ) : (
        <LayoutGroup id={"task" + id}>
          <div className="pieces" aria-label="Your reply">
            {order.map((i) => tile(i, true))}
            {order.length === 0 && (
              <span className="muted">Select a piece below</span>
            )}
          </div>
          <div className="pieces bank">
            {bank.map((i) => (order.includes(i) ? null : tile(i, false)))}
            <button
              className="icon ml-auto"
              aria-label="Undo last piece"
              disabled={!order.length || correct}
              onClick={() => {
                mark("");
                set(order.slice(0, -1));
              }}
            >
              <Undo2 />
            </button>
          </div>
        </LayoutGroup>
      )}
      <div aria-live="polite">
        {!typed && (
          <span className="sr-only">
            {text}, {order.length} of {tiles.length}
          </span>
        )}
        {result && (
          <p className="feedback">
            {result} {correct && <span lang={e.lang}>{target}</span>}
          </p>
        )}
      </div>
      {correct ? (
        <Next go={next} />
      ) : (
        <button
          disabled={typed ? !value.trim() : !order.length}
          onClick={validate}
          className="solid"
        >
          Check reply <Check />
        </button>
      )}
    </section>
  );
}
