"use strict";
const $ = (id) => document.getElementById(id);
const { 계산, 안내글, 장부용, 기록, 되살리기, 고쳐잇기, 가져오기, 조건표, 걷는달, 시작됨, 금액찾기, 원 } = 총무;
const { 색들, 그림, 모임그림, 빈모임, 떼자료, 총무맞춤, 통장검사 } = 모임함;
const 저장이름 = "옥총무.v2", 옛이름 = "모임총무.v1"; // 옛이름은 모임이 하나뿐이던 때의 저장
const 새id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const 숫자 = (s) => Number(String(s).replace(/\D/g, "").slice(0, 10)) || 0;
const 쉼표 = (n) => (n ? n.toLocaleString("ko-KR") : "");
const 오늘 = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const 새차수 = (참석 = []) => ({ 장소: "", 금액: 0, 결제: "통장", 참석: [...참석], 찬조: [], 영수증: [] });
const 새조건 = (이름, 금액) => ({ id: 새id(), 이름, 금액, 주기: 1, 첫달: 1 });
const 기본조건 = () => [새조건("상조", 10000), 새조건("예비", 10000)];
const 빈자료 = () => ({ 예시: false, 모임일: 오늘(), 조건: 기본조건(), 걷기: {}, 회원: [], 차수: [새차수()], 입금: {}, 지난모임: [] });
const 예시자료 = () => ({
  예시: true, 모임일: "2027-01-09", 조건: 기본조건(), 걷기: {}, 입금: {},
  회원: [["a", "김하늘", 0, "회장"], ["b", "이바다", 0], ["c", "박나무", 10000], ["d", "최구름", 0], ["e", "정노을", -20000, "총무"], ["f", "한별", 0]].map(([id, 이름, 이전, 직책 = "회원"]) => ({ id, 이름, 이전, 직책 })),
  차수: [
    { ...새차수(["a", "b", "c", "d", "e"]), 장소: "숯불마당", 금액: 200000, 결제: "b" },
    { ...새차수(["a", "b", "c"]), 장소: "골목맥주", 금액: 60000, 찬조: [{ 이름: "게스트 오솔길", 금액: 30000, 받은곳: "통장" }] },
  ],
  지난모임: [
    ["2026-12-05", [["청기와식당", 240000, 6, 40000], ["은하수노래방", 50000, 4, 12500]]],
    ["2026-11-07", [["솔밭갈비", 235000, 5, 47000]]],
    ["2026-10-03", [["들깨칼국수", 72000, 6, 12000]]],
  ].map(([날짜, 차]) => ({ id: 날짜, 날짜, 글: "", 사람: [], 차수: 차.map(([장소, 금액, 인원, 몫]) => ({ 장소, 금액, 인원, 몫, 찬조합: 0, 영수증: [] })) })),
});

/* 통장에는 모임이 여러 개 들어 있고, 자료는 그 가운데 지금 보는 모임의 것이다 */
let 통장, 자료, 결과, 화면 = "home", 온곳 = "", 볼사진 = null;
const 지금모임 = () => 통장.모임.find((g) => g.id === 통장.지금);
const 새통장 = (g) => ({ 지금: g.id, 메인: g.id, 백업일: "", 모임: [g] });
let 못읽음 = false;
// 내 모임이 아직 없으면 예시 대신 모임 만들기를 권하는 첫 화면을 보여 준다. 예시를 고르면 앱을 닫을 때까지 둘러볼 수 있다
let 구경 = false;
const 처음 = () => !구경 && 통장.모임.every((g) => g.자료.예시);
// 첫 모임이 생기면 그 모임이 메인이 되고, 손대지 않은 예시는 치운다
function 첫모임(새것) {
  if (!통장.모임.find((g) => g.id === 통장.메인).자료.예시) return;
  const 꼴 = (d) => JSON.stringify([d.회원.map((m) => [m.이름, m.이전]), d.차수, d.입금, d.지난모임.map((p) => p.날짜)]), 본 = 꼴(예시자료());
  통장.메인 = 새것.id;
  통장.모임 = 통장.모임.filter((g) => !g.자료.예시 || 꼴(g.자료) !== 본);
}
(function 통장열기() {
  const 글 = localStorage.getItem(저장이름);
  let 첫 = null;
  try {
    if (글) { 통장 = JSON.parse(글); if (지금모임().자료.회원 && 통장.모임.every((g) => g.자료.차수)) return; }
    첫 = JSON.parse(localStorage.getItem(옛이름)); // 모임이 하나뿐이던 때의 자료는 첫 모임이 된다
  } catch { 못읽음 = true; }
  if (글) { 못읽음 = true; localStorage.setItem("옥총무.못읽은자료", 글); }
  통장 = 새통장(빈모임(새id(), 첫 && !첫.예시 ? "우리 모임" : "예시 모임", 첫 || 예시자료(), 첫 ? { 옛것: true } : { 색: 1 }));
})();
if (!location.hash && !지금모임().자료.수정) 통장.지금 = 통장.메인; // 앱을 새로 열면 메인 모임부터 보인다
통장.모임.forEach((g) => { if (g.자료.예시 && !g.색) g.색 = 1; 옮기기(g.자료); 총무맞춤(g); });
자료 = 지금모임().자료;
// 예전 판에서 저장한 자료를 지금 모양으로 바꾼다
function 옮기기(d) {
  d.지난모임 ??= d.예시 ? 예시자료().지난모임 : [];
  d.걷기 ??= {};
  if (!d.조건) { const f = d.월회비 ?? 20000; d.조건 = f === 20000 ? 기본조건() : f ? [새조건("상조·예비", f)] : []; }
  delete d.월회비;
  return d;
}

/* 영수증 사진은 크기가 커서 브라우저 안 사진 보관함(IndexedDB)에 따로 둔다 */
const 사진함 = new Promise((ok, no) => {
  const q = indexedDB.open("모임총무", 1);
  q.onupgradeneeded = () => q.result.createObjectStore("영수증");
  q.onsuccess = () => ok(q.result);
  q.onerror = () => no(q.error);
});
사진함.catch(() => {});
async function 사진(일, ...값) {
  const db = await 사진함;
  return new Promise((ok, no) => {
    const t = db.transaction("영수증", 일 === "get" ? "readonly" : "readwrite");
    const q = t.objectStore("영수증")[일](...값);
    t.oncomplete = () => ok(q.result);
    t.onerror = t.onabort = () => no(t.error);
  });
}
async function 줄이기(파일, 최대 = 1600) {
  const url = URL.createObjectURL(파일);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const 배 = Math.min(1, 최대 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * 배);
    c.height = Math.round(img.naturalHeight * 배);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    if (!b) throw new Error("사진 변환 실패");
    return b;
  } finally { URL.revokeObjectURL(url); }
}
const 주소들 = new Map();
async function 사진주소(id) {
  if (!주소들.has(id)) {
    const b = await 사진("get", id);
    if (b) 주소들.set(id, URL.createObjectURL(b));
  }
  return 주소들.get(id);
}
async function 사진버리기(ids) {
  for (const id of ids) {
    await 사진("delete", id);
    if (주소들.has(id)) URL.revokeObjectURL(주소들.get(id));
    주소들.delete(id);
  }
}

let 알림시계;
function 알림(글) { $("toast").textContent = 글; clearTimeout(알림시계); 알림시계 = setTimeout(() => ($("toast").textContent = ""), 3000); }
function 저장() {
  지금모임().자료 = 자료;
  try { localStorage.setItem(저장이름, JSON.stringify(통장)); } catch { 알림("저장하지 못했습니다. 기기의 저장 공간을 확인해 주세요."); }
}
const 고르기 = (값) => [["통장", "회비 통장"], ...자료.회원.map((m) => [m.id, m.이름])]
  .map(([v, t]) => `<option value="${esc(v)}"${v === 값 ? " selected" : ""}>${esc(t)}</option>`).join("");

const 모두 = (차수) => 차수.reduce((s, c) => s + c.금액, 0);
const 날 = (s) => { const [, m, d] = (s || "").split("-").map(Number); return m ? `${m}월 ${d}일` : "날짜 없음"; };
const 모든차수 = (d = 자료) => [...d.차수, ...(d.수정?.본.차수 || []), ...d.지난모임.flatMap((p) => [...p.차수, ...(p.원본?.차수 || [])])];
const 달 = (s) => Number((s || "").slice(5, 7));
const 다음달 = (s) => { const [y, m] = s.split("-").map(Number); return `${y + Math.floor(m / 12)}-${String(m % 12 + 1).padStart(2, "0")}`; };
// 취소한 달은 날짜가 없으므로 달만 적는다
const 기록이름 = (p) => (p.차수.length ? `${날(p.날짜)} 모임` : `${달(p.날짜)}월`);
const 날짜순 = (목록) => [...목록].sort((a, b) => (a.날짜 < b.날짜 ? 1 : a.날짜 > b.날짜 ? -1 : 0));
// 내역 추가로 여는 모임의 날짜. 비어 있는 모임에 적어 둔 날짜가 지나간 달이 아니면 그대로 쓰고, 아니면 오늘이다. 앞 모임보다 빠를 수는 없다
function 새날() {
  const 이미 = 시작됨(자료), 끝 = 이미 ? 자료.모임일 : 날짜순(자료.지난모임)[0]?.날짜 || "", 이 = 자료.모임일;
  if (!이미 && 이 >= 끝 && 이.slice(0, 7) >= 오늘().slice(0, 7)) return 이;
  return 끝 > 오늘() ? 끝 : 오늘();
}
const 첫날 = (월) => (오늘().startsWith(월) ? 오늘() : `${월}-01`);
const 걷은글 = (걷은돈) => { const k = Object.keys(걷은돈 || {}); return k.length ? `${k.join("·")} ${원(k.reduce((s, n) => s + 걷은돈[n], 0))}` : ""; };
const 화살 = 그림("M9 5l7 7-7 7"), 체크 = 그림("M5 12.500l4.500 4.500L19 7.500");
const 직책글 = (m) => [m?.직책 === "회장" && "회장", m && m.id === 지금모임().총무 && "총무"].filter(Boolean).join(" 겸 ");
const 직책표 = (m) => (직책글(m) ? `<span class="role">${직책글(m)}</span>` : "");
// 밴드 글을 보낸 뒤 비용이나 참석이 바뀌면 다시 보내야 하므로, 보낼 때의 금액을 적어 두고 견준다
const 글열쇠 = () => JSON.stringify([자료.모임일, 결과.월회비, 결과.차수.map((c) => [c.금액, c.찬조합, c.참석.length])]);

