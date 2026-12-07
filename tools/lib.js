// 공통 함수: 문장 정규화와 지문(fingerprint) 계산
// 기출 원문은 저장소에 두지 않고, 원문에서 만든 짧은 조각의 해시만 tools/exam-fingerprints.json 에 둔다.
const crypto = require("crypto");

const SHINGLE = 10; // 정규화한 글자 10자 단위로 비교

function normalize(s) {
  return String(s || "")
    .normalize("NFC")
    .replace(/[^0-9A-Za-z가-힣]/g, "") // 공백·문장부호·기호 제거
    .toLowerCase();
}

function shingles(s) {
  const t = normalize(s);
  const out = new Set();
  for (let i = 0; i + SHINGLE <= t.length; i++) {
    out.add(crypto.createHash("sha1").update(t.slice(i, i + SHINGLE)).digest("hex").slice(0, 12));
  }
  return out;
}

// 새 문장의 조각 중 기준 집합에 있는 비율
function overlap(text, ref) {
  const sh = shingles(text);
  if (!sh.size) return 0;
  let hit = 0;
  sh.forEach(h => { if (ref.has(h)) hit++; });
  return hit / sh.size;
}

// 기준 집합과 연속으로 겹치는 가장 긴 구간의 글자 수 (정규화 기준)
// "~에 대한 설명으로 옳지 않은 것은?" 같은 짧은 상투 표현은 짧게 나오고,
// 문장을 그대로 옮기면 길게 나온다.
function longestRun(text, ref) {
  const t = normalize(text);
  let best = 0, run = 0;
  for (let i = 0; i + SHINGLE <= t.length; i++) {
    const h = crypto.createHash("sha1").update(t.slice(i, i + SHINGLE)).digest("hex").slice(0, 12);
    if (ref.has(h)) { run++; best = Math.max(best, run); } else run = 0;
  }
  return best ? best + SHINGLE - 1 : 0;
}

module.exports = { normalize, shingles, overlap, longestRun, SHINGLE };
