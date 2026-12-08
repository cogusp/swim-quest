// 사이트 빌드: 데이터 검사 → src/template.html 에 데이터를 넣어 dist/ 에 배포 파일 생성
// 사용: node tools/build.js
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { check } = require("./check");

const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const json = f => JSON.parse(read(f));

const { errors, warns } = check();
warns.forEach(w => console.log(w));
if (errors.length) {
  errors.forEach(e => console.log(e));
  console.error(`\n데이터 검사 오류 ${errors.length}건 — 빌드를 중단합니다.`);
  process.exit(1);
}

// 최종 업데이트 날짜: 마지막 커밋 날짜(없으면 오늘, 한국 시간)
let updated, commit = "";
try {
  updated = execSync("git log -1 --format=%cd --date=format:%Y-%m-%d", { cwd: ROOT }).toString().trim();
  commit = execSync("git log -1 --format=%h", { cwd: ROOT }).toString().trim();
} catch (e) { /* git 이 없을 때 */ }
if (!updated) updated = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

const W = json("src/data/written.json");
const O = json("src/data/oral.json");
const S = json("src/data/study.json");
const N = json("src/data/notices.json");
const SCHED = json("src/data/schedule.json");

// 템플릿이 쓰는 형태로 변환 (<, > 는 \u003c 로 바꿔 </script> 조기 종료를 막는다)
const js = v => JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/\u2028|\u2029/g, "");
const WRITTEN = Object.fromEntries(Object.entries(W).map(([s, l]) => [s, l.map(x => [x.q, x.options, x.explanation])]));
const META = {};
Object.values(W).flat().forEach(x => { META[x.id] = { basis: x.basis, source: x.source, reviewed: x.reviewed || "" }; });
const ORAL = O.map(x => ({ cat: x.cat, q: x.q, pts: x.points, model: x.model, src: x.basis, reviewed: x.reviewed || "" }));
const data = [
  `const WRITTEN=${js(WRITTEN)};`,
  `const WMETA=${js(META)};`,
  `const ORAL=${js(ORAL)};`,
  `const STUDY=${js(S.study)};`,
  `const SWIM_STUDY=${js(S.swim)};`,
  `const NOTICES=${js(N)};`,
  `const SCHEDULE=${js({ targets: SCHED.targets, pattern: SCHED.pattern, patternBasis: SCHED.patternBasis, history: SCHED.history })};`,
  `const BUILD=${js({ updated, commit, version: N[0].version, schedAsOf: "2026-12-07", repo: "https://github.com/cogusp/swim-quest", boardIssue: 1 })};`,
].join("\n");

let html = read("src/template.html").replace("/*DATA*/", () => data);
const out = path.join(ROOT, "dist");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "index.html"), html);
for (const f of ["icon.svg", "manifest.webmanifest", ".nojekyll"]) {
  if (fs.existsSync(path.join(ROOT, "public", f))) fs.copyFileSync(path.join(ROOT, "public", f), path.join(out, f));
}
const n = Object.values(W).reduce((a, l) => a + l.length, 0);
console.log(`\n빌드 완료: dist/index.html (필기 ${n}문항, 구술 ${O.length}문항, 최종 업데이트 ${updated})`);