// 지난 모임을 고치는 동안에는 모임 내역이 비어 있어도 걷는 돈만 있는 달로 계산한다
const 볼자료 = () => (자료.수정 ? { ...자료, 모임없음: !시작됨(자료), 지난모임: 자료.지난모임.filter((_, k) => k !== 자료.수정.자리) } : 자료);
const 쓸수 = () => !!자료.수정 || 시작됨(자료);

// 밴드 글과 낼 돈 화면에 보일 글. 이번 달에 넣은 것이 없으면 마지막으로 정산한 달의 글이다
// 예전에 마감한 모임의 글도 지금 모양으로 다시 쓴다. 그때 자료를 되살릴 수 없거나 금액이 다르면 저장된 글 그대로 둔다
function 지난글(p) {
  const 원본 = p.글 && 되살리기(p, 회원찾기());
  if (!원본) return p.글;
  const r = 계산(원본);
  return !r.오류.length && r.사람.length === p.사람.length && r.사람.every((x, k) => x.이름 === p.사람[k].이름 && x.잔액 === p.사람[k].잔액) ? 안내글(원본, r) : p.글;
}
function 보일글() {
  if (쓸수()) return 결과.오류.length ? null : { 때: `${날(자료.모임일)} 모임`, 글: 안내글(볼자료(), 결과), 장부: 장부용(볼자료(), 결과) };
  const p = 자료.지난모임.find((x) => x.글);
  return p ? { 지난: p, 때: 기록이름(p), 글: 지난글(p), 장부: p.장부 } : null;
}
/* 계산해서 바뀌는 곳만 다시 그린다. 입력 중인 칸은 건드리지 않는다 */
function 다시계산() {
  저장();
  결과 = 계산(볼자료());
  const 쓴돈 = 모두(결과.차수);
  if (["cost", "text"].includes(화면)) $("headline").textContent = 쓸수() ? `${지금모임().이름}, ${날(자료.모임일)} ${원(쓴돈)}` : 지금모임().이름;
  $("sample").hidden = !자료.예시 || 처음();
  let 오류 = 결과.오류, 주의 = 결과.주의;
  if (화면 === "members") { 오류 = 오류.filter((t) => t.startsWith("이름")); 주의 = []; }
  else if (!["home", "cost", "pay", "text"].includes(화면)) 오류 = 주의 = [];
  else if (!시작됨(자료)) 오류 = [];
  $("problems").innerHTML = 오류.map((t) => `<p>${esc(t)}</p>`).join("") + 주의.map((t) => `<p class="soft">${esc(t)}</p>`).join("");
  결과.차수.forEach((c, i) => {
    const 칸 = document.querySelector(`[data-share="${i}"]`);
    if (칸) 칸.innerHTML = `${c.찬조합 ? `${원(c.금액)} - 찬조 ${원(c.찬조합)}<br>` : ""}${원(c.나눌돈)} ÷ ${c.참석.length}명 = <strong>1인 ${원(c.몫)}</strong>`;
  });
  낼돈그리기();
  올릴알림();
  const 글 = 보일글();
  $("notice").textContent = 글?.글 || (결과.오류.length && 쓸수() ? "위에 적힌 내용을 고치면 글이 나옵니다." : "모임 내역에 비용과 참석을 넣으면 여기에 글이 나옵니다.");
  $("noticeWhen").textContent = 글?.지난 ? `마지막으로 정산한 ${글.때}의 글입니다. 다음 모임의 비용과 참석을 넣으면 새 글로 바뀝니다.` : "모임 뒤 밴드나 단톡방에 올릴 글입니다. 비용과 참석을 넣으면 저절로 써집니다.";
  $("payNotice").hidden = !글;
  if (글) { $("payNoticeWhen").textContent = `${글.때} 회비 안내 글 보기`; $("payNoticeText").textContent = 글.글; }
}

// 그 달에 이미 모임이 있으면 달을 취소로 적을 일이 없다
const 취소단추 = () => { $("noMeeting").hidden = 자료.지난모임.some((p) => p.날짜.slice(0, 7) === 자료.모임일.slice(0, 7)); };
function 비용그리기() {
  $("date").value = 자료.모임일;
  취소단추();
  걷기그리기();
  $("rounds").innerHTML = 자료.차수.map((c, i) => `
    <div class="card round" data-round="${i}">
      <div class="rhead"><h2>${i + 1}차</h2>${자료.차수.length > 1 ? `<button type="button" class="text" data-do="delRound">${i + 1}차 지우기</button>` : ""}</div>
      <div class="two">
        <label>비용<input data-f="금액" data-money inputmode="numeric" autocomplete="off" placeholder="0" value="${쉼표(c.금액)}"></label>
        <label>결제한 곳<select data-f="결제">${고르기(c.결제)}</select></label>
      </div>
      <label>장소 (안 적어도 됩니다)<input data-f="장소" autocomplete="off" value="${esc(c.장소)}"></label>
      ${c.찬조.map((s, j) => `<div class="sponsor" data-sponsor="${j}">
        <label>찬조하신 분<input data-s="이름" autocomplete="off" value="${esc(s.이름)}"></label>
        <label>찬조 금액<input data-s="금액" data-money inputmode="numeric" autocomplete="off" placeholder="0" value="${쉼표(s.금액)}"></label>
        <label>돈을 받은 곳<select data-s="받은곳">${고르기(s.받은곳)}</select></label>
        <button type="button" class="text" data-do="delSponsor">찬조 지우기</button></div>`).join("")}
      <div class="shots" data-shots="${i}"></div>
      <div class="read" data-read="${i}" aria-live="polite"></div>
      <div class="buttons">
        <button type="button" class="line" data-do="addSponsor">찬조 추가</button>
        <label class="line">영수증 찍기<input type="file" accept="image/*" capture="environment" data-photo></label>
        <label class="line">사진 올리기<input type="file" accept="image/*" multiple data-photo></label>
      </div>
      <p class="share" data-share="${i}"></p>
    </div>`).join("");
  $("addRound").textContent = `${자료.차수.length + 1}차 추가`;
  $("attend").innerHTML = `<thead><tr><th scope="col">회원</th>${자료.차수.map((_, i) => `<th scope="col"><button type="button" class="text" data-all="${i}" aria-label="${i + 1}차 모두 체크하거나 풀기">${i + 1}차</button></th>`).join("")}</tr></thead>
    <tbody>${자료.회원.map((m) => `<tr><th scope="row">${esc(m.이름)}</th>${자료.차수.map((c, i) =>
      `<td><label><input type="checkbox" data-att="${i}" value="${esc(m.id)}" aria-label="${esc(m.이름)} ${i + 1}차 참석"${c.참석.includes(m.id) ? " checked" : ""}></label></td>`).join("")}</tr>`).join("")}</tbody>`;
  $("noMembers").hidden = 자료.회원.length > 0;
  $("attend").hidden = !자료.회원.length;
  자료.차수.forEach((c, i) => { 사진그리기(i); 읽음그리기(c); });
  다시계산();
}
const 사진그리기 = (i) => 사진채우기(document.querySelector(`[data-shots="${i}"]`), 자료.차수[i], i + 1);
async function 사진채우기(칸, 차, 번호) {
  if (!칸) return;
  const ids = [...차.영수증];
  try {
    const urls = await Promise.all(ids.map(사진주소));
    칸.innerHTML = ids.map((id, n) => urls[n] ? `<button type="button" data-shot="${esc(id)}" aria-label="${번호}차 영수증 ${n + 1} 크게 보기"><img src="${urls[n]}" alt=""></button>` : "").join("");
  } catch { if (ids.length) 알림("저장한 사진을 열지 못했습니다."); }
}

