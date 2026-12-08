// 문제 데이터 검사기
// 사용: node tools/check.js   (오류가 있으면 종료 코드 1 → 배포가 멈춘다)
// 검사 항목
//  1. 형식: 필수 칸, 보기 4개, 정답 번호, 해설
//  2. 출처: source 는 "자체작성" 또는 "공식자료(이용허락)" 만 허용. 공식자료면 license·ref 필수
//  3. 기출 원문 유사도: 2019년 필기 기출에서 만든 지문과 연속 28자 이상 같거나, 40자 이상 문장의 절반 이상이 같으면 오류 (24자 이상은 경고)
//  4. 금지 표현: 유료 자료·저작권 표시 문구가 내용에 들어 있으면 오류
//  5. HTML 태그 금지, 길이 제한, 중복 문항
const fs = require("fs");
const path = require("path");
const { normalize, longestRun, overlap } = require("./lib");

const ROOT = path.join(__dirname, "..");
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));

const SOURCES = ["자체작성", "공식자료(이용허락)"];
const FORBIDDEN = ["해피캠퍼스", "happycampus", "크몽", "kmong", "에듀윌", "시대에듀", "해커스", "무단전재", "무단 전재", "무단복제", "저작권자", "ⓒ", "©", "all rights reserved"];
const RUN_ERROR = 28, RUN_WARN = 24;      // 연속으로 같은 글자 수
const RATIO_ERROR = 0.5, RATIO_MIN_LEN = 40; // 40자 이상인 문장의 절반 이상이 기출 조각과 같으면 오류 (여러 조각을 이어 붙인 경우)

