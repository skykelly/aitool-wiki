import { useNotebook } from "./Notebook";
import Sketch from "./Sketch";
import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUp,
  History,
  Plus,
  Store,
  TramFront,
  BookOpen,
  Copy,
  Check,
  ChevronRight,
  X,
  Square,
  PenLine,
} from "lucide-react";
import { refine } from "./refine";
import { samples } from "./samples";
import Landscape from "./Landscape";
import "@fontsource-variable/inter/index.css";
import "./scene.css";
const examples = [
  [
    Store,
    "직원 없는 가전 매장",
    "직원이 상주하지 않아도 고객이 충분히 상담받을 수 있는 가전 매장을 만들고 싶어요.",
  ],
  [
    TramFront,
    "기다림 없는 환승",
    "첫 버스가 늦어져도 다음 차를 놓칠까 걱정하지 않아도 되는 교통 서비스를 만들고 싶어요.",
  ],
  [
    BookOpen,
    "나를 기억하는 도서관",
    "지난번 어떤 대목에서 책을 덮었는지 기억해 주는 동네 도서관을 만들고 싶어요.",
  ],
];
function Sun() {
  return (
    <svg viewBox="0 0 42 42" className="sun">
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + (i * 360) / 22 + " 21 21)"}
          d="M21 2v13"
          stroke="currentColor"
          strokeWidth="2.8"
        />
      ))}
    </svg>
  );
}
function question(topic) {
  if (/매장|가게|마트|상점/.test(topic))
    return "한 손님을 따라가 볼게요. 문을 여는 순간, 제품을 비교할 때, 도움을 청할 때 중 어디에 주목할까요?";
  if (/이동|환승|교통|통근/.test(topic))
    return "누가 어떤 길을 가고 있나요? 평소라면 마음이 급해지는 순간을 하나 들려주세요.";
  if (/도서관|수업|학교/.test(topic))
    return "그곳에 다시 온 사람을 떠올려 볼까요? 예전에는 했지만 이제는 생략할 수 있는 행동이 있나요?";
  if (/업무|조직|회의|보고서|직장|회사|사무실/.test(topic))
    return "한 사람의 업무를 따라가 볼까요? 지금은 누구의 답이나 어떤 자료를 기다리느라 일이 멈추나요?";
  if (/병원|진료|의료|환자|건강/.test(topic))
    return "환자와 보호자, 의료진 중 누구의 눈으로 볼까요? 가장 부담스러운 순간 하나를 짚어 주세요.";
  if (/음식|식사|배달|주문|식당|카페/.test(topic))
    return "주문하는 사람과 준비하는 사람 중 어떤 쪽을 따라갈까요? 지금은 무슨 말이나 행동을 반복하나요?";
  if (/공장|제조|물류|창고/.test(topic))
    return "현장에 카메라 한 대를 놓는다면 어디를 비출까요? 지금은 누군가 꼭 지켜봐야 하는 순간을 들려주세요.";
  if (/아이|어린이|부모|육아/.test(topic))
    return "아이와 보호자 중 누구의 눈높이에서 볼까요? 하루 중 가장 달라졌으면 하는 한 순간을 알려주세요.";
  if (/여행|숙소|호텔/.test(topic))
    return "여행자가 목적지에 닿기 전과 도착한 뒤 중 어느 순간을 따라갈까요? 지금 가장 번거로운 일을 알려주세요.";
  if (/집|가전|세탁|냉장/.test(topic))
    return "집에서 보내는 하루 중 어느 순간을 볼까요? 그때 누가 무엇을 하다 불편을 느꼈는지 들려주세요.";
  return "그 변화가 가장 반가울 사람 한 명을 떠올려 보세요. 지금은 어떤 순간에 무엇을 직접 해야 하나요?";
}
const beats = (v) => [v.start, v.change, v.end];
function summary(v) {
  return beats(v)
    .map((b) => b.sentence)
    .join(" ");
}
async function generate(body, onText, signal) {
  const res = await fetch("/scene", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok)
    throw Error(
      res.status === 429
        ? "다른 장면을 작성 중이에요. 잠시 후 다시 시도하세요."
        : "장면 작성 서버에 연결할 수 없어요.",
    );
  let buf = "",
    full = "";
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let parts = buf.split("\n");
    buf = parts.pop();
    for (let row of parts) {
      const data = JSON.parse(row);
      if (data.error) throw Error(data.error);
      if (data.result) return data.result;
      if (data.delta) {
        full += data.delta;
        onText(
          !full.trimStart().startsWith("{")
            ? full
                .split("\n")
                .map((row) => row.split("#")[0].trim())
                .join(" ")
            : [...full.matchAll(/"sentence"\s*:\s*"([^"]*)/g)]
                .map((m) => m[1])
                .join(" "),
        );
      }
    }
  }
  throw Error("장면을 불러오지 못했어요.");
}
function read() {
  try {
    return JSON.parse(localStorage.sceneNotes || "[]");
  } catch {
    return [];
  }
}
function App() {
  const [notes, list] = useState(read),
    [id, setId] = useState(null),
    [draft, edit] = useState(""),
    [history, show] = useState(false),
    [editing, modify] = useState(false),
    [busy, wait] = useState(false),
    [pending, send] = useState(""),
    [progress, stream] = useState(""),
    [err, error] = useState(""),
    [mark, highlight] = useState(null),
    [selected, selectWord] = useState(-1),
    [copied, copy] = useState(false),
    [expand, display] = useState(null);
  const note = notes.find((t) => t.id === id),
    items = note?.items || [],
    last = items.at(-1),
    active = expand ?? items.length - 1,
    v = items[active]?.result;
  const wordsFor = (v) =>
    v
      ? beats(v)
          .flatMap((b, source) =>
            b.keyword
              .split(/[,，#]+/)
              .map((w) => ({ source, keyword: w.trim() })),
          )
          .filter(
            (item, i, all) =>
              item.keyword &&
              all.findIndex(
                (other) =>
                  other.keyword === item.keyword &&
                  other.source === item.source,
              ) === i,
          )
      : [];
  const words = wordsFor(v);
  function pick(index) {
    selectWord(index);
    highlight(null);
  }
  function viewMark(e) {
    selectWord(words.findIndex((w) => w.source === e.source));
    highlight(e);
  }
  const notebook = useNotebook({
    note,
    v,
    active,
    words,
    selected,
    visit: (e) => {
      const target = notes.find((n) => n.id === e.note)?.items[e.version]
        ?.result;
      if (!target) {
        error("현재 브라우저에서 원본 대화를 찾을 수 없어요.");
        return;
      }
      reset(e.note);
      display(e.version);
      const options = wordsFor(target);
      const exact = options.findIndex(
        (w) => w.source === e.source && w.keyword === e.label,
      );
      pick(exact < 0 ? options.findIndex((w) => w.source === e.source) : exact);
      if (e.custom) highlight(e);
      requestAnimationFrame(() =>
        document.querySelector(".paper")?.scrollTo(0, 0),
      );
    },
  });
  const field = useRef(),
    controller = useRef(),
    bottom = useRef();
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [busy, id, items.length]);
  function store(n) {
    const all = [n, ...notes.filter((x) => x.id !== n.id)];
    list(all);
    setId(n.id);
    try {
      localStorage.sceneNotes = JSON.stringify(all);
    } catch {
      error("브라우저에 기록을 저장할 수 없습니다.");
    }
  }
  function reset(i = null) {
    modify(false);
    controller.current?.abort();
    controller.current = null;
    wait(false);
    setId(i);
    edit("");
    show(false);
    error("");
    pick(-1);
    display(null);
  }
  async function submit(s) {
    const text = s.trim();
    if (!text || busy) return;
    error("");
    edit("");
    pick(-1);
    if (!note) {
      store({
        id: Date.now(),
        title: text,
        items: [{ text, question: question(text) }],
      });
      return;
    }
    const abort = new AbortController();
    controller.current = abort;
    wait(true);
    send(text);
    stream("");
    let context = [];
    for (let i = active; i != null; i = items[i].parent)
      context.unshift(items[i]);
    try {
      const index = examples.findIndex((row) => row[2] === note.title);
      const result =
        index >= 0 &&
        active === 0 &&
        text === "이 아이디어로 바로 한 장면을 써 주세요."
          ? samples[index]
          : await generate(
              {
                turns: [
                  note.title,
                  ...context
                    .slice(1)
                    .slice(-5)
                    .map((a) => a.text),
                ].map((t, i) => t.slice(0, i === 0 ? 800 : 480)),
                scene: v ? summary(v) : "",
                question: items[active].question,
                request: text,
              },
              stream,
              abort.signal,
            );
      if (abort.signal.aborted) return;
      if (!result.sample) refine(result, { title: note.title, request: text });
      store({
        ...note,
        items: [
          ...items,
          { text, result, question: result.question, parent: active },
        ],
      });
      display(null);
    } catch (e) {
      if (controller.current === abort) {
        edit(text);
        if (!abort.signal.aborted) error(e.message);
      }
    } finally {
      if (controller.current === abort) {
        wait(false);
        controller.current = null;
      }
    }
  }
  const input = (
    <div className="entry">
      <textarea
        ref={field}
        aria-label="아이디어 입력"
        maxLength={800}
        rows="2"
        placeholder={
          note
            ? v
              ? "장면에서 바꾸고 싶은 부분을 들려주세요…"
              : "원하는 순간을 자유롭게 설명해 주세요…"
            : "예를 들어, 직원이 없어도 충분히 상담받을 수 있는 매장을 만들고 싶어요."
        }
        value={draft}
        onChange={(e) => edit(e.target.value)}
        disabled={busy}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit(draft);
          }
        }}
      />
      <div className="actions">
        <small>
          {busy
            ? "작성 중…"
            : draft
              ? draft.length + " / 800"
              : "Enter로 전송 · Shift + Enter로 줄바꿈"}
        </small>
        <button
          className="submit"
          aria-label={busy ? "중지" : "보내기"}
          onClick={() =>
            busy
              ? controller.current?.abort()
              : draft.trim()
                ? submit(draft)
                : field.current.focus()
          }
        >
          {busy ? <Square size={15} /> : <ArrowUp />}
        </button>
      </div>
    </div>
  );
  return (
    <>
      <header>
        <button className="logo" onClick={() => reset()}>
          <Sun />
          Scene
        </button>
        <span className="sub">미래 장면 노트</span>
        <div className="spacer" />
        {notebook.header}
        <button onClick={() => show(true)}>
          <History />
          대화 기록
        </button>
        <button className="new" onClick={() => reset()}>
          <Plus />새 대화
        </button>
      </header>
      {notebook.panel}
      {!note ? (
        <main className="home">
          <Landscape />
          <h1>어떤 미래를 만들고 싶으세요?</h1>
          <p>
            아이디어를 들려주세요. 대화로 미래의 한 장면을 그리고, 그 안에서
            키워드를 발견해요.
          </p>
          {input}
          <div className="examples">
            <span>예시로 시작하기</span>
            {examples.map(([Icon, label, value]) => (
              <button key={label} onClick={() => submit(value)}>
                <Icon />
                {label}
              </button>
            ))}
          </div>
        </main>
      ) : (
        <main className="work">
          <section className="chat">
            {expand !== null && expand !== items.length - 1 && (
              <button
                className="branch"
                onClick={() => {
                  display(null);
                  pick(-1);
                }}
              >
                장면 {expand}에서 이어 쓰는 중 · 최신 장면으로 돌아가기
              </button>
            )}
            <div className="thread">
              {items.map(({ text, question, result, parent }, i) => (
                <div key={i}>
                  <div className="me">{text}</div>
                  <div className="assistant">
                    <Sun />
                    <div>
                      {result && (
                        <button
                          className={"version " + (active === i ? "now" : "")}
                          onClick={() => {
                            if (!busy) {
                              display(i);
                              pick(-1);
                              edit("");
                            }
                          }}
                        >
                          장면 {i} {active === i ? "· 보고 있어요" : "보기"}
                          <ChevronRight />
                        </button>
                      )}
                      {question}
                    </div>
                  </div>
                </div>
              ))}
              {!last.result && !busy && (
                <button
                  className="skip"
                  onClick={() =>
                    submit("이 아이디어로 바로 한 장면을 써 주세요.")
                  }
                >
                  {examples.some((row) => row[2] === note.title)
                    ? "예시 장면 보기"
                    : "바로 장면 그리기"}{" "}
                  <ChevronRight />
                </button>
              )}
              {busy && (
                <>
                  <div className="me">{pending}</div>
                  <div className="assistant">
                    <Sun />
                    <div role="status" className="loading">
                      {progress
                        ? "장면에서 단서를 찾고 있어요…"
                        : "미래의 한 순간을 그려 보고 있어요…"}
                    </div>
                  </div>
                </>
              )}
              {err && <p role="alert">{err}</p>}
              <div ref={bottom} />
            </div>
            {input}
          </section>
          <section className="paper">
            {!busy && !v ? (
              <div className="empty">
                <Landscape />
                <h2>한 순간을 골라볼까요?</h2>
                <p>답변을 바탕으로 이곳에 미래 장면과 키워드가 나타나요.</p>
              </div>
            ) : (
              <>
                <div className="kicker">
                  미래 장면 {busy ? "" : String(active).padStart(2, "0")}{" "}
                  <span>
                    {v?.sample && !busy
                      ? "작성 예시"
                      : v?.guided && !busy
                        ? "AI 초안 + 매장 예시 반영"
                        : "가상 시나리오"}
                  </span>
                  {v && !busy && (
                    <button
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            summary(v) +
                              "\n\n" +
                              words.map((b) => "#" + b.keyword).join(" "),
                          );
                          copy(true);
                          setTimeout(() => copy(false), 1600);
                        } catch {
                          error("화면에서 직접 텍스트를 선택해 복사해 주세요.");
                        }
                      }}
                    >
                      {copied ? <Check /> : <Copy />}
                      {copied ? "복사됨" : "복사"}
                    </button>
                  )}
                </div>
                {busy ? (
                  <div className="prose" aria-live="polite">
                    {progress || "장면을 구성하고 있어요…"}
                    <i />
                  </div>
                ) : (
                  <>
                    <Sketch
                      marks={notebook.marks}
                      viewMark={viewMark}
                      mark={mark}
                      record={notebook.record}
                      key={note.id + "-" + active}
                      v={v}
                      title={note.title}
                      words={words}
                      selected={selected}
                      pick={pick}
                      ask={(t) => {
                        edit(t);
                        field.current.focus();
                      }}
                      onSave={(patch) =>
                        store({
                          ...note,
                          items: items.map((row, i) =>
                            i === active
                              ? { ...row, result: { ...v, ...patch } }
                              : row,
                          ),
                        })
                      }
                    />
                    <div className="prose">
                      {beats(v).map((b, i) => (
                        <span
                          key={i}
                          className={
                            words[selected]?.source === i ? "accent" : ""
                          }
                        >
                          {b.sentence}{" "}
                        </span>
                      ))}
                    </div>
                    <button className="revise" onClick={() => modify(true)}>
                      <PenLine /> 문장과 키워드 수정
                    </button>
                    {v.guided && v.original && (
                      <details key={active}>
                        <summary>매장 예시 반영 전 원문</summary>
                        <p>{v.original}</p>
                      </details>
                    )}
                    <div className="rule" />
                    <h2 className="kwheading">
                      장면에서 발견한 키워드{notebook.manual}
                    </h2>
                    <div className="words">
                      {words.map((b, i) => (
                        <button
                          key={i}
                          className={selected === i ? "chosen" : ""}
                          onClick={() => pick(i === selected ? -1 : i)}
                        >
                          <span>{b.source + 1}</span>
                          {b.keyword}
                        </button>
                      ))}
                    </div>
                    {selected < 0 ? (
                      <p>키워드를 누르면 단서가 된 문장이 강조돼요.</p>
                    ) : (
                      <button
                        className="deeper"
                        onClick={() => {
                          edit(
                            "‘" +
                              words[selected].keyword +
                              "’이 더 선명하게 보이도록 장면을 구체화해 줘.",
                          );
                          field.current.focus();
                        }}
                      >
                        이 단서로 더 깊이 탐색하기 <ChevronRight />
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </section>
        </main>
      )}
      {editing && (
        <div className="shade">
          <form
            className="editor"
            onSubmit={(e) => {
              e.preventDefault();
              let data = new FormData(e.target),
                result = { ...v, sample: false };
              ["start", "change", "end"].forEach(
                (k, i) =>
                  (result[k] = {
                    keyword: data.get("key" + i).trim(),
                    sentence: data.get("s" + i).trim(),
                  }),
              );
              if (beats(result).some((b) => !b.keyword || !b.sentence)) return;
              result.question =
                "수정한 장면에서 더 살펴보고 싶은 순간이 있나요?";
              store({
                ...note,
                items: [
                  ...items,
                  {
                    text: "문장과 키워드를 직접 수정했어요.",
                    result,
                    question: "수정한 장면에서 더 살펴보고 싶은 순간이 있나요?",
                    parent: active,
                  },
                ],
              });
              modify(false);
              display(null);
              pick(-1);
            }}
          >
            <h2>
              장면 다듬기
              <button type="button" onClick={() => modify(false)}>
                <X />
              </button>
            </h2>
            {beats(v).map((b, i) => (
              <div key={i}>
                <textarea
                  name={"s" + i}
                  defaultValue={b.sentence}
                  required
                  maxLength={500}
                />
                <input
                  name={"key" + i}
                  defaultValue={b.keyword}
                  required
                  maxLength={110}
                />
              </div>
            ))}
            <button className="new">새 버전으로 저장</button>
          </form>
        </div>
      )}
      {history && (
        <div className="shade" onClick={() => show(false)}>
          <aside onClick={(e) => e.stopPropagation()}>
            <h2>
              대화 기록
              <button onClick={() => show(false)}>
                <X />
              </button>
            </h2>
            {!notes.length && <p>아직 대화가 없어요.</p>}
            {notes.map((n) => (
              <button key={n.id} onClick={() => reset(n.id)}>
                {n.title}
                <ChevronRight />
              </button>
            ))}
            <p>이 브라우저에만 기록이 저장됩니다.</p>
          </aside>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