function 걷기그리기() {
  const 표 = 조건표(볼자료());
  $("dues").innerHTML = `<div class="rhead"><h2>전원에게 걷는 돈</h2>${자료.수정 ? "" : '<a href="#rules">걷는 돈 정하기</a>'}</div>${표.length ? 표.map((c) => `<label class="check">
    <input type="checkbox" value="${esc(c.id)}"${c.켬 ? " checked" : ""}><span>${esc(c.이름 || "이름 없는 조건")}${c.이미 ? "<small>이 달에 이미 걷었습니다</small>" : c.켬 ? "" : "<small>이번에는 걷지 않습니다</small>"}</span><span>${원(c.금액)}</span></label>`).join("") : '<p class="hint">정해 둔 걷는 돈이 없습니다.</p>'}`;
}
const 주기들 = { 1: "매월", 2: "2개월마다", 3: "3개월마다", 4: "4개월마다", 6: "6개월마다", 12: "1년에 한 번" };
const 걷는달들 = (주기, 첫달) => [...Array(12)].map((_, k) => k + 1).filter((m) => 걷는달({ 주기, 첫달 }, m)).join("·") + "월";
function 조건그리기() {
  $("ruleList").innerHTML = 자료.조건.map((c, i) => `<div class="card rule" data-rule="${i}">
    <label>이름<input data-k="이름" autocomplete="off" placeholder="예: 경조사비" value="${esc(c.이름)}"></label>
    <label>1인 금액<input data-k="금액" data-money inputmode="numeric" autocomplete="off" placeholder="0" value="${쉼표(c.금액)}"></label>
    <label>언제 걷나요<select data-k="주기">${Object.entries(주기들).map(([v, t]) => `<option value="${v}"${Number(v) === c.주기 ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    ${c.주기 > 1 ? `<label>걷는 달<select data-k="첫달">${[...Array(c.주기)].map((_, k) => `<option value="${k + 1}"${k + 1 === c.첫달 ? " selected" : ""}>${걷는달들(c.주기, k + 1)}</option>`).join("")}</select></label>` : ""}
    <button type="button" class="text" data-del aria-label="${esc(c.이름)} 지우기">지우기</button></div>`).join("") || '<p class="card hint">걷는 돈이 없습니다. 모임 비용만 나눕니다.</p>';
  조건미리();
}
function 조건미리() {
  let 월 = 새날().slice(0, 7);
  if (시작됨(자료) && 자료.모임일) 월 = 자료.모임일.slice(0, 7);
  $("ruleNext").innerHTML = [0, 1, 2].map(() => {
    const 이번 = 자료.조건.filter((c) => c.금액 > 0 && 걷는달(c, 달(월)));
    const 줄 = `<dt>${달(월)}월${이번.length ? ` <small>${이번.map((c) => esc(c.이름)).join(", ")}</small>` : ""}</dt><dd>${원(이번.reduce((s, c) => s + c.금액, 0))}</dd>`;
    월 = 다음달(월);
    return 줄;
  }).join("");
}

/* 홈. 위는 지금 보는 모임, 아래 흰 종이는 다른 모임 */
function 모임요약(g) {
  const 안낸 = 계산(떼자료(g.자료)).사람.filter((p) => p.잔액 < 0);
  return { 명: 안낸.length, 돈: 안낸.reduce((s, p) => s - p.잔액, 0) };
}
// 세로 진행선. 모임 카드마다 하나씩 있고, 보고 있는 카드의 것만 보인다. 단계는 [이름, 끝, 갈 곳, 설명, 표]
function 진행선(제목, 단계, 막대) {
  const 차례 = 단계.findIndex(([, 끝]) => !끝);
  return `<div class="flowcard"><h2>${제목} 진행</h2><ol class="steps" aria-label="정산 ${차례 < 0 ? "완료" : "진행"}">${단계.map(([이름, 끝, 갈곳, 말, 표], k) =>
    `<li class="${끝 ? "done" : k === 차례 ? "now" : "wait"}"><a href="#${갈곳}"><span class="node">${끝 ? 체크 : k + 1}</span><span><b>${이름}</b><small>${말}</small></span>${표 || k === 차례 ? `<em>${표 || "할 차례"}</em>` : ""}${k === 2 && 막대 != null ? `<span class="bar"><i style="width:${막대 * 100}%"></i></span>` : ""}</a></li>`).join("")}</ol></div>`;
}
const 차수말 = (수, 온) => `${수 > 1 ? `${수}차까지, ` : ""}${온}명 참석`;
function 이번진행(제목, 안낸) {
  const 모두 = 결과.사람.length, 쓴 = 결과.차수.filter((c) => c.금액 > 0), 다넣음 = 쓴.length > 0 && !결과.오류.length, 보냄 = 자료.글보냄 === 글열쇠();
  if (!시작됨(자료)) return 진행선(제목, [["비용 입력", false, "cost", "쓴 돈과 온 사람을 넣어 주세요"], ["글 공유", false, "text", "비용을 넣으면 글이 써집니다"], ["입금 확인", false, "pay", "모임 뒤에 확인합니다"]]);
  return 진행선(제목, [["비용 입력", 다넣음, "cost", 다넣음 ? 차수말(쓴.length, new Set(쓴.flatMap((c) => c.참석)).size) : "빠진 내용이 있습니다", 다넣음 && "끝"],
    ["글 공유", 보냄, "text", 보냄 ? "회비 안내 글을 보냈습니다" : "회비 안내 글을 보내 주세요", 보냄 && "끝"], 입금단계(안낸.length, "pay")], 안낸.length ? (모두 - 안낸.length) / 모두 : null);
}
const 입금단계 = (남, 갈곳) => ["입금 확인", !남, 갈곳, 남 ? `${남}명 입금 전` : "모두 냈습니다", 남 ? `${남}명 남음` : "끝"];
// 지난 모임의 진행. 새 모임을 넣기 전에는 마지막 모임의 돈을 아직 받고 있으므로 지금 잔액을, 그 앞 모임은 보관할 때의 기록을 쓴다
function 지난진행(p, 받는중) {
  const 여기 = `past/${esc(p.id)}`, 사람 = 받는중 ? 결과.사람 : p.사람, 모두 = 사람.length, 남 = 사람.filter((x) => x.잔액 < 0).length, 걷은 = 걷은글(p.걷은돈);
  const 비용 = p.차수.length ? 차수말(p.차수.length, Math.max(...p.차수.map((c) => c.인원 || 0))) : 걷은 ? `고정 회비 1인 ${esc(걷은)}` : "걷은 돈이 없습니다";
  const 글 = p.글보냄 ? ["글 공유", true, 여기, "회비 안내 글을 보냈습니다", "끝"] : 받는중 && 남 ? ["글 공유", false, "text", "회비 안내 글을 보내 주세요"]
    : ["글 공유", true, 여기, p.글 ? "안내 글을 다시 볼 수 있습니다" : "남은 안내 글이 없습니다", p.글 ? "보기" : ""];
  const 입금 = !모두 ? ["입금 확인", true, 여기, "사람별 기록이 없습니다"] : 입금단계(남, 받는중 ? "pay" : 여기);
  if (남 && !받는중) 입금[3] += ", 다음으로 넘김";
  return 진행선(p.차수.length ? 기록이름(p) : `${기록이름(p)} 회비`, [["비용 입력", true, 여기, 비용, "끝"], 글, 입금], 남 ? (모두 - 남) / 모두 : null);
}
// 몇 명이 냈는지 보여 주는 원
const 원그래프 = (냄, 모두, 아래) => `<span class="ring"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.500"/>${냄 ? `<circle class="on" cx="18" cy="18" r="15.500" pathLength="100" stroke-dasharray="${냄 / 모두 * 100} 100"/>` : ""}</svg><span><b>${아래 === "냄" ? `${냄}/${모두}명` : `${모두}명`}</b><small>${아래}</small></span></span>`;
const 첫화면 = `<section class="welcome"><img src="logo.svg" alt="" width="104" height="104"><h2>쓴 돈과 온 사람만 적으세요</h2><p>각자 낼 돈을 계산하고, 밴드나 카톡에 보낼 글도 써 드립니다.</p>
  <a class="main wide center" href="#new">내 모임 만들기</a><button type="button" class="line wide" data-sample>예시 먼저 보기</button>
  <div class="already"><p>이미 쓰고 있다면</p><a href="#move">다른 휴대폰에서 옮기기</a><a href="#backup">백업 되살리기</a></div></section>`;
function 홈그리기() {
  if (처음()) return ($("view-home").innerHTML = 첫화면);
  const g = 지금모임(), 시작 = 시작됨(자료), 지난 = 날짜순(자료.지난모임), 안낸 = 결과.사람.filter((p) => p.잔액 < 0);
  // 날짜별 모임 카드. 맨 앞이 이번 모임이고 옆으로 밀면 지난 모임이 나온다. 아직 넣은 것이 없으면 이번 모임은 모임 전으로 보여 준다
  const 카드 = (갈곳, 제목, 차수, 빈말, 설명, 그래프, 아래) => {
    const 합 = 모두(차수).toLocaleString("ko-KR");
    return `<div class="meet"><a href="#${갈곳}"><span class="what"><span class="when">${제목}</span>
    <strong class="sum" style="--n:${(빈말 || 합).length}">${빈말 || `${합}<small>원</small>`}</strong><span class="lines">${빈말 ? `<span>${설명}</span>` : 차수.slice(0, 3).map((c, k) => `<span><span>${k + 1}차 ${esc(c.장소)}</span><span>${원(c.금액)}</span></span>`).join("") + (차수.length > 3 ? `<span>그 밖에 ${차수.length - 3}차례</span>` : "")}</span></span>${그래프}</a>${아래}</div>`;
  };
  const 돈줄 = (갈곳, 제목, 말, 값) => `<a class="due" href="#${갈곳}"><span><b>${제목}</b><small>${말}</small></span>${값 ? `<strong>${원(값)}</strong>` : ""}${화살}</a>`;
  const 앞 = 자료.지난모임[0], 까지 = 시작 ? 날(자료.모임일) : 앞 && (앞.차수.length ? 날(앞.날짜) : 기록이름(앞)), 낸 = 결과.사람.length - 안낸.length;
  const 받을 = !자료.회원.length ? "" : 돈줄("pay", 안낸.length ? "아직 받을 돈" : "받을 돈 없음", 안낸.length ? `${까지 ? `${까지}까지 ` : ""}${안낸.length}명` : "모두 냈습니다", 안낸.reduce((s, p) => s - p.잔액, 0));
  const 볼달 = 새날().slice(0, 7), 이번이름 = 시작 ? `${날(자료.모임일)} 모임` : 지난.some((p) => p.날짜.startsWith(볼달)) ? "다음 모임" : `${달(볼달)}월 모임`;
  const 이번 = 시작 ? 카드("cost", 이번이름, 결과.차수.filter((c) => c.금액 > 0), "", "", 원그래프(낸, 결과.사람.length, "냄"), 받을)
    : 카드("cost", 이번이름, [], "모임 전", "마치면 비용을 넣어 주세요", 원그래프(0, 자료.회원.length, "회원"), 받을);
  // 마지막 모임은 새 모임을 넣기 전까지 지금 잔액으로, 그 앞 모임은 보관할 때의 잔액으로 보여 준다
  const 받는중 = (p) => !시작 && p === 앞 && p.사람.length > 0;
  const 지난카드 = (p) => {
    const 중 = 받는중(p), 사람 = 중 ? 결과.사람 : p.사람, 남 = 사람.filter((x) => x.잔액 < 0), 수 = 사람.length, 온 = Math.max(0, ...p.차수.map((c) => c.인원 || 0)); // 사람별 기록이 없으면 온 사람 수만
    return 카드(`past/${esc(p.id)}`, 기록이름(p), p.차수, p.차수.length ? "" : "모임 취소", 걷은글(p.걷은돈) ? `1인 ${esc(걷은글(p.걷은돈))}` : "", 수 ? 원그래프(수 - 남.length, 수, "냄") : 온 ? 원그래프(0, 온, "참석") : "",
      중 ? 받을 : 돈줄(`past/${esc(p.id)}`, 남.length ? "그때 남은 돈" : "내역 보기", 남.length ? `${남.length}명, 다음으로 넘김` : 수 ? "그때 모두 냈습니다" : "비용과 안내 글", 남.reduce((s, x) => s - x.잔액, 0)));
  };
  const 카드들 = !시작 && !지난.length ? [] : [이번, ...지난.slice(0, 5).map(지난카드)], 진행들 = [이번진행(이번이름, 안낸), ...지난.slice(0, 5).map((p) => 지난진행(p, 받는중(p)))];
  const 첫걸음 = `<section class="hero"><div class="heroname"><p class="when">첫 모임</p><a href="#members">회원 ${자료.회원.length}명</a></div><p class="first">${자료.회원.length > 1 ? "비용과 참석을 넣으면 각자 낼 돈이 나옵니다." : "함께하는 회원부터 추가해 주세요."}</p>
    <a class="white" href="#${자료.회원.length > 1 ? "cost" : "members"}">${자료.회원.length > 1 ? "첫 모임 비용 넣기" : "회원 추가하기"}</a><a class="white line2" href="#rules">매달 걷는 돈 정하기</a>${안낸.length ? 받을 : ""}</section>`;
  const 전자리 = document.querySelector(".meets")?.dataset.of === g.id ? 본카드 : 0;
  $("view-home").innerHTML = `${g.넘김 ? 넘긴홈(g) : `<div class="mainzone">
    ${g.공지 ? `<div class="notice"><p>${그림("M4 10v4h3l8 4V6l-8 4zM18 9.500c1 1.400 1 3.600 0 5")}<span class="flow"><span>${esc(g.공지)}</span></span></p><button type="button" data-sheet="공지" aria-label="공지 고치기">고치기</button></div>` : `<button type="button" class="notice none" data-sheet="공지">${그림("M12 5v14M5 12h14")}공지 넣기</button>`}
    ${카드들.length ? `<section class="meets" data-of="${esc(g.id)}" aria-label="날짜별 모임">${카드들.join("")}</section>
    <div class="meetfoot"><a href="#members">회원 ${자료.회원.length}명</a><span class="dots" aria-hidden="true">${카드들.length > 1 ? "<i></i>".repeat(카드들.length) : ""}</span>${지난.length ? '<a href="#history">모두 보기</a>' : "<span></span>"}</div>
    <section class="status">${진행들.join("")}</section>` : 첫걸음}
  </div>`}
  <section class="others"><h2>다른 모임</h2>${통장.모임.length > 1 ? `<ul>${통장.모임.filter((x) => x !== g).map((x) => { const r = 모임요약(x); return `<li><button type="button" data-group="${esc(x.id)}"><span class="mark" style="background:${색들[x.색][1]}">${모임그림(x)}</span>
      <span><b>${esc(x.이름)}${x.id === 통장.메인 ? '<span class="role">메인</span>' : ""}</b><small>회원 ${떼자료(x.자료).회원.length}명</small></span><span class="val ${r.명 && !x.넘김 ? "owe" : ""}">${x.넘김 ? "보기만" : r.명 ? 원(r.돈) : "받을 돈 없음"}</span>${화살}</button></li>`; }).join("")}</ul>` : ""}
    <a class="newgroup" href="#new">${그림("M12 5v14M5 12h14")}다른 모임 만들기</a></section>`;
  const 칸 = document.querySelector(".meets");
  if (칸) {
    const 점찍기 = () => {
      const 끝 = 칸.scrollWidth - 칸.clientWidth;
      본카드 = 끝 > 0 ? Math.round(칸.scrollLeft / 끝 * (카드들.length - 1)) : 0;
      document.querySelectorAll(".dots i").forEach((x, k) => x.classList.toggle("on", k === 본카드));
      document.querySelectorAll(".flowcard").forEach((x, k) => x.classList.toggle("on", k === 본카드)); // 아래 진행도 보고 있는 모임의 것으로 바꾼다
    };
    칸.scrollLeft = 칸.children[전자리]?.offsetLeft - 칸.firstElementChild.offsetLeft || 0;
    점찍기(); 칸.onscroll = 점찍기;
  }
  공지흐름(); 종이자리();
}
let 본카드 = 0; // 지난 모임을 보고 돌아왔을 때 보던 카드로 돌아간다
// 위쪽은 멈춰 있고 흰 종이만 그 위로 올라온다. 위쪽이 화면보다 길면 끝이 보일 때까지만 함께 올라간 뒤 멈춘다
function 종이자리() {
  const 위 = document.querySelector("#view-home .mainzone"), 틀 = document.querySelector("main");
  if (화면 !== "home" || !위) return;
  위.style.top = `${Math.min(0, 틀.clientHeight - document.querySelector(".tabs").offsetHeight - 56 - 위.offsetHeight)}px`;
  document.querySelector(".others").classList.toggle("pull", 틀.scrollHeight > 틀.clientHeight + 4);
}
// 공지가 한 줄에 다 들어가면 멈춰 있고, 길면 오른쪽에서 왼쪽으로 흐른다. 글이 길어도 빠르기는 같고, 처음에는 글이 보이는 자리에서 시작한다
function 공지흐름() {
  const 칸 = document.querySelector(".flow");
  if (!칸) return;
  const 글 = 칸.firstElementChild;
  칸.classList.toggle("run", 글.offsetWidth > 칸.clientWidth);
  const 초 = (칸.clientWidth + 글.offsetWidth) / 45;
  글.style.animationDuration = `${초}s`;
  글.style.animationDelay = `${-칸.clientWidth / 45}s`;
}
function 모임열기(id) { 통장.지금 = id; 자료 = 지금모임().자료; 가기("home"); }

function 지난그리기() {
  $("view-history").innerHTML = 자료.지난모임.length ? `<ul class="card go">${날짜순(자료.지난모임).map((p) => `<li><a href="#past/${esc(p.id)}"><span><b>${날(p.날짜)}</b><small>${esc(p.날짜.slice(0, 4))}년${p.차수.length ? `, ${p.차수.map((c, k) => `${k + 1}차 ${c.인원}명`).join(", ")}` : ", 모임 취소"}</small></span><span class="val">${원(모두(p.차수))}</span>${화살}</a></li>`).join("")}</ul>`
    : '<p class="card hint">아직 지난 모임이 없습니다. 아래 내역 추가를 누르면 앞 모임이 여기에 모입니다.</p>';
}
function 지난상세(id) {
  const p = 자료.지난모임.find((x) => x.id === id);
  if (!p) return (location.hash = "history");
  $("headline").textContent = `${지금모임().이름}, ${날(p.날짜)} ${원(모두(p.차수))}`;
  const 고칠수 = 되살리기(p, 회원찾기());
  $("view-past").innerHTML = (p.사람.length ? `<div class="card"><div class="rhead"><h2>이 모임까지 낼 돈</h2>${고칠수 ? '<button type="button" class="line" data-past="edit">수정</button>' : ""}</div><dl class="calc">${p.사람.map((x) => `<dt>${esc(x.이름)}</dt><dd class="${x.잔액 < 0 ? "owe" : x.잔액 ? "hold" : ""}">${x.잔액 < 0 ? `낼 돈 ${원(x.잔액)}` : x.잔액 ? `보유금 ${원(x.잔액)}` : "0원"}</dd>`).join("")}</dl></div>` : "")
    + (p.차수.map((c, k) => `<div class="card round"><div class="rhead"><h2>${k + 1}차${c.장소 ? ` ${esc(c.장소)}` : ""}</h2><b>${원(c.금액)}</b></div>
      <p class="share">${c.찬조합 ? `찬조 ${원(c.찬조합)}을 빼고 ` : ""}${c.인원}명이 나눔, <strong>1인 ${원(c.몫)}</strong></p><div class="shots" data-pshots="${k}"></div></div>`).join("") || '<p class="card">모임은 취소하고 걷기만 한 달입니다.</p>')
    + (걷은글(p.걷은돈) ? `<p class="card">전원 1인 ${esc(걷은글(p.걷은돈))}</p>` : "") + `
    ${p.글 ? `<div class="card"><h2>회비 안내 글</h2><pre>${esc(지난글(p))}</pre></div><button type="button" class="main wide" data-past="share">밴드·카톡으로 보내기</button><button type="button" class="line wide" data-past="copy">글 복사</button>` : ""}
    ${p.장부 ? '<button type="button" class="line wide" data-past="ledger">팀장에게 줄 장부 글 복사</button>' : ""}
    ${!고칠수 && p.사람.length ? '<p class="hint intro">누가 계산하고 참석했는지 다 남아 있지 않은 기록이라 앱에서 고칠 수 없습니다.</p>' : ""}
    <button type="button" class="line wide red" data-past="delete">이 기록 지우기</button>`;
  p.차수.forEach((c, k) => 사진채우기(document.querySelector(`[data-pshots="${k}"]`), c, k + 1));
}

function 낼돈그리기() {
  const 열림 = new Set([...document.querySelectorAll("#people details[open]")].map((d) => d.dataset.id));
  const 받을 = 결과.사람.reduce((s, p) => s + Math.max(0, -p.잔액), 0), 받은 = 결과.사람.reduce((s, p) => s + p.입금, 0);
  const 앞 = 자료.지난모임[0], 시작 = 쓸수();
  $("recent").hidden = !시작 && !앞;
  if (시작) $("recent").innerHTML = `<div>${날(자료.모임일)} 모임<strong>${원(모두(자료.차수))}</strong></div><a class="line round1" href="#cost">수정</a>`;
  else if (앞) $("recent").innerHTML = `<div>${앞.차수.length ? `${날(앞.날짜)} 모임` : `${달(앞.날짜)}월 모임 취소`}<strong>${원(모두(앞.차수))}</strong></div>${되살리기(앞, 회원찾기()) ? '<button type="button" class="line round1" data-edit>수정</button>' : `<a class="line" href="#past/${esc(앞.id)}">내역 보기</a>`}`;
  $("totals").innerHTML = `<div>받을 돈<strong>${원(받을)}</strong></div><div>받은 돈<strong>${원(받은)}</strong></div>`;
  const 계 = 지금모임().계좌;
  $("account").innerHTML = 계 ? `<div class="card account"><div><small>입금 계좌, ${esc([계.은행, 계.예금주].filter(Boolean).join(" "))}</small><strong>${esc(계.번호)}</strong></div><button type="button" class="line round1" data-copyacc>복사</button><button type="button" class="text" data-sheet="계좌" aria-label="입금 계좌 고치기">고치기</button></div>`
    : `<button type="button" class="notice none" data-sheet="계좌">${그림("M12 5v14M5 12h14")}입금 계좌 넣기</button>`;
  const 직책 = new Map(자료.회원.map((m) => [m.id, m]));
  $("people").innerHTML = 결과.사람.map((p) => {
    const 꼴 = p.잔액 < 0 ? ["낼 돈", "owe"] : p.잔액 > 0 ? ["보유금", "hold"] : [p.입금 ? "입금 완료" : "낼 돈 없음", ""];
    const 줄 = [...p.몫들.map((x) => [`${x.번호}차`, x.금액]), ...결과.걷음.map((c) => [esc(c.이름), c.금액]),
      p.이전 > 0 ? ["넘어온 보유금", -p.이전] : ["넘어온 밀린 돈", -p.이전], ["대신 결제", -p.대신결제], ["대신 받은 찬조", p.받은찬조], ["입금", -p.입금]].filter((x) => x[1]);
    const 단추 = p.잔액 < 0 || p.입금 ? `<button type="button" class="got" data-got="${esc(p.id)}" aria-pressed="${p.잔액 >= 0}" aria-label="${esc(p.이름)} 입금 받음">${p.잔액 < 0 ? "받기" : "받음"}</button>` : "<span></span>";
    return `<li><div class="person"><b>${esc(p.이름)}${직책표(직책.get(p.id))}</b><span class="amount ${꼴[1]}">${원(p.잔액)}<small>${꼴[0]}</small></span>${단추}</div>
      <details data-id="${esc(p.id)}"${열림.has(p.id) ? " open" : ""}><summary>${!시작 ? "" : p.몫들.length ? `${p.몫들.map((x) => `${x.번호}차`).join(", ")} 참석, ` : "불참, "}계산 보기</summary>
      <dl class="calc">${줄.map(([t, v]) => `<dt>${t}</dt><dd>${v < 0 ? "- " : ""}${원(v)}</dd>`).join("")}</dl>
      <label>일부만 받았으면 받은 금액<input data-paid="${esc(p.id)}" data-money inputmode="numeric" autocomplete="off" placeholder="0" value="${쉼표(p.입금)}"></label></details></li>`;
  }).join("");
}

function 회원그리기() {
  const 열림 = new Set([...document.querySelectorAll("#memberList details[open]")].map((d) => d.dataset.id));
  const 총무 = 지금모임().총무, 차례 = (m) => (m.직책 === "회장" ? 0 : m.id === 총무 ? 1 : 2);
  $("memberError").textContent = "";
  $("memberCount").textContent = `회원 ${자료.회원.length}명`;
  $("memberHint").textContent = 자료.회원.length ? "이름을 누르면 직책과 넘어온 돈을 고칠 수 있습니다." : "위에 이름을 적고 추가를 누르면 명단이 만들어집니다.";
  $("memberList").innerHTML = 자료.회원.map((m, i) => [m, i]).sort((a, b) => 차례(a[0]) - 차례(b[0])).map(([m, i]) => `<li data-m="${i}"><details data-id="${esc(m.id)}"${열림.has(m.id) ? " open" : ""}><summary>${회원줄(m)}</summary>
    <div class="two"><label>이름<input data-k="이름" autocomplete="off" maxlength="20" value="${esc(m.이름)}"></label>
    <label>직책<select data-k="직책">${(m.id === 총무 ? [["회원", "총무"], ["회장", "회장 겸 총무"]] : [["회원", "회원"], ["회장", "회장"], ["총무", "총무로 넘기기"]]).map(([v, t]) => `<option value="${v}"${v === (m.직책 || "회원") ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <label>넘어온 돈<select data-k="꼴"><option value="1">보유금</option><option value="-1"${m.이전 < 0 ? " selected" : ""}>밀린 돈</option></select></label>
    <label>금액<input data-k="이전" data-money inputmode="numeric" autocomplete="off" placeholder="0" value="${쉼표(Math.abs(m.이전))}"></label></div>
    ${m.id === 총무 ? '<p class="hint">총무는 한 사람입니다. 바꾸려면 새 총무의 직책에서 총무로 넘기기를 고르세요.</p>' : `<button type="button" class="text red" data-do="delMember" aria-label="${esc(m.이름)} 지우기">명단에서 지우기</button>`}</details></li>`).join("");
}
const 회원줄 = (m) => `<b>${esc(m.이름)}${직책표(m)}</b><span class="val ${m.이전 < 0 ? "owe" : m.이전 ? "hold" : ""}">${m.이전 ? `${m.이전 < 0 ? "밀린 돈" : "보유금"} ${원(m.이전)}` : ""}</span>`;
const 제목들 = { home: "옥총무", cost: "모임 내역", rules: "걷는 돈", pay: "정산", text: "글 공유", members: "회원과 직책", history: "지난 모임", past: "지난 모임",
  settings: "설정", group: "모임 설정", news: "앱 공지사항", handover: "총무 넘기기", share: "회원 초대", theme: "이름과 색", new: "새 모임", move: "다른 기기로 옮기기", import: "명단 가져오기", backup: "백업과 되살리기", help: "사용법" };
// 뒤로 갈 곳. 첫째가 기본이고, 다른 곳에서 왔으면 그곳으로 돌아간다
const 뒤로 = { past: ["history", "home"], rules: ["group", "cost", "home"], members: ["group", "cost", "home"], theme: ["group"], handover: ["group", "members"], share: ["group", "home", "pay", "text"], import: ["group"], cost: ["home", "pay"], move: ["settings", "home"], backup: ["settings", "home"], help: ["settings"], news: ["settings"] };
function 색입히기(g = 지금모임(), 곳 = document.documentElement) { 곳.style.setProperty("--key", 색들[g.색][1]); 곳.style.setProperty("--tint", 색들[g.색][2]); }
const 설정화면 = {}; // settings.js가 채운다
function 화면열기() {
  const [v, id] = decodeURIComponent(location.hash.slice(1)).split("/");
  const 앞화면 = 화면;
  화면 = Object.hasOwn(제목들, v) ? v : "home";
  if (앞화면 !== 화면) 온곳 = 앞화면;
  // 고치는 동안에는 그 모임의 화면만 연다. 나가려면 저장이나 취소를 누른다
  if (자료.수정 && !["cost", "pay", "text"].includes(화면)) { 화면 = "cost"; history.replaceState(null, "", "#cost"); }
  // 총무를 넘긴 모임은 보기만 한다
  const 넘긴 = !!지금모임().넘김;
  if (넘긴 && !["home", "new", "group", "settings", "move", "backup", "help", "news"].includes(화면)) { 화면 = "home"; history.replaceState(null, "", "#home"); }
  // 첫 화면에서는 모임을 만들거나 옮겨 오는 화면만 연다
  if (처음() && !["home", "new", "move", "backup"].includes(화면)) { 화면 = "home"; history.replaceState(null, "", "#home"); }
  document.body.classList.toggle("firstrun", 처음());
  document.body.classList.toggle("passedgroup", 넘긴);
  document.body.classList.toggle("editing", !!자료.수정);
  $("editBar").hidden = !자료.수정;
  if (자료.수정) $("editName").textContent = `${날(자료.지난모임[자료.수정.자리].날짜)} ${자료.지난모임[자료.수정.자리].차수.length ? "모임" : "기록"} 수정 중`;
  for (const n in 제목들) $(`view-${n}`).hidden = n !== 화면;
  document.querySelectorAll(".tabs a").forEach((a) => {
    a.hash === `#${화면}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
  if (화면 === "home" && 처음()) $("title").textContent = "옥총무";
  else if (화면 === "home") $("title").innerHTML = `${모임그림(지금모임())}<span>${esc(지금모임().이름)}</span>${통장.지금 === 통장.메인 && 통장.모임.length > 1 ? '<em class="maintag">메인</em>' : ""}`;
  else $("title").textContent = 제목들[화면];
  $("headline").textContent = 처음() || ["home", "new", "settings", "backup", "help", "news"].includes(화면) ? "" : 지금모임().이름;
  색입히기();
  document.body.classList.toggle("home", 화면 === "home");
  document.querySelector("meta[name=theme-color]").content = 화면 === "home" ? "#f3f5fa" : "#ffffff";
  $("toSettings").hidden = 화면 !== "home" || 처음();
  $("toMain").hidden = 화면 !== "home" || 통장.지금 === 통장.메인;
  $("back").hidden = 화면 === "home" || !!자료.수정;
  const 갈 = 뒤로[화면] || ["home"];
  $("back").href = `#${갈.includes(온곳) ? 온곳 : 갈[0]}`;
  if (화면 === "cost") 비용그리기(); else 다시계산();
  if (화면 === "home") { 홈그리기(); 총무묻기(); }
  if (화면 === "members") 회원그리기();
  if (화면 === "rules") 조건그리기();
  설정화면[화면]?.();
  if (화면 === "history") 지난그리기();
  if (화면 === "past") 지난상세(id);
  scrollTo(0, 0); document.querySelector("main").scrollTop = 0;
}
function 가기(v) { if (location.hash === `#${v}`) 화면열기(); else location.hash = v; }
const 못씀 = () => (!쓸수() ? "모임 내역을 먼저 넣어 주세요." : 결과.오류.length ? "위에 적힌 내용을 먼저 고쳐 주세요." : "");
// 휴대폰의 공유 창을 연다. 어디에 올릴지는 총무가 고른다. 공유 창이 없는 기기에서는 복사한다
async function 보내기(글, 확인 = true) {
  if (확인 && 못씀()) return 알림(못씀());
  if (!navigator.share) return 복사(글, false);
  try { await navigator.share({ text: 글 }); return true; } catch (e) { return e.name !== "AbortError" && 복사(글, false); }
}
async function 복사(글, 확인 = true, 말 = "올릴 곳에") {
  if (확인 && 못씀()) return 알림(못씀());
  try { await navigator.clipboard.writeText(글); }
  catch {
    const t = Object.assign(document.createElement("textarea"), { value: 글 });
    document.body.append(t); t.select();
    const 됨 = document.execCommand("copy"); t.remove();
    if (!됨) return 알림("복사하지 못했습니다. 글을 길게 눌러 복사해 주세요.");
  }
  알림(`복사했습니다. ${말} 붙여넣으세요.`);
  return true;
}
// 고치는 중에 지운 사진은 취소하면 되살아나야 하므로, 아무 데도 안 쓰일 때만 버린다
const 안쓰는사진버리기 = (ids) => { const 씀 = new Set(모든차수().flatMap((c) => c.영수증)); return 사진버리기(ids.filter((id) => !씀.has(id))); };
async function 통째로(새것, 글) {
  const 전 = 모든차수().flatMap((c) => c.영수증);
  자료 = 새것;
  저장(); 화면열기(); 알림(글);
  const 남음 = new Set(모든차수().flatMap((c) => c.영수증));
  try { await 사진버리기([...new Set(전)].filter((id) => !남음.has(id))); } catch { 알림("영수증 사진을 지우지 못했습니다."); }
}

/* 영수증 금액 읽기. 사진은 밖으로 보내지 않고 이 기기 안에서 읽는다. 글자 읽는 파일은 처음 쓸 때만 내려받는다 */
const 읽음 = new WeakMap();
let 판독기;
function 판독기열기() {
  판독기 ??= (async () => {
    if (!window.Tesseract) await new Promise((ok, no) => document.head.append(Object.assign(document.createElement("script"), { src: "ocr/tesseract.min.js", onload: ok, onerror: no })));
    const 곳 = new URL("ocr/", location.href.split("#")[0]).href;
    const w = await Tesseract.createWorker("kor", 1, { workerPath: `${곳}worker.min.js`, corePath: 곳.slice(0, -1), langPath: 곳.slice(0, -1) });
    await w.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
    return w;
  })();
  판독기.catch(() => (판독기 = null));
  return 판독기;
}
function 읽음그리기(c) {
  const 칸 = document.querySelector(`[data-read="${자료.차수.indexOf(c)}"]`), r = 읽음.get(c);
  if (!칸) return;
  칸.innerHTML = r ? `${r.글}${r.후보?.length ? `<div class="picks">${r.후보.map(([v, t]) => `<button type="button" class="line" data-set="${v}">${t}</button>`).join("")}</div>` : ""}` : "";
}
function 비용칸(c) {
  const 칸 = document.querySelector(`[data-round="${자료.차수.indexOf(c)}"] [data-f="금액"]`);
  if (칸) 칸.value = 쉼표(c.금액);
  다시계산(); 읽음그리기(c);
}
async function 금액읽기(c, 파일) {
  const 알려 = (r) => { 읽음.set(c, r); 읽음그리기(c); };
  알려({ 글: "영수증에서 금액을 읽고 있습니다. 처음에는 조금 걸립니다." });
  let 찾음;
  try {
    const w = await 판독기열기();
    찾음 = 금액찾기((await w.recognize(await 줄이기(파일, 2400))).data.text);
  } catch { return 알려({ 글: "금액을 읽지 못했습니다. 인터넷 연결을 확인하거나 비용을 직접 적어 주세요." }); }
  if (!자료.차수.includes(c)) return;
  if (!찾음.length) return 알려({ 글: "영수증에서 금액을 찾지 못했습니다. 비용을 직접 적어 주세요." });
  const [첫, ...나머지] = 찾음;
  if (!c.금액) {
    c.금액 = 첫;
    읽음.set(c, { 글: `영수증에서 읽은 ${원(첫)}을 비용에 넣었습니다. 영수증과 맞는지 꼭 확인해 주세요.${나머지.length ? " 다르면 아래에서 고르세요." : ""}`, 후보: 나머지.map((v) => [v, 원(v)]) });
    return 비용칸(c);
  }
  if (c.금액 === 첫) return 알려({ 글: `영수증 금액과 비용이 ${원(첫)}으로 같습니다.` });
  알려({ 글: `영수증에서 ${원(첫)}을 읽었습니다. 적힌 비용은 그대로 두었습니다.`, 후보: [[첫, `${원(첫)}으로 바꾸기`], [c.금액 + 첫, `더해서 ${원(c.금액 + 첫)}`]] });
}

/* 금액 칸에는 쉼표를 넣는다 */
document.addEventListener("input", (e) => {
  if (!e.target.matches("[data-money], #fee")) return;
  const 뒤 = e.target.value.slice(e.target.selectionEnd).replace(/\D/g, "").length;
  e.target.value = 쉼표(숫자(e.target.value));
  let 자리 = e.target.value.length;
  for (let n = 뒤; n > 0 && 자리 > 0; 자리--) if (/\d/.test(e.target.value[자리 - 1])) n--;
  e.target.setSelectionRange(자리, 자리);
}, true);

window.addEventListener("hashchange", 화면열기);
document.addEventListener("click", async (e) => {
  const 갈곳 = e.target.closest("[data-go]"), 사진칸 = e.target.closest("[data-shot]");
  if (갈곳) 가기(갈곳.dataset.go);
  if (사진칸) {
    볼사진 = 사진칸.dataset.shot;
    $("photoImg").src = await 사진주소(볼사진);
    $("photoRead").hidden = !자료.차수.some((c) => c.영수증.includes(볼사진));
    $("photo").showModal();
  }
});

// 이번 모임을 지난 모임에 보관하고, 잔액을 넘겨 그 날짜의 새 모임을 연다
function 마감(마지막, 날짜, 글) {
  const r = 계산(마지막), 보냈음 = 마지막 === 자료 && 자료.글보냄 && 자료.글보냄 === 글열쇠(), { 지난모임, 예시, 모임없음, 글보냄, ...원본 } = 마지막, 직책 = new Map(마지막.회원.map((m) => [m.id, m.직책]));
  통째로({ ...빈자료(), 예시, 모임일: 날짜, 조건: 자료.조건, 회원: r.사람.map((p) => ({ id: p.id, 이름: p.이름, 이전: p.잔액, 직책: 직책.get(p.id) })),
    지난모임: [{ id: 새id(), ...기록(마지막, r), ...(보냈음 ? { 글보냄: true } : {}), 원본 }, ...지난모임] }, 글);
}
/* 날짜별 모임 카드. 손가락은 브라우저가 밀어 주고, PC에서는 마우스로 끌어서 넘긴다 */
let 끌기 = null;
$("view-home").addEventListener("pointerdown", (e) => {
  const 칸 = e.target.closest(".meets");
  if (칸 && e.pointerType === "mouse" && e.button === 0) 끌기 = { 칸, x: e.clientX, left: 칸.scrollLeft, 옮김: false };
});
window.addEventListener("pointermove", (e) => {
  if (!끌기 || (!끌기.옮김 && Math.abs(e.clientX - 끌기.x) < 6)) return;
  끌기.옮김 = true;
  끌기.칸.classList.add("drag");
  끌기.칸.scrollLeft = 끌기.left - (e.clientX - 끌기.x);
});
window.addEventListener("pointerup", () => {
  if (끌기?.옮김) {
    끌기.칸.classList.remove("drag");
    const 막기 = (c) => { c.stopPropagation(); c.preventDefault(); }; // 끌고 난 뒤의 클릭은 상세로 넘어가지 않게 한다
    window.addEventListener("click", 막기, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", 막기, { capture: true }), 100);
  }
  끌기 = null;
});
$("view-home").addEventListener("dragstart", (e) => e.preventDefault());
window.addEventListener("resize", () => { 공지흐름(); 종이자리(); });
$("view-home").onclick = (e) => {
  if (e.target.closest("[data-sample]")) { 구경 = true; return 화면열기(); }
  if (e.target.closest('.steps [href="#cost"], .meets [href="#cost"]') && !시작됨(자료)) { e.preventDefault(); return $("addMeeting").click(); } // 홈에 보이는 모임으로 연다
  e.target.closest(".notice p")?.classList.toggle("stop"); // 흐르는 공지를 누르면 멈추고 다시 누르면 흐른다
  const id = e.target.closest("[data-group]")?.dataset.group; if (id) 모임열기(id); };
$("toMain").onclick = () => 모임열기(통장.메인);
$("addMeeting").onclick = () => {
  if (!자료.회원.length) { 가기("members"); return 알림("회원부터 추가해 주세요."); }
  const 날짜 = 새날();
  if (시작됨(자료)) {
    const 탈 = !자료.모임일 ? "이번 모임 날짜부터 넣어 주세요." : 결과.오류[0];
    if (탈) { 가기("cost"); return 알림(탈); }
    const 같은달 = 날짜.slice(0, 7) === 자료.모임일.slice(0, 7) && 결과.월회비;
    if (!confirm(`다음 모임 내역을 추가할까요?\n${날(자료.모임일)} 모임은 지난 모임으로 보관되고, 안 낸 돈과 보유금은 그대로 이어집니다.${같은달 ? "\n이번 달에 이미 걷은 돈은 다시 걷지 않습니다." : ""}`)) return;
    마감(자료, 날짜, "다음 모임 내역입니다. 날짜와 비용을 넣어 주세요.");
  } else if (자료.모임일 !== 날짜) { 자료.모임일 = 날짜; 자료.걷기 = {}; }
  가기("cost");
};
$("noMeeting").onclick = () => {
  if (!자료.회원.length) return 알림("회원부터 추가해 주세요.");
  if (시작됨(자료)) return 알림("이미 넣은 모임 내역이 있습니다. 아래 내역 추가를 누르면 보관됩니다.");
  if (!자료.모임일) return 알림("어느 달인지 모임 날짜부터 넣어 주세요.");
  const 마지막 = { ...자료, 모임없음: true }, r = 계산(마지막);
  if (r.오류.length) return 알림(r.오류[0]);
  if (!confirm(`${달(자료.모임일)}월 모임을 취소하고 넘어갈까요?\n${r.월회비 ? `전원에게 ${걷은글(Object.fromEntries(r.걷음.map((c) => [c.이름, c.금액])))}을 걷습니다.` : "걷는 돈도 없습니다."}`)) return;
  const 월 = 달(자료.모임일);
  마감(마지막, 첫날(다음달(자료.모임일)), `${월}월 모임을 취소로 적었습니다.`);
  가기("home");
};
// 기록에 적힌 이름의 회원 id. 이름을 바꾼 회원도 찾게 앱에서 마감한 기록까지 본다. 명단에서 지운 회원은 이름으로 만든 id를 쓴다
function 회원찾기(d = 자료) {
  const 표 = new Map();
  for (const 명단 of [d.수정?.본.회원 || d.회원, ...d.지난모임.map((p) => p.원본?.회원 || [])]) for (const m of 명단) if (!표.has(m.이름.trim())) 표.set(m.이름.trim(), m.id);
  return (이름) => 표.get(이름) || `이름:${이름}`;
}
/* 지난 모임 수정. 이번 모임(본)을 잠시 치워 두고 그 모임을 모임 내역, 낼 돈 화면에서 고친다 */
function 수정열기(p) {
  const 원본 = 되살리기(p, 회원찾기());
  if (!원본 || 자료.수정) return;
  const { 지난모임, 예시, ...본 } = 자료;
  통째로({ ...structuredClone(원본), 예시, 지난모임, 수정: { 본, 원본, 자리: 지난모임.indexOf(p) } }, "고친 뒤 위의 저장을 눌러 주세요.");
  가기("cost");
}
function 수정끝(새것, 글) {
  const id = 자료.지난모임[자료.수정.자리].id;
  history.replaceState(null, "", `#past/${id}`);
  통째로(새것, 글);
}
$("editCancel").onclick = () => {
  if (confirm("고친 내용을 버리고 나갈까요?")) 수정끝({ ...자료.수정.본, 예시: 자료.예시, 지난모임: 자료.지난모임 }, "고치지 않았습니다.");
};
$("editSave").onclick = () => {
  const { 본, 원본, 자리 } = 자료.수정, 뒤 = 자료.지난모임[자리 - 1], 앞 = 자료.지난모임[자리 + 1];
  if (결과.오류.length) return 알림(결과.오류[0]);
  if (!자료.모임일) return 알림("모임 날짜를 넣어 주세요.");
  if (자료.모임일 !== 원본.모임일 && (뒤 && 자료.모임일 > 뒤.날짜 || 앞 && 자료.모임일 < 앞.날짜)) return 알림(`날짜는 ${[앞 && `${날(앞.날짜)}부터`, 뒤 && `${날(뒤.날짜)}까지`].filter(Boolean).join(" ")} 고를 수 있습니다.`);
  const { 수정, 지난모임, 예시, ...새원본 } = 볼자료();
  새원본.걷기 = Object.fromEntries(조건표(볼자료()).map((c) => [c.id, c.켬]));
  const r = 고쳐잇기(자료.지난모임, 자리, 원본, 새원본, 본.회원, 회원찾기());
  const 줄 = 결과.사람.filter((p) => r.차이[p.id]).map((p) => `${p.이름} ${원(r.차이[p.id])} ${r.차이[p.id] < 0 ? "더 냄" : "덜 냄"}${본.회원.some((m) => m.id === p.id) ? "" : " (지금 명단에 없음)"}`);
  if (!confirm(줄.length ? `이렇게 고칠까요?\n${줄.join("\n")}\n\n${자리 ? "그 뒤 모임의 잔액과 안내 글, " : ""}지금 낼 돈에도 반영됩니다.` : "이렇게 고칠까요?\n회원 잔액은 바뀌지 않습니다.")) return;
  수정끝({ ...본, 예시, 회원: r.회원, 지난모임: r.지난모임 }, "고쳤습니다.");
};
$("recent").onclick = (e) => { if (e.target.hasAttribute("data-edit")) 수정열기(자료.지난모임[0]); };
$("view-past").onclick = async (e) => {
  const 일 = e.target.dataset.past, p = 자료.지난모임.find((x) => x.id === decodeURIComponent(location.hash).split("/")[1]);
  if (!일 || !p) return;
  const 나머지 = 자료.지난모임.filter((x) => x !== p);
  if ((일 === "copy" && await 복사(지난글(p), false)) || (일 === "share" && await 보내기(지난글(p), false))) { p.글보냄 = true; 저장(); }
  if (일 === "delete" && confirm(`${날(p.날짜)} 기록과 영수증을 지울까요? 되돌릴 수 없습니다.\n회원 잔액은 그대로입니다.`)) { 통째로({ ...자료, 지난모임: 나머지 }, "기록을 지웠습니다."); }
  if (일 === "ledger") 복사(p.장부, false, "팀장과의 대화에");
  if (일 === "edit") 수정열기(p);
};
$("date").onchange = (e) => {
  if (e.target.value.slice(0, 7) !== 자료.모임일.slice(0, 7)) 자료.걷기 = {};
  자료.모임일 = e.target.value;
  다시계산(); 걷기그리기(); 취소단추();
};
$("dues").onchange = (e) => { 자료.걷기[e.target.value] = e.target.checked; 다시계산(); 걷기그리기(); };
$("ruleList").addEventListener("input", (e) => {
  const c = 자료.조건[e.target.closest("[data-rule]").dataset.rule], k = e.target.dataset.k;
  c[k] = k === "이름" ? e.target.value : 숫자(e.target.value);
  if (k === "주기") { c.첫달 = 1; 조건그리기(); document.querySelector(`[data-rule="${자료.조건.indexOf(c)}"] [data-k="주기"]`).focus(); }
  다시계산(); 조건미리();
});
$("ruleList").onclick = (e) => {
  if (!e.target.hasAttribute("data-del")) return;
  const i = e.target.closest("[data-rule]").dataset.rule;
  if (!confirm(`${자료.조건[i].이름 || "이"} 조건을 지울까요?`)) return;
  자료.조건.splice(i, 1);
  다시계산(); 조건그리기();
};
$("addRule").onclick = () => {
  자료.조건.push(새조건("", 0));
  다시계산(); 조건그리기();
  document.querySelector(`[data-rule="${자료.조건.length - 1}"] input`).focus();
};
$("rounds").addEventListener("input", (e) => {
  const c = 자료.차수[e.target.closest("[data-round]").dataset.round], { f, s } = e.target.dataset;
  if (!f && !s) return;
  const 값 = e.target.hasAttribute("data-money") ? 숫자(e.target.value) : e.target.value;
  if (f) c[f] = 값; else c.찬조[e.target.closest("[data-sponsor]").dataset.sponsor][s] = 값;
  다시계산();
});
$("rounds").addEventListener("change", async (e) => {
  if (!e.target.hasAttribute("data-photo")) return;
  const i = Number(e.target.closest("[data-round]").dataset.round), c = 자료.차수[i], 파일들 = [...e.target.files];
  e.target.value = "";
  let 넣음 = 0, 마지막;
  for (const 파일 of 파일들) {
    try { const id = 새id(); await 사진("put", await 줄이기(파일), id); c.영수증.push(id); 넣음++; 마지막 = 파일; }
    catch { 알림("사진을 넣지 못했습니다. 다른 사진으로 해 보세요."); }
  }
  if (!넣음) return;
  저장();
  const 지금 = 자료.차수.indexOf(c);
  if (지금 >= 0) await 사진그리기(지금);
  다시계산();
  if (넣음 === 파일들.length) 알림("영수증을 저장했습니다.");
  금액읽기(c, 마지막);
});
$("rounds").addEventListener("click", async (e) => {
  const 단추 = e.target.closest("button");
  if (!단추) return;
  const i = Number(단추.closest("[data-round]").dataset.round), c = 자료.차수[i];
  if (단추.dataset.set) {
    c.금액 = Number(단추.dataset.set);
    읽음.set(c, { 글: `${원(c.금액)}을 비용에 넣었습니다. 영수증과 맞는지 확인해 주세요.` });
    비용칸(c);
  } else if (단추.dataset.do === "addSponsor") {
    c.찬조.push({ 이름: "", 금액: 0, 받은곳: "통장" });
    비용그리기();
    document.querySelector(`[data-round="${i}"] [data-sponsor="${c.찬조.length - 1}"] input`).focus();
  } else if (단추.dataset.do === "delSponsor") {
    c.찬조.splice(단추.closest("[data-sponsor]").dataset.sponsor, 1);
    비용그리기();
  } else if (단추.dataset.do === "delRound" && confirm(`${i + 1}차의 비용, 참석, 찬조, 영수증을 지울까요?`)) {
    자료.차수.splice(i, 1);
    비용그리기();
    안쓰는사진버리기(c.영수증).catch(() => 알림("영수증 사진을 지우지 못했습니다."));
  }
});
$("addRound").onclick = () => {
  자료.차수.push(새차수(자료.차수.at(-1).참석));
  비용그리기();
  document.querySelector(`[data-round="${자료.차수.length - 1}"] input`).focus();
  알림("앞 차수 참석자를 그대로 넣었습니다. 먼저 간 분만 풀어 주세요.");
};
$("attend").onchange = (e) => {
  const c = 자료.차수[e.target.dataset.att];
  c.참석 = c.참석.filter((id) => id !== e.target.value);
  if (e.target.checked) c.참석.push(e.target.value);
  다시계산();
};
$("attend").onclick = (e) => {
  if (!e.target.dataset.all) return;
  const c = 자료.차수[e.target.dataset.all];
  c.참석 = c.참석.length === 자료.회원.length ? [] : 자료.회원.map((m) => m.id);
  비용그리기();
};
$("people").onclick = (e) => {
  const id = e.target.dataset.got;
  if (!id) return;
  const p = 결과.사람.find((x) => x.id === id);
  if (p.잔액 >= 0 && !confirm(`${p.이름}님 입금 기록 ${원(p.입금)}을 지울까요?`)) return;
  자료.입금[id] = p.잔액 < 0 ? p.입금 - p.잔액 : 0;
  다시계산();
  document.querySelector(`[data-got="${id}"]`)?.focus();
};
$("people").onchange = (e) => { if (e.target.dataset.paid) { 자료.입금[e.target.dataset.paid] = 숫자(e.target.value); 다시계산(); } };
const 글하기 = (보냄) => async () => {
  const 글 = 보일글();
  if (!글) return 알림(못씀());
  const 됨 = await (보냄 ? 보내기(글.글, false) : 복사(글.글, false));
  if (됨 && !자료.수정) { if (글.지난) 글.지난.글보냄 = true; else 자료.글보냄 = 글열쇠(); 저장(); }
};
$("shareNotice").onclick = $("payShare").onclick = 글하기(true);
$("copyNotice").onclick = $("payCopy").onclick = 글하기(false);
$("copyLedger").onclick = () => { const 글 = 보일글(); 글?.장부 ? 복사(글.장부, false, "팀장과의 대화에") : 알림(못씀()); };

$("memberForm").onsubmit = (e) => {
  e.preventDefault();
  const 이름 = $("newName").value.trim();
  const 탈 = !이름 ? "이름을 적어 주세요." : 자료.회원.some((m) => m.이름.trim() === 이름) ? `${이름}님은 이미 있습니다.` : "";
  if (!탈) { 자료.회원.push({ id: 새id(), 이름, 이전: 0, 직책: new FormData(e.target).get("role") }); e.target.reset(); 다시계산(); 회원그리기(); $("newName").value = ""; 알림(`${이름}님을 추가했습니다.`); }
  $("memberError").textContent = 탈;
  $("newName").focus();
};
$("memberList").addEventListener("input", (e) => {
  const 줄 = e.target.closest("li"), m = 자료.회원[줄.dataset.m];
  if (e.target.value === "총무" && e.target.dataset.k === "직책") { e.target.value = m.직책 || "회원"; 넘길이 = m.id; return 가기("handover"); } // 새 총무가 받아야 바뀐다
  m.이름 = 줄.querySelector('[data-k="이름"]').value;
  m.직책 = 줄.querySelector('[data-k="직책"]').value;
  m.이전 = 숫자(줄.querySelector('[data-k="이전"]').value) * Number(줄.querySelector('[data-k="꼴"]').value) || 0;
  줄.querySelector("summary").innerHTML = 회원줄(m);
  다시계산();
});
$("memberList").onclick = (e) => {
  if (e.target.dataset.do !== "delMember") return;
  const i = Number(e.target.closest("li").dataset.m), m = 자료.회원[i];
  if (자료.차수.some((c) => c.결제 === m.id || c.찬조.some((s) => s.받은곳 === m.id))) {
    return 알림(`${m.이름}님은 결제했거나 찬조를 받은 사람입니다. 모임 내역 화면에서 먼저 바꿔 주세요.`);
  }
  if (m.이름 && !confirm(`${m.이름}님을 명단에서 지울까요?`)) return;
  자료.회원.splice(i, 1);
  자료.차수.forEach((c) => (c.참석 = c.참석.filter((id) => id !== m.id)));
  다시계산(); 회원그리기();
};
function 명단넣기(글) {
  let 새것;
  $("importError").textContent = "";
  try { 새것 = 가져오기(글); } catch (err) { return void ($("importError").textContent = err.message); }
  const { 회원, 지난모임 } = 새것;
  if (!confirm(`회원 ${회원.length}명${지난모임.length ? `과 지난 모임 ${지난모임.length}회` : ""}를 가져올까요?\n${지금모임().이름}에 있던 회원, 비용, 영수증, 지난 모임은 지워지고 걷는 돈 설정은 남습니다.`)) return;
  $("paste").value = "";
  const 전총무 = 총무이름();
  통째로({ ...빈자료(), 조건: 자료.조건, 회원: 회원.map((m) => ({ id: 새id(), ...m, 직책: 자료.회원.find((x) => x.이름.trim() === m.이름)?.직책 || "회원" })), 지난모임: 지난모임.map((p) => ({ id: 새id(), ...p })), ...(지난모임.length ? { 모임일: 첫날(다음달(지난모임[0].날짜)) } : {}) }, `회원 ${회원.length}명을 가져왔습니다.`);
  지금모임().총무 = 자료.회원.find((m) => m.이름 === 전총무)?.id; delete 지금모임().넘기는중; 저장();
  가기("home");
}
$("doPaste").onclick = () => 명단넣기($("paste").value);
$("importFile").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try { 명단넣기(await f.text()); } catch { $("importError").textContent = "파일을 읽지 못했습니다."; }
};
$("photoClose").onclick = () => $("photo").close();
$("photoRead").onclick = async () => {
  const c = 자료.차수.find((x) => x.영수증.includes(볼사진));
  $("photo").close();
  try { if (c) 금액읽기(c, await 사진("get", 볼사진)); } catch { 알림("저장한 사진을 열지 못했습니다."); }
};
$("photoDelete").onclick = async () => {
  if (!confirm("이 영수증 사진을 지울까요?")) return;
  const id = 볼사진;
  (자료.수정 ? 자료.차수 : 모든차수()).forEach((c) => (c.영수증 = c.영수증.filter((x) => x !== id)));
  저장(); $("photo").close();
  document.querySelector(`[data-shot="${id}"]`)?.remove();
  try { await 안쓰는사진버리기([id]); } catch { 알림("사진을 지우지 못했습니다."); }
};
