import React, { useState, useEffect, useRef } from "react";
import { Artwork, visual } from "./Sketch";
import {
  NotebookPen,
  Bookmark,
  Check,
  Plus,
  X,
  ArrowUpRight,
  Search,
  PenLine,
} from "lucide-react";
import "./notebook.css";
const statuses = ["관심", "보류", "제외"];
const db = new Promise((resolve, reject) => {
  const req = indexedDB.open("scene-observations", 1);
  req.onupgradeneeded = () =>
    req.result.createObjectStore("entries", { keyPath: "id" });
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
async function access(entry) {
  const tx = (await db).transaction(
    "entries",
    entry ? "readwrite" : "readonly",
  );
  const table = tx.objectStore("entries");
  const req = entry ? table.put(entry) : table.getAll();
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
export function useNotebook({ note, v, active, words, selected, visit }) {
  const [entries, update] = useState([]),
    [mode, set] = useState(""),
    [err, error] = useState("");
  const source = words[selected]?.source ?? 0;
  const lookup = (label, s) =>
    entries.find(
      (e) =>
        e.note === note?.id &&
        e.version === active &&
        e.source === s &&
        e.label === label,
    );
  const saved = words[selected] && lookup(words[selected].keyword, source);
  const failure = () =>
    error(
      "저장소에 접근할 수 없어요. 브라우저의 저장 설정과 여유 공간을 확인해 주세요.",
    );
  useEffect(() => {
    access().then((rows) => update(rows.sort((a, b) => b.id - a.id)), failure);
  }, []);
  async function write(entry) {
    try {
      await access(entry);
      update((all) =>
        [entry, ...all.filter((e) => e.id !== entry.id)].sort(
          (a, b) => b.id - a.id,
        ),
      );
      error("");
      return true;
    } catch {
      failure();
      return false;
    }
  }
  async function add(label, s, memo = "", custom = false, xy = null) {
    const existing = lookup(label, s);
    if (existing) {
      if (custom)
        error("이 문장에 같은 이름의 단서가 있어요. 다른 이름을 입력하세요.");
      else set("list");
      return;
    }
    if (
      await write({
        id: Date.now(),
        note: note.id,
        title: note.title,
        version: active,
        v,
        source: s,
        label,
        memo,
        custom,
        xy,
        status: "관심",
      })
    )
      set("");
  }
  function open(m) {
    error("");
    set(m);
  }
  return {
    marks: entries.filter(
      (e) =>
        e.note === note?.id &&
        e.version === active &&
        e.xy &&
        e.status !== "제외" &&
        e.v.picture === v?.picture,
    ),
    header: (
      <button className="nbOpen" onClick={() => open("list")}>
        <NotebookPen />
        관찰 노트{entries.length > 0 && <b>{entries.length}</b>}
      </button>
    ),
    record: words[selected] && (
      <button
        className="record"
        onClick={() => add(words[selected].keyword, source)}
      >
        {saved ? <Check /> : <Bookmark />}
        {saved ? "저장됨" : "단서 저장"}
      </button>
    ),
    manual: (
      <button className="manual" onClick={() => open("add")}>
        <Plus />
        직접 추가
      </button>
    ),
    panel: (
      <>
        {err && !mode && (
          <button className="nbError" onClick={() => error("")}>
            {err} ×
          </button>
        )}
        {mode && (
          <Book
            {...{ entries, mode, add, source, v, note, write, err }}
            close={() => open("")}
            jump={(e) => {
              open("");
              visit(e);
            }}
          />
        )}
      </>
    ),
  };
}
function Book({
  entries,
  mode,
  add,
  source,
  v,
  note,
  write,
  err,
  close,
  jump,
}) {
  const ref = useRef(),
    [status, filter] = useState("전체"),
    [q, search] = useState(""),
    [xy, place] = useState(null),
    [point, choose] = useState(source),
    [editing, edit] = useState(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const adding = mode === "add";
  const matches = entries.filter(
    (e) =>
      (status === "전체" || e.status === status) &&
      [e.label, e.memo, e.title, sentence(e.v, e.source)]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <dialog
      ref={ref}
      className="book"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="bookinner">
        <div className="bookhead">
          <NotebookPen />
          <h2>{adding ? "단서 직접 추가" : "관찰 노트"}</h2>
          <button aria-label="닫기" onClick={close}>
            <X />
          </button>
        </div>
        {err && <p role="alert">{err}</p>}
        {adding ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.target);
              if (d.get("label").trim())
                add(
                  d.get("label").trim(),
                  point,
                  d.get("memo").trim(),
                  true,
                  xy,
                );
            }}
          >
            <p>
              번호로 원문을 고른 뒤, 그림을 눌러 별도 위치를 표시할 수 있어요.
            </p>
            <div
              className="frame"
              style={{ cursor: "crosshair" }}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const bound = (t) => Math.max(5, Math.min(95, t * 100));
                place([
                  bound((e.clientX - r.left) / r.width),
                  bound((e.clientY - r.top) / r.height),
                ]);
              }}
            >
              <Artwork v={v} title={note.title} />
              {visual(v, note.title).points.map((xy, i) => (
                <button
                  key={i}
                  type="button"
                  className="pin"
                  style={loc(xy)}
                  aria-pressed={point === i}
                  onClick={(e) => {
                    e.stopPropagation();
                    choose(i);
                    place(null);
                  }}
                >
                  {i + 1}
                </button>
              ))}
              {xy && (
                <span className="pin customPoint" style={loc(xy)}>
                  ✦
                </span>
              )}
            </div>
            {xy && (
              <button type="button" onClick={() => place(null)}>
                별도 위치 지우기
              </button>
            )}
            <blockquote>{sentence(v, point)}</blockquote>
            <label>
              단서
              <input
                name="label"
                required
                maxLength={50}
                pattern=".*\S.*"
                placeholder="예시 · 사라진 첫인사"
              />
            </label>
            <Memo />
            <button className="nbSave">
              <Bookmark />
              관찰 노트에 저장
            </button>
          </form>
        ) : (
          <>
            <div className="nbSearch">
              <Search />
              <input
                aria-label="단서 검색"
                placeholder="단서, 메모, 원문 검색"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            <div className="tabs">
              {["전체", ...statuses].map((s) => (
                <button
                  key={s}
                  aria-pressed={s === status}
                  onClick={() => filter(s)}
                >
                  {s}{" "}
                  {entries.filter((e) => s === "전체" || e.status === s).length}
                </button>
              ))}
            </div>
            {!matches.length && (
              <div className="nbEmpty">
                <Bookmark />
                <h3>
                  {entries.length
                    ? "조건에 맞는 단서가 없어요"
                    : "아직 저장한 단서가 없어요"}
                </h3>
                <p>
                  {entries.length
                    ? "검색어나 상태를 바꿔 보세요."
                    : "장면의 번호나 키워드를 누른 뒤 ‘단서 저장’을 선택하세요."}
                </p>
              </div>
            )}
            {matches.map((e) => (
              <article key={e.id}>
                <div className="nbTitle">
                  <h3>{e.label}</h3>
                  <select
                    aria-label={e.label + " 상태"}
                    value={e.status}
                    onChange={(ev) => write({ ...e, status: ev.target.value })}
                  >
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <p className="nbMeta">
                  {e.custom ? "직접 작성" : "키워드"} · 장면 {e.version} ·{" "}
                  {e.title}
                </p>
                <div className="frame">
                  <Artwork v={e.v} title={e.title} />
                  <span
                    className={e.xy ? "pin customPoint" : "pin"}
                    aria-pressed="true"
                    style={loc(e.xy || visual(e.v, e.title).points[e.source])}
                  >
                    {e.xy ? "✦" : e.source + 1}
                  </span>
                </div>
                <blockquote>{sentence(e.v, e.source)}</blockquote>
                {editing === e.id ? (
                  <form
                    onSubmit={async (ev) => {
                      ev.preventDefault();
                      if (
                        await write({
                          ...e,
                          memo: new FormData(ev.target).get("memo").trim(),
                        })
                      )
                        edit(null);
                    }}
                  >
                    <Memo value={e.memo} />
                    <button className="nbSave">메모 저장</button>
                  </form>
                ) : (
                  e.memo && <p className="nbMemo">{e.memo}</p>
                )}
                <div className="nbFoot">
                  <button onClick={() => edit(editing === e.id ? null : e.id)}>
                    <PenLine />
                    {editing === e.id
                      ? "취소"
                      : e.memo
                        ? "메모 수정"
                        : "메모 추가"}
                  </button>
                  <button onClick={() => jump(e)}>
                    원본 장면
                    <ArrowUpRight />
                  </button>
                </div>
              </article>
            ))}
          </>
        )}
      </div>
    </dialog>
  );
}
const loc = ([x, y]) => ({ left: x + "%", top: y + "%" });
const sentence = (v, i) => [v.start, v.change, v.end][i].sentence;
function Memo({ value = "" }) {
  return (
    <label>
      관찰 메모
      <textarea
        name="memo"
        rows="3"
        maxLength={600}
        defaultValue={value}
        placeholder="무엇을 보고 어떤 생각이 들었나요?"
      />
    </label>
  );
}
