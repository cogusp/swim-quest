# 수영 지도사 퀘스트

2급 생활스포츠지도사(수영) 준비용 **비공식** 학습 사이트입니다. 국민체육진흥공단·대한체육회와 관계가 없습니다.

👉 **사이트: https://cogusp.github.io/swim-quest/**

## 기능

- **학습하기**: 필기(과목별·섞어서)·구술 선택 → 필기 7과목 핵심 요약과 개념 카드, 구술 분야별 모범 답안, 실기 구간별 기술·턴·훈련 계획
- **모의고사**: 필기(과목별 또는 섞어서 실전)·구술(모의면접·분야별), 실전 모의고사(5과목 100문항·100분), 과목별 연습(바로 채점), 오답노트
- **구술**: 질문 48개, 모의면접(90초 답변 + 핵심 요소 자가 채점), 분야별 연습
- **실기**: IM 100m 페이스 계산기, 실격 방지 체크리스트, 훈련 일지(기록 추이 그래프)
- **내 데이터**: 로그인 없이 브라우저에 저장, 백업 파일 저장·공유·불러오기, 백업 알림
- **시험 일정**: 지난 해 실제 일정과 매년 예상 시기 (`src/data/schedule.json`의 history·pattern)

## 폴더 구조

```
src/template.html        화면 (HTML·CSS·JS)
src/data/written.json    필기 문항 (과목별 20문항)
src/data/oral.json       구술 질문
src/data/study.json      학습 요약·실기 자료
src/data/schedule.json   홈 D-Day 목표 일정 (공고 나오면 날짜 수정 + status "확정")
src/data/notices.json    공지사항·버전 (맨 앞이 최신)
public/                  아이콘, 앱 설정
tools/check.js           문항 검사기 (형식·출처·기출 유사도·금지 표현)
tools/build.js           검사 후 dist/index.html 생성
tools/exam-fingerprints.json  기출 유사도 비교용 지문 (원문 아님, 해시만 저장)
.github/workflows/deploy.yml  main 에 올리면 검사 → 배포
```

## 수정하고 배포하기

```bash
node tools/build.js        # 검사 + 빌드 → dist/index.html 을 브라우저로 열어 확인
git add -A && git commit -m "내용" && git push
```

main 브랜치에 올리면 GitHub Actions가 검사를 다시 하고, 통과하면 사이트에 배포합니다. 검사에서 오류가 나면 배포되지 않습니다. 화면의 '최종 업데이트' 날짜는 마지막 커밋 날짜로 자동 표시됩니다.

문항을 추가할 때는 [문항 작성·등록 원칙](CONTRIBUTING.md)을 먼저 읽어 주세요.

## 개인정보

서버가 없고 아무 정보도 수집하지 않습니다. 모든 기록은 이용자의 브라우저(localStorage)에만 저장됩니다. 글꼴은 jsDelivr CDN에서 불러옵니다.