function check() {
  const errors = [], warns = [];
  const err = (id, m) => errors.push(`✘ [${id}] ${m}`);
  const warn = (id, m) => warns.push(`△ [${id}] ${m}`);
  const ref = new Set(read("tools/exam-fingerprints.json").hashes);
  const seen = new Map();

  const common = (id, x, fields) => {
    if (!SOURCES.includes(x.source)) err(id, `source 는 ${SOURCES.join(" 또는 ")} 이어야 합니다 (현재: ${x.source || "없음"})`);
    if (x.source === "공식자료(이용허락)") {
      if (!x.license) err(id, "공식자료는 license(예: 공공누리 제1유형) 칸이 필요합니다");
      if (!/^https:\/\//.test(x.ref || "")) err(id, "공식자료는 ref(https:// 로 시작하는 원문 주소) 칸이 필요합니다");
    }
    if (!x.basis) err(id, "basis(작성 근거) 칸이 비어 있습니다");
    if (x.reviewed && !/^\d{4}-\d{2}-\d{2}$/.test(x.reviewed)) err(id, "reviewed 는 YYYY-MM-DD 형식이어야 합니다");
    for (const t of fields) {
      const s = String(t || "");
      if (/<[a-z!\/][^>]*>/i.test(s)) err(id, "HTML 태그는 쓸 수 없습니다");
      const low = s.toLowerCase();
      for (const w of FORBIDDEN) if (low.includes(w.toLowerCase())) err(id, `금지 표현 "${w}" 이(가) 들어 있습니다 (유료 자료·저작권 표시 문구)`);
      if (x.source !== "공식자료(이용허락)") {
        const run = longestRun(s, ref);
        const ratio = normalize(s).length >= RATIO_MIN_LEN ? overlap(s, ref) : 0;
        if (run >= RUN_ERROR) err(id, `기출 원문과 연속 ${run}자가 같습니다. 문장을 직접 새로 써 주세요: "${s.slice(0, 40)}…"`);
        else if (ratio >= RATIO_ERROR) err(id, `문장의 ${Math.round(ratio * 100)}%가 기출 원문 조각과 같습니다. 문장을 직접 새로 써 주세요: "${s.slice(0, 40)}…"`);
        else if (run >= RUN_WARN) warn(id, `기출 원문과 연속 ${run}자가 같습니다 (용어·상투 표현이면 괜찮음): "${s.slice(0, 40)}…"`);
      }
    }
    const key = normalize(x.q);
    if (seen.has(key)) err(id, `${seen.get(key)} 과(와) 같은 문제입니다`);
    else seen.set(key, id);
  };

  const W = read("src/data/written.json");
  const ids = new Set();
  for (const [subj, list] of Object.entries(W)) {
    if (list.length < 20) warn(subj, `문항이 ${list.length}개입니다. 실전 모의고사는 과목당 20문항이 필요합니다`);
    list.forEach((x, i) => {
      const id = x.id || `${subj}#${i}`;
      if (x.id !== `${subj}#${i}`) err(id, `id 는 "${subj}#${i}" 이어야 합니다 (순서대로 번호)`);
      if (ids.has(id)) err(id, "id 가 중복됩니다"); ids.add(id);
      if (!x.q || x.q.length < 8 || x.q.length > 300) err(id, "문제(q)는 8~300자여야 합니다");
      if (!Array.isArray(x.options) || x.options.length !== 4) err(id, "보기(options)는 4개여야 합니다");
      else {
        if (new Set(x.options.map(normalize)).size !== 4) err(id, "보기 4개가 서로 달라야 합니다");
        x.options.forEach(o => { if (!o || o.length > 150) err(id, "보기는 1~150자여야 합니다"); });
      }
      if (x.answer !== 0) err(id, "answer 는 0 이어야 합니다 (정답을 첫 번째 보기에 적고, 화면에서 섞습니다)");
      if (!x.explanation || x.explanation.length < 10) err(id, "해설(explanation)을 10자 이상 써 주세요");
      common(id, x, [x.q, ...(x.options || []), x.explanation]);
    });
  }

  const CATS = ["규정", "이론", "지도방법", "안전"];
  read("src/data/oral.json").forEach((x, i) => {
    const id = x.id || `o${i}`;
    if (x.id !== `o${i}`) err(id, `id 는 "o${i}" 이어야 합니다`);
    if (!CATS.includes(x.cat)) err(id, `cat 은 ${CATS.join("·")} 중 하나여야 합니다`);
    if (!x.q || x.q.length < 8) err(id, "질문(q)이 너무 짧습니다");
    if (!Array.isArray(x.points) || x.points.length < 2 || x.points.length > 6) err(id, "핵심 요소(points)는 2~6개여야 합니다");
    if (!x.model || x.model.length < 20) err(id, "모범 답안(model)을 20자 이상 써 주세요");
    common(id, x, [x.q, ...(x.points || []), x.model]);
  });

  // 공지사항: 최신 버전이 맨 앞, 버전 번호 형식, 날짜 형식
  const N = read("src/data/notices.json");
  if (!Array.isArray(N) || !N.length) err("공지", "notices.json 에 공지가 하나 이상 있어야 합니다");
  else {
    const vnum = v => v.split(".").map(Number).reduce((a, x) => a * 1000 + x, 0);
    N.forEach((n, i) => {
      const id = `공지 v${n.version}`;
      if (!/^\d+\.\d+\.\d+$/.test(n.version || "")) err(id, "version 은 1.2.3 형식이어야 합니다");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date || "")) err(id, "date 는 YYYY-MM-DD 형식이어야 합니다");
      if (!n.title || !Array.isArray(n.items) || !n.items.length) err(id, "title 과 items(1개 이상)가 필요합니다");
      [n.title, ...(n.items || [])].forEach(t => { if (/<[a-z!\/][^>]*>/i.test(String(t))) err(id, "HTML 태그는 쓸 수 없습니다"); });
      if (i && vnum(N[i - 1].version) <= vnum(n.version)) err(id, "최신 버전이 맨 앞에 오도록 내림차순으로 적어 주세요");
    });
  }

  // D-Day 일정: key 중복, 날짜 형식, 상태 값
  const SC = read("src/data/schedule.json");
  const keys = new Set();
  (SC.targets || []).forEach(t => {
    const id = `일정 ${t.key || "?"}`;
    if (!/^[a-z]+$/.test(t.key || "") || t.key === "custom") err(id, "key 는 영문 소문자이고 custom 이 아니어야 합니다");
    if (keys.has(t.key)) err(id, "key 가 중복됩니다"); keys.add(t.key);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date || "") || isNaN(new Date(t.date))) err(id, "date 는 YYYY-MM-DD 형식이어야 합니다");
    if (!["예상", "확정"].includes(t.status)) err(id, "status 는 예상 또는 확정 이어야 합니다");
    if (!t.label || !t.short) err(id, "label 과 short 가 필요합니다");
  });
  if (!keys.size) err("일정", "schedule.json 에 targets 가 하나 이상 있어야 합니다");
  (SC.pattern || []).forEach((r, i) => { if (!r.step || !r.when) err(`일정 pattern #${i}`, "step 과 when 이 필요합니다"); });
  let prevY = Infinity;
  (SC.history || []).forEach(y => {
    const id = `지난 일정 ${y.year}`;
    if (!Number.isInteger(y.year) || y.year >= prevY) err(id, "year 는 정수이고 최신 연도가 맨 앞에 오도록 내림차순이어야 합니다");
    prevY = y.year;
    if (!y.source) err(id, "source(출처)가 필요합니다");
    if (y.url && !/^https:\/\//.test(y.url)) err(id, "url 은 https:// 로 시작해야 합니다");
    if (typeof y.official !== "boolean") err(id, "official 은 true(공식) 또는 false(참고) 여야 합니다");
    if (!Array.isArray(y.rows) || !y.rows.length || y.rows.some(r => !r.step || !r.date)) err(id, "rows 는 step·date 를 가진 항목이 하나 이상 필요합니다");
  });

  return { errors, warns };
}

if (require.main === module) {
  const { errors, warns } = check();
  warns.forEach(w => console.log(w));
  errors.forEach(e => console.log(e));
  console.log(`\n검사 결과: 오류 ${errors.length}건, 경고 ${warns.length}건`);
  process.exit(errors.length ? 1 : 0);
}
module.exports = { check };
