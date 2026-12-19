import { getLlama, LlamaCompletion } from "node-llama-cpp";
const llama = await getLlama({ gpu: false, build: "never" });
const model = await llama.loadModel({
  modelPath: process.env.MODEL || "models/q35.gguf",
});
const context = await model.createContext({ contextSize: 4096, threads: 2 });
const generator = new LlamaCompletion({
  contextSequence: context.getSequence(),
});
const beat = {
  type: "object",
  properties: {
    sentence: { type: "string", minLength: 8, maxLength: 110 },
    keyword: { type: "string", minLength: 1, maxLength: 15 },
  },
};
const grammar = await llama.createGrammarForJsonSchema({
  type: "object",
  properties: { start: beat, change: beat, end: beat },
});
const instruction = `당신은 한국어로 짧은 이야기를 씁니다. 아래 아이디어가 현실이 된 2032년, 주인공 한 명이 겪는 구체적인 경험을 3문장으로 써 주세요. 첫 문장은 장소와 시간과 한 사람의 행동, 두 번째는 뜻밖의 변화, 세 번째는 주인공이 실제로 하는 행동을 묘사하세요. 각 문장의 keyword는 감각, 사물, 행동을 나타내는 두세 단어입니다. 기획 의도를 그대로 반복하지 마세요. 한국어 일상 표현으로 쓰세요.`;
function hint(input) {
  const ideas = [];
  const lens = [
    [/밤|야간|심야/, "늦은 밤, 주변은 어둡고 고요하다."],
    [
      /소음|소리|저소음/,
      "방 안의 생활 소음을 줄이자 평소에는 들리지 않던 미세한 차이가 귀에 들어온다.",
    ],
    [
      /세탁기/,
      "탈수가 시작되자 세탁기 위 물컵에 잔물결이 인다. 물컵으로 진동을 눈으로 비교한다.",
    ],
    [/냉장고/, "모터가 잠시 멎는 찰나, 다른 쪽에서만 낮은 웅음이 남는다."],
    [
      /매장|가게|쇼핑/,
      "매장 손님이 점원을 찾아 두리번거리지 않고 제품 옆에서 질문에 대한 답을 얻는다.",
    ],
    [
      /환승/,
      "승객이 도착하자 기다리던 연결편 문이 열린다. 승객은 뛰지 않는다.",
    ],
    [
      /도서관/,
      "손가락이 멈춘 페이지 모서리에 지난번 마지막으로 읽은 문장이 비친다.",
    ],
    [
      /회의|보고서/,
      "각자 읽을 자료에 변경된 문장만 남는다. 회의 시작과 동시에 첫 질문부터 꺼낸다.",
    ],
    [
      /식당|급식|점심/,
      "배식 줄이 있던 자리에는 식탁이 놓여 있고, 주방에서 따뜻한 그릇이 나온다.",
    ],
    [
      /고장|가전 케어/,
      "작은 부품에서 평소와 다른 소리가 나자, 수리가 필요한 위치만 조용히 표시된다.",
    ],
    [/병원|진료/, "환자의 대기와 이동에 주목한다."],
    [/돌봄|육아/, "보호자와 아이가 시선을 주고받는 순간을 묘사한다."],
  ];
  for (const [pattern, idea] of lens) if (pattern.test(input)) ideas.push(idea);
  return ideas.slice(0, 4).join(" ");
}
export async function write(
  { turns, scene, request, question: asked },
  onTextChunk,
  signal,
) {
  const msg = (role, text) =>
    "<|im_start|>" + role + "\n" + text.replaceAll("<|", "") + "<|im_end|>\n";
  const reset = /바꿔|바꾸|변경|다시|대신/.test(request);
  const previous = scene && !reset ? "이전 장면: " + scene + "\n" : "";
  const user =
    "기획 의도: " +
    turns[0] +
    "\n" +
    previous +
    (asked && request.length < 13 ? "앞 질문: " + asked + "\n" : "") +
    "연출 힌트: " +
    hint(request + " " + turns[0]) +
    "\n이번에 촬영할 장면: " +
    request;
  const prompt =
    msg("system", instruction) +
    msg("user", user) +
    "<|im_start|>assistant\n<think>\n\n</think>\n\n";
  const tokens = model.tokenize(prompt, true);
  if (tokens.length > 3440) throw Error("length");
  const out = await generator.generateCompletion(tokens, {
    grammar,
    temperature: 0.35,
    topP: 0.92,
    repeatPenalty: { penalty: 1.06, lastTokens: 76 },
    maxTokens: 600,
    onTextChunk,
    signal,
  });
  const { start, change, end } = grammar.parse(out);
  for (const b of [start, change, end]) {
    b.sentence = b.sentence
      .trim()
      .replace(/(\d) (년|월|일|시|분|초|층|번)/g, "$1$2")
      .replace(/주인공/g, "지민");
    b.keyword = b.keyword
      .trim()
      .replace(/^#+/, "")
      .replace(/(\d) (년|월|일|시|분|초|층|번)/g, "$1$2");
  }
  const question = [
    "‘" +
      change.keyword +
      "’이 드러나는 순간, 주변에 있는 사람에게는 어떤 소리가 들릴까요?",
    "‘" + end.keyword + "’ 직전에 예전이라면 꼭 해야 했을 일은 무엇인가요?",
    "같은 순간을 다른 사람의 눈으로 본다면 누구를 따라가 볼까요?",
    "‘" + start.keyword + "’ 대신 등장했으면 하는 사물이나 행동이 있을까요?",
  ][(turns.length - 1) % 4];
  return { start, change, end, question };
}
