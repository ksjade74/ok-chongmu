"use strict";
const $ = (id) => document.getElementById(id);
const { 계산, 안내글, 장부용, 기록, 가져오기, 원 } = 총무;
const 저장이름 = "모임총무.v1";
const 새id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const 숫자 = (s) => Number(String(s).replace(/\D/g, "").slice(0, 10)) || 0;
const 쉼표 = (n) => (n ? n.toLocaleString("ko-KR") : "");
const 오늘 = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const 새차수 = (참석 = []) => ({ 장소: "", 금액: 0, 결제: "통장", 참석: [...참석], 찬조: [], 영수증: [] });
const 빈자료 = () => ({ 예시: false, 모임일: 오늘(), 월회비: 20000, 회원: [], 차수: [새차수()], 입금: {}, 지난모임: [] });
const 예시자료 = () => ({
  예시: true, 모임일: "2027-01-09", 월회비: 20000, 입금: {},
  회원: [["a", "김하늘", 0], ["b", "이바다", 0], ["c", "박나무", 10000], ["d", "최구름", 0], ["e", "정노을", -20000], ["f", "한별", 0]].map(([id, 이름, 이전]) => ({ id, 이름, 이전 })),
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

let 자료, 결과, 화면 = "home", 볼사진 = null;
try { 자료 = JSON.parse(localStorage.getItem(저장이름)) || 예시자료(); } catch { 자료 = 예시자료(); }
자료.지난모임 ??= 자료.예시 ? 예시자료().지난모임 : [];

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
async function 줄이기(파일) {
  const url = URL.createObjectURL(파일);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const 배 = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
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
  try { localStorage.setItem(저장이름, JSON.stringify(자료)); } catch { 알림("저장하지 못했습니다. 기기의 저장 공간을 확인해 주세요."); }
}
const 고르기 = (값) => [["통장", "회비 통장"], ...자료.회원.map((m) => [m.id, m.이름])]
  .map(([v, t]) => `<option value="${esc(v)}"${v === 값 ? " selected" : ""}>${esc(t)}</option>`).join("");

const 모두 = (차수) => 차수.reduce((s, c) => s + c.금액, 0);
const 날 = (s) => { const [, m, d] = (s || "").split("-").map(Number); return m ? `${m}월 ${d}일` : "날짜 없음"; };
const 모든차수 = () => [...자료.차수, ...자료.지난모임.flatMap((p) => [...p.차수, ...(p.원본?.차수 || [])])];
const 비었나 = () => !모두(자료.차수) && !자료.차수.some((c) => c.참석.length || c.찬조.length || c.영수증.length) && !Object.values(자료.입금).some(Boolean);
const 화살 = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

/* 계산해서 바뀌는 곳만 다시 그린다. 입력 중인 칸은 건드리지 않는다 */
function 다시계산() {
  저장();
  결과 = 계산(자료);
  const 쓴돈 = 모두(결과.차수);
  if (["cost", "pay", "text"].includes(화면)) $("headline").textContent = `${날(자료.모임일)}, 모두 ${원(쓴돈)}`;
  $("sample").hidden = !자료.예시;
  let 오류 = 결과.오류, 주의 = 결과.주의;
  if (화면 === "members") { 오류 = 오류.filter((t) => t.startsWith("이름")); 주의 = []; }
  else if (["history", "past"].includes(화면)) 오류 = 주의 = [];
  else if (!쓴돈 && ["home", "cost"].includes(화면)) 오류 = [];
  $("problems").innerHTML = 오류.map((t) => `<p>${esc(t)}</p>`).join("") + 주의.map((t) => `<p class="soft">${esc(t)}</p>`).join("");
  결과.차수.forEach((c, i) => {
    const 칸 = document.querySelector(`[data-share="${i}"]`);
    if (칸) 칸.innerHTML = `${c.찬조합 ? `${원(c.금액)} - 찬조 ${원(c.찬조합)}<br>` : ""}${원(c.나눌돈)} ÷ ${c.참석.length}명 = <strong>1인 ${원(c.몫)}</strong>`;
  });
  낼돈그리기();
  $("notice").textContent = 결과.오류.length ? "위에 적힌 내용을 고치면 안내 글이 나옵니다." : 안내글(자료, 결과);
}

function 비용그리기() {
  $("date").value = 자료.모임일;
  $("fee").value = 쉼표(자료.월회비) || "0";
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
  자료.차수.forEach((_, i) => 사진그리기(i));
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

/* 메인 화면. 맨 위는 가장 최근 모임과 그 이전 3회 */
function 홈그리기() {
  const 이번 = 모두(자료.차수) > 0;
  const 장 = [
    ...(이번 ? [{ 갈곳: "cost", 때: `${날(자료.모임일)}, 이번 모임`, 차수: 결과.차수.filter((c) => c.금액 > 0) }] : []),
    ...자료.지난모임.filter((p) => 모두(p.차수) > 0).map((p) => ({ 갈곳: `past/${p.id}`, 때: `${날(p.날짜)} 모임`, 차수: p.차수 })),
  ].slice(0, 4);
  $("slides").innerHTML = 장.length ? 장.map((s) => `<button type="button" class="slide" data-go="${esc(s.갈곳)}">
      <span class="when">${s.때}</span><strong>${모두(s.차수).toLocaleString("ko-KR")}<small>원</small></strong>
      ${s.차수.slice(0, 3).map((c, k) => `<span class="line2"><span>${k + 1}차 ${esc(c.장소)}</span><span>${원(c.금액)}</span></span>`).join("")}
      ${s.차수.length > 3 ? `<span class="line2"><span>그 밖에 ${s.차수.length - 3}차례</span></span>` : ""}</button>`).join("")
    : `<div class="slide"><strong>첫 모임</strong><p>${자료.회원.length ? "비용과 참석을 넣으면 각자 낼 돈이 나옵니다." : "함께하는 회원부터 추가해 주세요."}</p>
      <a class="main" href="${자료.회원.length ? "#cost" : "#members"}">${자료.회원.length ? "모임 비용 넣기" : "회원 추가하기"}</a></div>`;
  $("dots").innerHTML = 장.length > 1 ? 장.map((s, k) => `<button type="button" data-dot="${k}" aria-label="${s.때} 보기"></button>`).join("") : "";
  $("slides").scrollLeft = 0;
  점찍기();

  const 안낸 = 결과.사람.filter((p) => p.잔액 < 0).sort((a, b) => a.잔액 - b.잔액), 보유 = 결과.사람.filter((p) => p.잔액 > 0);
  const 사람들 = (목록) => 목록.slice(0, 2).map((p) => esc(p.이름)).join(", ") + (목록.length > 2 ? ` 외 ${목록.length - 2}명` : "");
  const 더함 = (목록) => 원(목록.reduce((s, p) => s + Math.abs(p.잔액), 0));
  const 장수 = 자료.차수.reduce((s, c) => s + c.영수증.length, 0), 찬조 = 결과.차수.reduce((s, c) => s + c.찬조합, 0);
  const 줄 = (갈곳, 이름, 설명, 값) => `<li><a href="#${갈곳}"><span><b>${이름}</b>${설명 ? `<small>${설명}</small>` : ""}</span><span class="val">${값}</span>${화살}</a></li>`;
  $("view-home").innerHTML = (자료.회원.length ? `
    ${이번 || !장.length ? "" : '<button type="button" class="main wide" data-go="cost">새 모임 비용 넣기</button>'}
    <button type="button" class="card owed" data-go="pay">받을 돈
      <span class="big ${안낸.length ? "owe" : ""}"><span>${더함(안낸)}</span>${화살}</span>
      <span class="hint">${안낸.length ? `${안낸.length}명이 아직 안 냈습니다: ${사람들(안낸)}.` : "모두 받았습니다."}${이번 ? "" : " 다음 모임 상조·예비까지 더한 금액입니다."}</span></button>` : "") + `
    <ul class="card go">
      ${줄("cost", "비용과 참석", [장수 ? `영수증 ${장수}장` : "", 찬조 ? `찬조 ${원(찬조)}` : ""].filter(Boolean).join(", ") || (이번 ? "영수증 없음" : "아직 넣지 않았습니다"), 이번 ? 결과.차수.filter((c) => c.금액 > 0).map((c) => `${c.번호}차 ${c.참석.length}명`).join("<br>") : "")}
      ${줄("pay", "보유금", 보유.length ? 사람들(보유) : "보유금이 있는 회원이 없습니다", 보유.length ? 더함(보유) : "")}
      ${줄("text", "안내 글", "밴드나 단톡방에 올릴 글", "")}
      ${줄("members", "회원", "", `${자료.회원.length}명`)}
      ${줄("history", "지난 모임", "", `${자료.지난모임.length}회`)}
    </ul>
    ${자료.회원.length ? `<button type="button" class="line wide" id="closeMeeting">${이번 ? "이번 모임 마감하기" : "모임 없이 이번 달 마감하기"}</button>` : ""}`;
}
function 점찍기() {
  const 칸 = $("slides"), 장 = [...칸.children], 점 = [...$("dots").children];
  const 끝 = 칸.scrollLeft + 칸.clientWidth >= 칸.scrollWidth - 2;
  const 자리 = 장.map((s) => Math.abs(s.offsetLeft - 장[0].offsetLeft - 칸.scrollLeft)), k = 끝 && 장.length > 1 ? 장.length - 1 : 자리.indexOf(Math.min(...자리));
  점.forEach((b, i) => i === k ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  return k;
}
const 장으로 = (k) => $("slides").scrollTo({ left: $("slides").children[k].offsetLeft - $("slides").children[0].offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

function 지난그리기() {
  $("view-history").innerHTML = 자료.지난모임.length ? `<ul class="card go">${자료.지난모임.map((p) => `<li><a href="#past/${esc(p.id)}"><span><b>${날(p.날짜)}</b><small>${esc(p.날짜.slice(0, 4))}년${p.차수.length ? `, ${p.차수.map((c, k) => `${k + 1}차 ${c.인원}명`).join(", ")}` : ", 모임 없음"}</small></span><span class="val">${원(모두(p.차수))}</span>${화살}</a></li>`).join("")}</ul>`
    : '<p class="card hint">아직 지난 모임이 없습니다. 홈에서 모임을 마감하면 여기에 모입니다.</p>';
}
function 지난상세(id) {
  const p = 자료.지난모임.find((x) => x.id === id);
  if (!p) return (location.hash = "history");
  $("headline").textContent = `${날(p.날짜)}, 모두 ${원(모두(p.차수))}`;
  $("view-past").innerHTML = (p.차수.map((c, k) => `<div class="card round"><div class="rhead"><h2>${k + 1}차${c.장소 ? ` ${esc(c.장소)}` : ""}</h2><b>${원(c.금액)}</b></div>
      <p class="share">${c.찬조합 ? `찬조 ${원(c.찬조합)}을 빼고 ` : ""}${c.인원}명이 나눔, <strong>1인 ${원(c.몫)}</strong></p><div class="shots" data-pshots="${k}"></div></div>`).join("") || '<p class="card">모임 없이 상조·예비만 걷은 달입니다.</p>') + `
    ${p.사람.length ? `<div class="card"><h2>마감할 때 잔액</h2><dl class="calc">${p.사람.map((x) => `<dt>${esc(x.이름)}</dt><dd class="${x.잔액 < 0 ? "owe" : x.잔액 ? "hold" : ""}">${x.잔액 < 0 ? `낼 돈 ${원(x.잔액)}` : x.잔액 ? `보유금 ${원(x.잔액)}` : "0원"}</dd>`).join("")}</dl></div>` : ""}
    ${p.글 ? `<div class="card"><h2>안내 글</h2><pre>${esc(p.글)}</pre></div><button type="button" class="line wide" data-past="copy">안내 글 복사</button>` : ""}
    ${p.원본 && 자료.지난모임[0] === p && 비었나() ? '<button type="button" class="line wide" data-past="reopen">마감 취소하고 고치기</button>' : ""}
    <button type="button" class="line wide red" data-past="delete">이 기록 지우기</button>`;
  p.차수.forEach((c, k) => 사진채우기(document.querySelector(`[data-pshots="${k}"]`), c, k + 1));
}

function 낼돈그리기() {
  const 열림 = new Set([...document.querySelectorAll("#people details[open]")].map((d) => d.dataset.id));
  const 받을 = 결과.사람.reduce((s, p) => s + Math.max(0, -p.잔액), 0), 받은 = 결과.사람.reduce((s, p) => s + p.입금, 0);
  $("totals").innerHTML = `<div>받을 돈<strong>${원(받을)}</strong></div><div>받은 돈<strong>${원(받은)}</strong></div>`;
  $("people").innerHTML = 결과.사람.map((p) => {
    const 꼴 = p.잔액 < 0 ? ["낼 돈", "owe"] : p.잔액 > 0 ? ["보유금", "hold"] : [p.입금 ? "입금 완료" : "낼 돈 없음", ""];
    const 줄 = [...p.몫들.map((x) => [`${x.번호}차`, x.금액]), ["상조·예비", 결과.월회비],
      p.이전 > 0 ? ["지난달 보유금", -p.이전] : ["지난달 밀린 돈", -p.이전], ["대신 결제", -p.대신결제], ["대신 받은 찬조", p.받은찬조], ["입금", -p.입금]].filter((x) => x[1]);
    const 단추 = p.잔액 < 0 || p.입금 ? `<button type="button" class="got" data-got="${esc(p.id)}" aria-pressed="${p.잔액 >= 0}" aria-label="${esc(p.이름)} 입금 받음">${p.잔액 < 0 ? "받기" : "받음"}</button>` : "<span></span>";
    return `<li><div class="person"><b>${esc(p.이름)}</b><span class="amount ${꼴[1]}">${원(p.잔액)}<small>${꼴[0]}</small></span>${단추}</div>
      <details data-id="${esc(p.id)}"${열림.has(p.id) ? " open" : ""}><summary>${p.몫들.length ? `${p.몫들.map((x) => `${x.번호}차`).join(", ")} 참석` : "불참"}, 계산 보기</summary>
      <dl class="calc">${줄.map(([t, v]) => `<dt>${t}</dt><dd>${v < 0 ? "- " : ""}${원(v)}</dd>`).join("")}</dl>
      <label>일부만 받았으면 받은 금액<input data-paid="${esc(p.id)}" data-money inputmode="numeric" autocomplete="off" placeholder="0" value="${쉼표(p.입금)}"></label></details></li>`;
  }).join("");
}

function 회원그리기() {
  $("memberError").textContent = $("importError").textContent = "";
  $("memberCount").textContent = `회원 ${자료.회원.length}명`;
  $("memberHint").textContent = 자료.회원.length ? "지난달에서 넘어온 보유금이나 밀린 돈을 함께 적습니다. 이 기기에만 저장됩니다." : "위에 이름을 적고 추가를 누르면 명단이 만들어집니다.";
  $("memberList").innerHTML = 자료.회원.map((m, i) => `<li data-m="${i}">
    <input data-k="이름" aria-label="이름" autocomplete="off" value="${esc(m.이름)}">
    <select data-k="꼴" aria-label="보유금인지 밀린 돈인지"><option value="1">보유</option><option value="-1"${m.이전 < 0 ? " selected" : ""}>밀림</option></select>
    <input data-k="이전" data-money aria-label="지난달에서 넘어온 금액" inputmode="numeric" autocomplete="off" placeholder="0" value="${쉼표(Math.abs(m.이전))}">
    <button type="button" class="text" data-do="delMember" aria-label="${esc(m.이름)} 지우기">지움</button></li>`).join("");
}
const 제목들 = { home: "옥총무", cost: "비용과 참석", pay: "낼 돈", text: "안내 글", members: "회원", history: "지난 모임", past: "지난 모임" };
function 화면열기() {
  const [v, id] = decodeURIComponent(location.hash.slice(1)).split("/");
  화면 = Object.hasOwn(제목들, v) ? v : "home";
  for (const n in 제목들) $(`view-${n}`).hidden = n !== 화면;
  document.querySelectorAll(".tabs a").forEach((a) => {
    const 여기 = ["history", "past"].includes(화면) ? "home" : 화면;
    a.hash === `#${여기}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
  $("title").textContent = 제목들[화면];
  $("headline").textContent = "";
  $("hero").hidden = 화면 !== "home";
  $("back").hidden = 화면 === "home";
  $("back").href = 화면 === "past" ? "#history" : "#home";
  if (화면 === "cost") 비용그리기(); else 다시계산();
  if (화면 === "home") 홈그리기();
  if (화면 === "members") 회원그리기();
  if (화면 === "history") 지난그리기();
  if (화면 === "past") 지난상세(id);
  scrollTo(0, 0);
}
function 가기(v) { if (location.hash === `#${v}`) 화면열기(); else location.hash = v; }
async function 복사(글, 확인 = true) {
  if (확인 && 결과.오류.length) return 알림("위에 적힌 내용을 먼저 고쳐 주세요.");
  try { await navigator.clipboard.writeText(글); }
  catch {
    const t = Object.assign(document.createElement("textarea"), { value: 글 });
    document.body.append(t); t.select();
    const 됨 = document.execCommand("copy"); t.remove();
    if (!됨) return 알림("복사하지 못했습니다. 글을 길게 눌러 복사해 주세요.");
  }
  알림("복사했습니다.");
}
async function 통째로(새것, 글) {
  const 전 = 모든차수().flatMap((c) => c.영수증);
  자료 = 새것;
  저장(); 화면열기(); 알림(글);
  const 남음 = new Set(모든차수().flatMap((c) => c.영수증));
  try { await 사진버리기([...new Set(전)].filter((id) => !남음.has(id))); } catch { 알림("영수증 사진을 지우지 못했습니다."); }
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
    $("photo").showModal();
  }
});

/* 메인 금액 카드: 손가락은 브라우저가 밀어 주고, 마우스는 끌어서 넘긴다 */
let 끌기 = null;
$("slides").addEventListener("scroll", 점찍기, { passive: true });
$("slides").addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0) 끌기 = { x: e.clientX, left: $("slides").scrollLeft, 옮김: false }; });
window.addEventListener("pointermove", (e) => {
  if (!끌기) return;
  const dx = e.clientX - 끌기.x;
  if (!끌기.옮김 && Math.abs(dx) < 6) return;
  끌기.옮김 = true;
  $("slides").classList.add("drag");
  $("slides").scrollLeft = 끌기.left - dx;
});
window.addEventListener("pointerup", (e) => {
  if (!끌기) return;
  const { 옮김, x, left } = 끌기;
  끌기 = null;
  if (!옮김) return;
  const 장 = [...$("slides").children], 첫 = 장[0].offsetLeft;
  const 시작 = 장.reduce((b, s, k) => Math.abs(s.offsetLeft - 첫 - left) < Math.abs(장[b].offsetLeft - 첫 - left) ? k : b, 0), dx = e.clientX - x;
  장으로(Math.max(0, Math.min(장.length - 1, 시작 + (dx < -40 ? 1 : dx > 40 ? -1 : 0))));
  // 끌고 난 뒤의 클릭은 상세로 넘어가지 않게 한다
  const 막기 = (c) => { c.stopPropagation(); c.preventDefault(); };
  window.addEventListener("click", 막기, { capture: true, once: true });
  setTimeout(() => { window.removeEventListener("click", 막기, { capture: true }); $("slides").classList.remove("drag"); }, 350);
});
$("slides").addEventListener("dragstart", (e) => e.preventDefault());
$("dots").onclick = (e) => { if (e.target.dataset.dot) 장으로(Number(e.target.dataset.dot)); };

$("view-home").onclick = (e) => {
  if (e.target.id !== "closeMeeting") return;
  if (결과.오류.length) return 알림(결과.오류[0]);
  const 이번 = 모두(자료.차수) > 0;
  if (!confirm(`${이번 ? "이번 모임을" : "모임 없이 이번 달을"} 마감할까요?\n${이번 ? "지난 모임에 보관하고" : `한 사람에 상조·예비 ${원(자료.월회비)}을 매기고`}, 남은 잔액은 다음 모임으로 넘깁니다.`)) return;
  const { 지난모임, 예시, ...원본 } = 자료;
  통째로({ ...빈자료(), 예시, 월회비: 자료.월회비, 회원: 결과.사람.map((p) => ({ id: p.id, 이름: p.이름, 이전: p.잔액 })),
    지난모임: [{ id: 새id(), ...기록(자료, 결과), 원본 }, ...지난모임] }, "마감했습니다. 잘못 눌렀으면 지난 모임에서 취소할 수 있습니다.");
};
$("view-past").onclick = (e) => {
  const 일 = e.target.dataset.past, p = 자료.지난모임.find((x) => x.id === decodeURIComponent(location.hash).split("/")[1]);
  if (!일 || !p) return;
  const 나머지 = 자료.지난모임.filter((x) => x !== p);
  if (일 === "copy") 복사(p.글, false);
  if (일 === "delete" && confirm(`${날(p.날짜)} 기록과 영수증을 지울까요? 되돌릴 수 없습니다.\n회원 잔액은 그대로입니다.`)) { 통째로({ ...자료, 지난모임: 나머지 }, "기록을 지웠습니다."); }
  if (일 === "reopen" && confirm("마감하기 전으로 되돌릴까요?\n마감한 뒤 고친 회원 금액도 그때로 돌아갑니다.")) {
    const 새회원 = 자료.회원.filter((m) => !p.원본.회원.some((x) => x.id === m.id));
    통째로({ ...p.원본, 예시: 자료.예시, 회원: [...p.원본.회원, ...새회원], 지난모임: 나머지 }, "마감을 취소했습니다.");
    가기("cost");
  }
};
$("date").onchange = (e) => { 자료.모임일 = e.target.value; 다시계산(); };
$("fee").oninput = (e) => { 자료.월회비 = 숫자(e.target.value); 다시계산(); };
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
  let 넣음 = 0;
  for (const 파일 of 파일들) {
    try { const id = 새id(); await 사진("put", await 줄이기(파일), id); c.영수증.push(id); 넣음++; }
    catch { 알림("사진을 넣지 못했습니다. 다른 사진으로 해 보세요."); }
  }
  if (!넣음) return;
  저장();
  const 지금 = 자료.차수.indexOf(c);
  if (지금 >= 0) await 사진그리기(지금);
  if (넣음 === 파일들.length) 알림("영수증을 저장했습니다.");
});
$("rounds").addEventListener("click", async (e) => {
  const 단추 = e.target.closest("button");
  if (!단추) return;
  const i = Number(단추.closest("[data-round]").dataset.round), c = 자료.차수[i];
  if (단추.dataset.do === "addSponsor") {
    c.찬조.push({ 이름: "", 금액: 0, 받은곳: "통장" });
    비용그리기();
    document.querySelector(`[data-round="${i}"] [data-sponsor="${c.찬조.length - 1}"] input`).focus();
  } else if (단추.dataset.do === "delSponsor") {
    c.찬조.splice(단추.closest("[data-sponsor]").dataset.sponsor, 1);
    비용그리기();
  } else if (단추.dataset.do === "delRound" && confirm(`${i + 1}차의 비용, 참석, 찬조, 영수증을 지울까요?`)) {
    자료.차수.splice(i, 1);
    비용그리기();
    사진버리기(c.영수증).catch(() => 알림("영수증 사진을 지우지 못했습니다."));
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
$("copyNotice").onclick = () => 복사(안내글(자료, 결과));
$("copyLedger").onclick = () => 복사(장부용(자료, 결과));

$("memberForm").onsubmit = (e) => {
  e.preventDefault();
  const 이름 = $("newName").value.trim();
  const 탈 = !이름 ? "이름을 적어 주세요." : 자료.회원.some((m) => m.이름.trim() === 이름) ? `${이름}님은 이미 있습니다.` : "";
  if (!탈) { 자료.회원.push({ id: 새id(), 이름, 이전: 0 }); 다시계산(); 회원그리기(); $("newName").value = ""; 알림(`${이름}님을 추가했습니다.`); }
  $("memberError").textContent = 탈;
  $("newName").focus();
};
$("memberList").addEventListener("input", (e) => {
  const 줄 = e.target.closest("li"), m = 자료.회원[줄.dataset.m];
  m.이름 = 줄.querySelector('[data-k="이름"]').value;
  m.이전 = 숫자(줄.querySelector('[data-k="이전"]').value) * Number(줄.querySelector('[data-k="꼴"]').value) || 0;
  다시계산();
});
$("memberList").onclick = (e) => {
  if (e.target.dataset.do !== "delMember") return;
  const i = Number(e.target.closest("li").dataset.m), m = 자료.회원[i];
  if (자료.차수.some((c) => c.결제 === m.id || c.찬조.some((s) => s.받은곳 === m.id))) {
    return 알림(`${m.이름}님은 결제했거나 찬조를 받은 사람입니다. 비용 화면에서 먼저 바꿔 주세요.`);
  }
  if (m.이름 && !confirm(`${m.이름}님을 명단에서 지울까요?`)) return;
  자료.회원.splice(i, 1);
  자료.차수.forEach((c) => (c.참석 = c.참석.filter((id) => id !== m.id)));
  delete 자료.입금[m.id];
  다시계산(); 회원그리기();
};
function 명단넣기(글) {
  let 새것;
  $("importError").textContent = "";
  try { 새것 = 가져오기(글); } catch (err) { return void ($("importError").textContent = err.message); }
  const { 회원, 지난모임, 월회비 } = 새것;
  if (!confirm(`회원 ${회원.length}명${지난모임.length ? `과 지난 모임 ${지난모임.length}회` : ""}를 가져올까요?\n지금 앱에 있는 회원, 비용, 영수증, 지난 모임은 지워집니다.`)) return;
  $("paste").value = "";
  통째로({ ...빈자료(), 월회비: 월회비 ?? 자료.월회비, 회원: 회원.map((m) => ({ id: 새id(), ...m })), 지난모임: 지난모임.map((p) => ({ id: 새id(), ...p })) }, `회원 ${회원.length}명을 가져왔습니다.`);
}
$("doPaste").onclick = () => 명단넣기($("paste").value);
$("importFile").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try { 명단넣기(await f.text()); } catch { $("importError").textContent = "파일을 읽지 못했습니다."; }
};
$("wipe").onclick = () => { if (confirm("회원, 비용, 영수증, 지난 모임을 모두 지울까요? 되돌릴 수 없습니다.")) 통째로(빈자료(), "모두 지웠습니다. 회원부터 추가해 주세요."); };
$("photoClose").onclick = () => $("photo").close();
$("photoDelete").onclick = async () => {
  if (!confirm("이 영수증 사진을 지울까요?")) return;
  const id = 볼사진;
  모든차수().forEach((c) => (c.영수증 = c.영수증.filter((x) => x !== id)));
  저장(); $("photo").close();
  document.querySelector(`[data-shot="${id}"]`)?.remove();
  try { await 사진버리기([id]); } catch { 알림("사진을 지우지 못했습니다."); }
};

화면열기();

// 휴대폰이 저장 공간을 비울 때 회원과 영수증을 지우지 않게 부탁하고, 인터넷 없이도 열리게 한다
navigator.storage?.persist?.().catch(() => {});
if (location.protocol === "https:") navigator.serviceWorker?.register("sw.js").catch(() => {});
