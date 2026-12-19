import React, { useState } from "react";
import art from "./generated_images/exec-47148280-6c74-4684-b569-1b284bdb8aae.png";
import { ImagePlus, Move, Check, ArrowUpRight, Copy } from "lucide-react";
const positions = [
  [
    [33, 30],
    [48, 68],
    [84, 45],
  ],
  [
    [32, 58],
    [76, 51],
    [53, 26],
  ],
  [
    [25, 38],
    [61, 56],
    [79, 83],
  ],
  [
    [27, 42],
    [52, 55],
    [76, 37],
  ],
];
const labels = ["가전 매장", "환승", "도서관", "구도"];
function Outline({ text }) {
  const night = /밤|저녁|새벽/.test(text);
  const desk = /회의|회사|사무|공부|책상|식당|식사/.test(text);
  return (
    <svg
      viewBox="0 0 750 246"
      style={{ width: "100%", height: "100%" }}
      fill="none"
      stroke="#37404c"
      strokeWidth="1.2"
    >
      <rect width="750" height="246" fill="#f6f1e6" />
      <path d="M0 0L164 57H589L750 0M0 246L164 164H589L750 246M164 57V164M589 57V164M0 100L164 110M589 110L750 96" />
      <path d="M240 60H553V150H240Z" fill={night ? "#657589" : "#dee8eb"} />
      <circle
        cx="482"
        cy="94"
        r="20"
        stroke="none"
        fill={night ? "ivory" : "#ffc392"}
      />
      {Array.from({ length: 34 }, (_, i) => (
        <rect
          key={i}
          x={242 + i * 9}
          y={150 - 18 - ((i * 29) % 37)}
          width="8"
          height={18 + ((i * 29) % 37)}
          fill="#b7c2c5"
          strokeWidth=".35"
        />
      ))}
      {[270, 340, 410, 480, 550].map((x) => (
        <path key={x} d={"M" + x + " 59v92"} />
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          d={"M" + (164 + 28 * i) + " 164L" + (i * 100 - 390) + " 246"}
          opacity=".2"
        />
      ))}
      {[0, 1].map((i) => (
        <g
          key={i}
          transform={
            i ? "translate(565 60) scale(-.72 .72)" : "translate(177 29)"
          }
        >
          <ellipse
            cx="15"
            cy="182"
            rx="56"
            ry="4"
            fill="#acb4b3"
            stroke="none"
          />
          <path d="M-4 85L-2 174l15 4 3-71 19 69h14L32 84Z" fill="#475769" />
          <path
            d="M1 43Q18 35 28 44L41 76L72 65L76 74L36 92L27 82L31 100L-11 99Z"
            fill={i ? "#779299" : "#e7854d"}
          />
          <path
            d="M0 18Q12 0 28 15L31 27L36 31L31 33L29 42L15 40L8 44Z"
            fill="#ffdbb6"
          />
          <path d="M29 18Q24 0 7 9Q-11 13 2 43L14 37L17 22Z" fill="#273949" />
          <path
            d="M-3 50l21 41 38 4M-5 96l21-3M4 179h19M32 178h26"
            strokeWidth="3"
          />
        </g>
      ))}
      {desk ? (
        <path
          d="M271 139H520L575 162H250ZM260 162V214M560 162V214M350 140L335 104H400L416 140Z"
          fill="#d7c5ae"
        />
      ) : (
        <path
          d="M325 194V85L435 78L458 95V190L433 201Z M435 78V201 M326 126L435 124L458 132"
          fill="#efe8dc"
        />
      )}
      <path
        d="M40 193L690 199M68 205L590 212M124 38L605 63M139 156L629 171M207 20V238M459 37L455 224"
        opacity=".3"
      />
    </svg>
  );
}
export default function Sketch({
  v,
  title,
  words,
  selected,
  pick,
  ask,
  onSave,
  record,
  marks,
  viewMark,
  mark,
}) {
  const { text, index } = visual(v, title);
  const [moving, move] = useState(false),
    [msg, say] = useState("");
  const slot = words[selected]?.source;
  const pts = v.points || positions[index];
  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      const c = document.createElement("canvas"),
        r = Math.min(1, 1440 / bitmap.width, 1000 / bitmap.height);
      c.width = bitmap.width * r;
      c.height = bitmap.height * r;
      c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
      onSave({
        picture: c.toDataURL("image/jpeg", 0.84),
        points: positions[3],
      });
      move(true);
      pick(0);
      say("");
    } catch {
      say("이미지를 읽을 수 없어요. 다른 파일을 선택하세요.");
    }
  }
  return (
    <div className="sketch">
      <div
        className="frame"
        onClick={(e) => {
          if (!moving || slot == null) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const pct = (n) => Math.max(6, Math.min(94, n * 100));
          onSave({
            points: pts.map((p, i) =>
              i === slot
                ? [
                    pct((e.clientX - rect.left) / rect.width),
                    pct((e.clientY - rect.top) / rect.height),
                  ]
                : p,
            ),
          });
        }}
      >
        <Artwork v={v} title={title} />
        {pts.map(([x, y], i) => (
          <button
            key={i}
            aria-label={"관찰 지점 " + (i + 1)}
            aria-pressed={slot === i}
            className="pin"
            style={{ left: x + "%", top: y + "%" }}
            onClick={(e) => {
              e.stopPropagation();
              pick(words.findIndex((w) => w.source === i));
            }}
          >
            {i + 1}
          </button>
        ))}
        {!moving &&
          marks.map((e) => (
            <button
              key={e.id}
              aria-label={e.label}
              title={e.label}
              className="pin customPoint"
              aria-pressed={mark?.id === e.id}
              onClick={() => viewMark(e)}
              style={{ left: e.xy[0] + "%", top: e.xy[1] + "%" }}
            >
              ✦
            </button>
          ))}
      </div>
      <div className="sktools">
        <span>{v.picture ? "내 이미지" : labels[index] + " 참고 스케치"}</span>
        <button
          onClick={() => {
            if (slot == null) pick(0);
            move(!moving);
          }}
        >
          {moving ? <Check /> : <Move />}
          {moving ? "완료" : "위치 조정"}
        </button>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                "가로 3:1 파노라마 한 장, 산업디자인 스케치와 스토리보드가 만나는 정교한 펜 드로잉. 따뜻한 아이보리 종이, 청회색 수채와 주홍색 포인트. 글자 없이 인물의 동작과 공간을 담는다. " +
                  text,
              );
              say("이미지 제작용 설명을 복사했어요.");
            } catch {
              say("복사 권한을 확인하세요.");
            }
          }}
        >
          <Copy />
          그림 설명
        </button>
        <label>
          <ImagePlus />
          그림 넣기
          <input type="file" accept="image/*" hidden onChange={upload} />
        </label>
      </div>
      {msg && <small onClick={() => say("")}>{msg}</small>}
      {moving ? (
        <p>번호를 선택한 뒤 그림에서 옮길 위치를 누르세요.</p>
      ) : slot == null ? (
        <p>그림 위 번호를 눌러 장면 속 단서를 살펴보세요.</p>
      ) : (
        <div className="observe">
          <strong>
            {slot + 1} · {mark?.label || words[selected].keyword}
          </strong>
          <button
            onClick={() =>
              ask(
                "‘" +
                  (mark?.label || words[selected].keyword) +
                  "’에 주목해서 " +
                  [
                    "이 사람의 행동을 더 자세히 보여줘.",
                    "이전과 달라진 감각을 묘사해 줘.",
                    "이제 하지 않아도 되는 행동을 보여줘.",
                  ][slot],
              )
            }
          >
            이 지점에서 질문하기
            <ArrowUpRight />
          </button>
          {!mark && record}
        </div>
      )}
    </div>
  );
}

export function visual(v, title) {
  const text = [v.start, v.change, v.end].map((b) => b.sentence).join(" ");
  const topic = text + " " + title;
  const index = /도서관|독서|책갈피/.test(topic)
    ? 2
    : /버스|환승|셔틀/.test(topic)
      ? 1
      : /냉장고|가전|매장|세탁기/.test(topic)
        ? 0
        : 3;
  return { text, index, points: v.points || positions[index] };
}
export function Artwork({ v, title }) {
  const { index, text } = visual(v, title);
  return (
    <>
      {" "}
      {v.picture ? (
        <img className="photo" src={v.picture} alt="직접 추가한 장면" />
      ) : index === 3 ? (
        <Outline text={text} />
      ) : (
        <div
          className="plate"
          style={{
            backgroundImage: "url(" + art + ")",
            backgroundPosition: "center " + [0, 50, 100][index] + "%",
          }}
        />
      )}
    </>
  );
}
