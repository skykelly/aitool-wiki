// Use concrete details from a generated observation before accepting a loose label.
const motifs = [
  ["잔물결", "잔물결"],
  ["물결", "물결"],
  ["웅음", "웅음"],
  ["발걸음", "발걸음"],
  ["손끝", "손끝"],
  ["손잡이", "손잡이"],
  ["눈금", "눈금"],
  ["책갈피", "책갈피"],
  ["밑줄", "밑줄"],
  ["기울", "귀 기울이기"],
  ["두리번", "두리번거림"],
  ["한숨", "한숨"],
  ["시선", "시선"],
  ["빈자리", "빈자리"],
  ["뛰지", "느린 걸음"],
  ["질문", "질문"],
  ["불빛", "불빛"],
  ["온기", "온기"],
  ["그림자", "그림자"],
  ["발자국", "발자국"],
  ["딸깍", "딸깍"],
  ["속삭", "속삭임"],
  ["발소리", "발소리"],
  ["손짓", "손짓"],
  ["진동", "진동"],
  ["모터", "모터"],
];
export function refine(result, { title, request }) {
  const { start, change, end } = result;
  const observations = [start, change, end];
  const original = observations.map((b) => b.sentence).join(" ");
  const prompt = title + " " + request;
  const shop = /매장|상점|가게/.test(prompt);
  const night = /밤|야간|심야/.test(request);
  const clock = night
    ? "밤 아홉 시"
    : /오전|아침/.test(request)
      ? "오전 열 시"
      : /저녁/.test(request)
        ? "저녁 일곱 시"
        : /오후/.test(request)
          ? "오후 세 시"
          : "어느 날";
  const customer = /혼자/.test(request) ? "혼자 매장에 들어온 손님" : "손님";
  const edit = (beat, sentence, keyword) =>
    Object.assign(beat, { sentence, keyword, edited: true });
  // Editorial alternatives for the handover's appliance-store scenario. Never amend saved user edits.
  if (shop && !/말고|빼고|제외|않게|아니라/.test(request)) {
    const product = [
      "세탁기",
      "냉장고",
      "청소기",
      "건조기",
      "공기청정기",
      "식기세척기",
    ].find((p) => request.includes(p) && original.includes(p));
    if (product && /작동|비교|시험|소리|소음|체험/.test(request)) {
      const two = /비교|두 대/.test(request);
      const sound = /소리|소음/.test(request);
      const action = sound
        ? "몸을 조금 숙여 귀를 기울인다"
        : "손끝으로 시험 운전 버튼을 누른다";
      edit(
        start,
        clock +
          ", " +
          customer +
          "이 " +
          product +
          (two ? " 두 대 사이에서 " : " 앞에서 ") +
          action +
          ".",
        sound ? "기울인 귀" : "시험 운전",
      );
      if (/웅음|모터/.test(change.sentence) && two && sound)
        edit(
          change,
          "한쪽 모터가 잠시 멎는다. 조금 전까지 한 덩어리로 들리던 소리에서 오른쪽 제품의 낮은 웅음만 남는다.",
          "남은 소리",
        );
      if (/잔물결|물컵/.test(original) && /세탁기/.test(product))
        edit(
          change,
          "탈수가 시작되자 투명한 진동 표시창에 가느다란 잔물결이 번진다. 회전이 느려지면서 물결도 잦아든다.",
          "보이는 진동",
        );
      if (
        /상담|질문/.test(title) &&
        !/화면 없이|말없이|음성|휴대폰|태블릿/.test(request) &&
        /질문|상담|점원|답변|답을|세탁기를 직접|세탁기 속/.test(original)
      ) {
        const detail = sound
          ? "“잠들 때도 이만큼 들릴까?”"
          : "“밤에 돌리면 아래층까지 울릴까?”";
        if (sound || product === "세탁기")
          edit(
            end,
            detail +
              " 손님은 점원을 찾는 대신 제품 옆에서 묻는다. 바로 옆 작은 화면에 집 구조에 따라 달라지는 " +
              (sound ? "소리" : "진동") +
              "의 차이가 나타난다.",
            "그 자리의 상담",
          );
      }
    }
  }
  const seen = new Set();
  for (const b of observations) {
    const tags = b.keyword
      .split(/[,，#]/)
      .map((t) => t.trim())
      .filter(
        (t) =>
          t &&
          t.length < 13 &&
          !/(하는|지는|있는|되는|처럼|에서|으로|느껴|이다|하는 순간|했다|한다)$/.test(
            t,
          ),
      );
    const grounded = motifs
      .filter(
        ([stem]) =>
          b.sentence.includes(stem) &&
          (stem !== "기울" || b.sentence.includes("귀")),
      )
      .map((x) => x[1]);
    const words = b.edited
      ? [b.keyword]
      : [...grounded, ...tags.filter((t) => b.sentence.includes(t)), ...tags];
    const unique = [...new Set(words)].filter((w) => !seen.has(w)).slice(0, 2);
    if (unique.length) {
      b.keyword = unique.join(", ");
      unique.forEach((t) => seen.add(t));
    }
  }
  if (observations.some((b) => b.edited)) result.guided = true;
  if (result.guided) result.original = original;
  if (result.guided || result.question.includes("주변에 있는 사람"))
    result.question =
      "‘" +
      change.keyword.split(",")[0] +
      "’이 드러난 순간을 더 자세히 볼까요? 바꾸고 싶은 행동이나 소리를 알려주세요.";
  return result;
}
