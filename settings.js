// 설정과 그 안의 화면들: 이름과 색, 새 모임, 공지와 입금 계좌, 백업, 사용법
"use strict";
const { 아이콘들 } = 모임함;
const 점 = (색) => `<i class="dot" style="background:${색}"></i>`;

// 앱을 올릴 때마다 sw.js의 판 번호와 함께 고친다
const 앱판 = "2027-01-02-11";
const 앱공지 = [
  ["2027-01-02", "홈 모양이 바뀌었습니다", "모임 카드의 원은 몇 명이 냈는지 보여 줍니다. 카드를 옆으로 밀면 지난 모임이 나옵니다. 그 아래 진행선도 보고 있는 모임의 것으로 바뀝니다. 지금 할 일을 누르면 바로 그 화면으로 갑니다."],
  ["2027-01-02", "메뉴가 바뀌었습니다", "아래 메뉴가 홈, 정산, 내역 추가, 글 공유, 설정으로 바뀌었습니다. 모임 이름, 회원, 걷는 돈, 입금 계좌는 홈 오른쪽 위의 점 세 개에서 고칩니다. 모임을 마치면 가운데 내역 추가를 눌러 비용과 참석을 넣습니다. 지난 모임은 홈의 모임 카드를 옆으로 밀면 나옵니다. 기록과 안 낸 돈은 그대로 있습니다."],
];
const 설정줄 = (갈곳, d, 이름, 값 = "") => `<li><a href="#${갈곳}">${그림(d)}<b>${이름}</b><span class="val">${값}</span>${화살}</a></li>`;
const 안내표 = "M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17";

/* 앱 설정. 어느 모임을 보고 있든 같다 */
설정화면.settings = () => {
  $("view-settings").innerHTML = `<h2 class="group">앱</h2><ul class="card go set">
    ${설정줄("news", "M4 10v4h3l8 4V6l-8 4zM18 9.500c1 1.400 1 3.600 0 5", "앱 공지사항", 날(앱공지[0][0]))}
    ${설정줄("help", `${안내표}M9.600 9.600a2.500 2.500 0 0 1 4.800.9c0 1.700-2.400 2.100-2.400 3.600M12 17.200h.01`, "사용법")}
    <li><div class="still">${그림(`${안내표}M12 11v5.500M12 7.800h.01`)}<b>현재 버전</b><span class="val">${앱판}</span></div></li></ul>
    <h2 class="group">자료</h2><ul class="card go set">
    ${설정줄("backup", "M12 4v10M8 10l4 4 4-4M4.500 16v2.500A1.500 1.500 0 0 0 6 20h12a1.500 1.500 0 0 0 1.500-1.500V16", "백업과 되살리기", 통장.백업일 ? 날(통장.백업일) : "아직 안 함")}
    ${설정줄("move", "M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM14 14h6M14 17.500h3M20 17v3", "다른 기기로 옮기기")}</ul>
    <p class="hint intro">회원, 걷는 돈, 입금 계좌처럼 모임마다 다른 것은 홈 오른쪽 위의 점 세 개에서 고칩니다.</p>
    <p class="brand"><img src="logo.svg" alt="" width="56" height="56">옥총무</p>`;
};
$("view-news").innerHTML = 앱공지.map(([날짜, 제목, 글]) => `<div class="card"><h2>${제목}</h2><p class="hint">${날짜.slice(0, 4)}년 ${날(날짜)}</p><p class="intro">${글}</p></div>`).join("");

/* 모임 설정. 지금 보는 모임에만 쓰인다 */
설정화면.group = () => {
  const g = 지금모임(), 혼자 = 통장.모임.length < 2, 메인 = g.id === 통장.메인;
  const 넘긴 = !!g.넘김, 글줄 = (시트, d, 이름, 값) => `<li><button type="button" data-sheet="${시트}">${그림(d)}<b>${이름}</b><span class="val">${값}</span>${화살}</button></li>`; // 총무를 넘긴 모임은 고치는 줄을 뺀다
  $("view-group").innerHTML = `<ul class="card go set">
    ${넘긴 ? `<li><div class="still">${그림(아이콘들.사람)}<b>총무</b><span class="val">${esc(g.넘김.이름) || "바뀜"}</span></div></li>` : 설정줄("theme", "M12 4a8 8 0 1 0 0 16c1.300 0 1.900-.8 1.900-1.700 0-1.300-1-1.500-1-2.600 0-.9.7-1.500 1.700-1.500H17a3 3 0 0 0 3-3C20 7 16.400 4 12 4zM8 11h.01M11 8h.01M15 8.500h.01", "이름과 색", `${esc(g.이름)}${점(색들[g.색][1])}`)}
    ${혼자 ? "" : `<li><${메인 ? 'div class="still"' : 'button type="button" id="makeMain"'}>${그림(아이콘들.집)}<b>메인 모임</b><span class="val">${메인 ? "지금 메인입니다" : "메인으로 정하기"}</span>${메인 ? 체크 : 화살}</${메인 ? "div" : "button"}></li>`}
    ${넘긴 ? "" : 글줄("공지", "M4 10v4h3l8 4V6l-8 4zM18 9.500c1 1.400 1 3.600 0 5", "모임 공지", esc(g.공지) || "없음")}</ul>
    ${넘긴 ? "" : `<h2 class="group">회원</h2><ul class="card go set">${설정줄("members", 아이콘들.사람, "회원과 직책", `${자료.회원.length}명`)}${설정줄("handover", "M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4", "총무 넘기기", g.넘기는중 ? "넘기는 중" : esc(총무이름(g)) || "정하지 않음")}
    ${보관함.켜짐() ? 설정줄("share", "M15 8.500a3 3 0 1 0-3-3M4 19c.7-3 2.800-4.500 5.500-4.500S14.300 16 15 19M9.500 11.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18.500 11v6M15.500 14h6", "회원 초대", g.공유 ? "공유 중" : "꺼짐") : ""}
    ${설정줄("import", "M12 15V5M8 9l4-4 4 4M4.500 16v2.500A1.500 1.500 0 0 0 6 20h12a1.500 1.500 0 0 0 1.500-1.500V16", "명단 가져오기")}</ul>
    <h2 class="group">회비</h2><ul class="card go set">${설정줄("rules", "M5 7h14M5 12h14M5 17h14M9 5v4M15 10v4M10 15v4", "걷는 돈", 자료.조건.length ? esc(자료.조건.map((c) => c.이름).filter(Boolean).join(", ")) : "없음")}
    ${글줄("계좌", "M4 9.500L12 5l8 4.500zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.500h16", "입금 계좌", g.계좌 ? esc(g.계좌.은행) : "없음")}</ul>`}
    <button type="button" class="line wide red" id="delGroup">${esc(g.이름)} 삭제</button>`;
};
$("view-group").onclick = (e) => {
  const 단추 = e.target.closest("button"), g = 지금모임();
  if (단추?.id === "makeMain") { 통장.메인 = g.id; 저장(); 설정화면.group(); 알림(`메인 모임: ${g.이름}`); }
  if (단추?.id === "delGroup") 모임지우기(g);
};
async function 모임지우기(g) {
  if (!confirm(`이 모임을 삭제할까요? ${g.이름}\n회원 ${자료.회원.length}명, 지난 모임 ${자료.지난모임.length}회, 영수증 사진이 모두 지워집니다.${g.공유 && !g.넘김 ? " 회원이 가진 링크도 끊깁니다." : ""} 되돌릴 수 없습니다.`)) return;
  if (!자료.예시 && 자료.지난모임.length && !confirm("정말 삭제할까요? 필요하면 먼저 백업해 주세요.")) return;
  if (g.공유 && !g.넘김) try { await 링크끊기(g); } catch (e) { return 알림(`회원 링크를 끊지 못해 삭제하지 않았습니다. ${탈말(e)}`); }
  통장.모임 = 통장.모임.filter((x) => x !== g);
  if (!통장.모임.length) 통장.모임 = [빈모임(새id(), "우리 모임", { ...빈자료(), 조건: [] })];
  if (!통장.모임.some((x) => x.id === 통장.메인)) 통장.메인 = 통장.모임[0].id;
  통장.지금 = 통장.메인;
  자료 = 지금모임().자료;
  저장();
  if (g.옛것) localStorage.removeItem(옛이름); // 모임이 하나뿐이던 때의 저장에도 이 모임의 이름이 남아 있다
  가기("home"); 알림("모임을 삭제했습니다.");
  남는사진지우기().catch(() => 알림("영수증 사진을 지우지 못했습니다."));
}
async function 남는사진지우기() {
  const 씀 = new Set(통장.모임.flatMap((g) => 모든차수(g.자료)).flatMap((c) => c.영수증));
  await 사진버리기((await 사진("getAllKeys")).filter((id) => !씀.has(id)));
}

/* 이름과 색. 새 모임도 같은 화면을 쓴다 */
function 모양그리기(곳, 새로) {
  const g = 새로 ? { 이름: "", 아이콘: "사람", 색: 색들.findIndex((_, k) => !통장.모임.some((x) => x.색 === k)) } : 지금모임();
  if (g.색 < 0) g.색 = 0;
  곳.innerHTML = `<form class="card look"><label>모임 이름<input name="이름" maxlength="20" autocomplete="off" placeholder="모임 이름을 적으세요" value="${esc(g.이름)}"></label>${새로 ? '<label class="intro">내 이름<input name="내이름" maxlength="20" autocomplete="off" placeholder="모임에서 부르는 이름"></label><p class="hint intro">모임을 만든 사람이 총무가 됩니다. 총무는 나중에 바꿀 수 있습니다.</p><label class="check"><input type="checkbox" name="겸함"><span>회장도 겸합니다</span></label>' : ""}
    <fieldset><legend>아이콘</legend><div class="picks">${Object.keys(아이콘들).map((n) => `<label class="pick icon"><input type="radio" name="아이콘" value="${n}" aria-label="${n}"${n === g.아이콘 ? " checked" : ""}><span>${모임그림({ 아이콘: n })}</span></label>`).join("")}</div></fieldset>
    <fieldset><legend>색</legend><div class="picks">${색들.map(([n, 색], k) => `<label class="pick"><input type="radio" name="색" value="${k}" aria-label="${n}"${k === g.색 ? " checked" : ""}><span style="background:${색}">${체크}</span></label>`).join("")}</div></fieldset>
    <div class="preview"><span class="mark"></span><b></b></div>
    <p class="error" aria-live="polite"></p><button class="main wide">${새로 ? "모임 만들기" : "저장"}</button></form>`;
  const 폼 = 곳.firstElementChild, 값 = () => { const f = new FormData(폼); return { 이름: f.get("이름").trim(), 아이콘: f.get("아이콘"), 색: Number(f.get("색")) }; };
  const 보기 = () => { const v = 값(); 색입히기(v, 폼); 폼.querySelector(".mark").innerHTML = 모임그림(v); 폼.querySelector(".preview b").textContent = v.이름 || "모임 이름"; };
  폼.oninput = 보기; 보기();
  폼.querySelector('[name="색"]:checked').closest("label").scrollIntoView({ block: "nearest", inline: "center" });
  폼.onsubmit = (e) => {
    e.preventDefault();
    const v = 값(), 탈 = !v.이름 ? "모임 이름을 적어 주세요." : 통장.모임.some((x) => (새로 || x !== g) && x.이름 === v.이름) ? "같은 이름의 모임이 이미 있습니다." : "";
    const 내이름 = 새로 ? 폼.elements.내이름.value.trim() : "", 탈2 = 탈 || (새로 && !내이름 ? "내 이름을 적어 주세요." : "");
    폼.querySelector(".error").textContent = 탈2;
    if (탈2) return 폼.elements[탈 ? "이름" : "내이름"].focus();
    if (!새로) { Object.assign(g, v); 저장(); 가기("group"); return 알림("저장했습니다."); }
    const 나 = { id: 새id(), 이름: 내이름, 이전: 0, 직책: 폼.elements.겸함.checked ? "회장" : "회원" }, 새것 = 빈모임(새id(), v.이름, { ...빈자료(), 조건: [], 회원: [나] }, { ...v, 총무: 나.id });
    // 예시만 있던 앱에서는 처음 만든 모임이 메인이 된다
    if (통장.모임.find((x) => x.id === 통장.메인).자료.예시) 통장.메인 = 새것.id;
    통장.모임.push(새것);
    모임열기(새것.id); 알림(`모임을 만들었습니다. 총무: ${내이름}`);
  };
}
설정화면.theme = () => 모양그리기($("view-theme"), false);
설정화면.new = () => 모양그리기($("view-new"), true);

/* 공지와 입금 계좌 */
let 시트 = "";
document.addEventListener("click", (e) => {
  const 단추 = e.target.closest("[data-sheet], [data-copyacc]");
  if (!단추) return;
  const g = 지금모임();
  if (단추.hasAttribute("data-copyacc")) return 복사(g.계좌.번호, false, "보낼 곳에");
  시트 = 단추.dataset.sheet;
  const 공지 = 시트 === "공지", 있음 = !!g[시트];
  $("noticePart").hidden = !공지; $("accountPart").hidden = 공지; $("sheetDelete").hidden = !있음;
  $("sheetTitle").textContent = `${공지 ? "공지" : "입금 계좌"} ${있음 ? "고치기" : "넣기"}`;
  $("sheetError").textContent = "";
  $("noticeText").value = g.공지; $("accBank").value = g.계좌?.은행 || ""; $("accHolder").value = g.계좌?.예금주 || ""; $("accNumber").value = g.계좌?.번호 || "";
  $("sheet").showModal();
});
function 시트저장(값, 글) {
  지금모임()[시트] = 값;
  저장(); $("sheet").close();
  if (화면 === "home") 홈그리기(); else if (화면 === "group") 설정화면.group(); else if (화면 === "share") 공유그리기(); else 다시계산();
  document.querySelector(`#view-${화면} [data-sheet="${시트}"]`)?.focus({ preventScroll: true });
  알림(글);
  if (시트 === "계좌") 계좌바뀜();
}
$("sheetForm").onsubmit = (e) => {
  e.preventDefault();
  const 읽기 = (id) => $(id).value.trim(), 탈 = (글, id) => { $("sheetError").textContent = 글; $(id).focus(); };
  if (시트 === "공지") return 읽기("noticeText") ? 시트저장(읽기("noticeText").replace(/\s+/g, " "), "공지를 저장했습니다.") : 탈("공지 글을 적어 주세요.", "noticeText");
  const 계 = { 은행: 읽기("accBank"), 번호: 읽기("accNumber"), 예금주: 읽기("accHolder") };
  if (!계.은행) return 탈("은행 이름을 적어 주세요.", "accBank");
  if (!/\d{4}/.test(계.번호.replace(/\D/g, ""))) return 탈("계좌번호를 적어 주세요.", "accNumber");
  시트저장(계, "입금 계좌를 저장했습니다.");
};
$("sheetDelete").onclick = () => { if (confirm(시트 === "공지" ? "공지를 지울까요?" : "입금 계좌를 지울까요?")) 시트저장(시트 === "공지" ? "" : null, "지웠습니다."); };
$("sheetClose").onclick = () => $("sheet").close();

/* 백업. 모든 모임과 영수증 사진을 파일 하나에 담는다 */
설정화면.backup = () => { $("backupInfo").textContent = 통장.백업일 ? `마지막 백업은 ${통장.백업일.slice(0, 4)}년 ${날(통장.백업일)}입니다.` : "아직 백업한 적이 없습니다."; $("backupError").textContent = ""; };
const 글로 = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
async function 백업꾸리기() {
  const 만든날 = 오늘(), 담을 = { ...통장, 백업일: 만든날, 모임: 통장.모임.map((g) => ({ ...g, 자료: 떼자료(g.자료) })) }, 사진들 = {};
  for (const id of new Set(담을.모임.flatMap((g) => 모든차수(g.자료)).flatMap((c) => c.영수증))) { const b = await 사진("get", id); if (b) 사진들[id] = await 글로(b); }
  return new Blob([JSON.stringify({ 옥총무백업: 1, 만든날, 통장: 담을, 사진: 사진들 })], { type: "application/json" });
}
async function 되살려넣기(글) {
  const 아님 = () => new Error("옥총무 백업 파일이 아니거나 파일이 상했습니다.");
  let d;
  try { d = JSON.parse(글); } catch { throw 아님(); }
  if (d?.옥총무백업 !== 1 || !d.사진 || typeof d.사진 !== "object") throw 아님();
  const 새것 = 통장검사(d.통장), 그림들 = Object.entries(d.사진);
  if (!그림들.every(([, v]) => typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(v))) throw 아님();
  if (!confirm(`${날(d.만든날)}에 만든 백업입니다.\n모임: ${새것.모임.map((g) => `${g.이름} (회원 ${g.자료.회원.length}명)`).join(", ")}\n\n지금 앱에 있는 모든 모임을 지우고 이 내용으로 바꿀까요?`)) return false;
  // 백업에 없는 공유 링크는 되살린 뒤에 끌 길이 없으므로 먼저 끊는다
  const 남는링크 = new Set(새것.모임.map((g) => g.공유?.문서));
  for (const g of 통장.모임) if (g.공유 && !g.넘김 && !남는링크.has(g.공유.문서)) try { await 링크끊기(g); } catch (e) { throw new Error(`회원 링크를 끊지 못해 되살리지 않았습니다. ${탈말(e)}`); }
  새것.공유열쇠 ??= 통장.공유열쇠;
  새것.모임.forEach(총무맞춤);
  for (const [id, v] of 그림들) await 사진("put", await (await fetch(v)).blob(), id);
  localStorage.setItem(저장이름, JSON.stringify(새것)); // 자리가 모자라면 여기서 멈추고 지금 자료를 그대로 둔다
  통장 = 새것; 자료 = 지금모임().자료;
  await 남는사진지우기().catch(() => {});
  return true;
}
$("backupMake").onclick = async (e) => {
  e.target.disabled = true;
  try {
    const url = URL.createObjectURL(await 백업꾸리기());
    Object.assign(document.createElement("a"), { href: url, download: `옥총무_백업_${오늘()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    통장.백업일 = 오늘(); 저장(); 설정화면.backup();
    알림("백업 파일을 만들었습니다. 내려받은 파일에서 확인해 주세요.");
  } catch { $("backupError").textContent = ""; 알림("백업 파일을 만들지 못했습니다."); }
  e.target.disabled = false;
};
$("backupFile").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = ""; $("backupError").textContent = "";
  if (!f) return;
  try { if (await 되살려넣기(await f.text())) { 가기("home"); 알림("백업을 되살렸습니다."); } }
  catch (err) { await 남는사진지우기().catch(() => {}); $("backupError").textContent = err.name === "QuotaExceededError" ? "기기의 저장 공간이 모자라 되살리지 못했습니다. 지금 자료는 그대로입니다." : err.message; }
};

/* 사용법 */
$("view-help").innerHTML = [
  ["처음 시작하기", "홈 오른쪽 위의 점 세 개를 누르면 모임 설정이 열립니다. 회원과 직책에서 이름을 추가하고, 걷는 돈에서 상조나 예비처럼 매달 걷는 돈을 정합니다. 한 번 정하면 다음 모임에도 그대로 씁니다."],
  ["모임 뒤 정산하기", "아래 가운데 내역 추가를 누르고 비용을 적은 뒤 참석한 회원을 체크합니다. 영수증을 찍으면 금액을 읽어 넣으니 맞는지 꼭 확인해 주세요. 다음에 또 모이면 내역 추가를 다시 누릅니다. 앞 모임은 지난 모임으로 보관되고, 안 낸 돈과 보유금은 저절로 넘어갑니다."],
  ["2차와 찬조", "2차 추가를 누르고 먼저 간 분만 체크를 풀면 됩니다. 찬조를 받았으면 찬조 추가에 이름과 금액을 적습니다. 비용에서 찬조를 뺀 돈만 나눕니다."],
  ["돈 받기", "아래 정산에서 돈을 낸 회원의 받기를 누릅니다. 일부만 냈으면 계산 보기를 열어 받은 금액을 적습니다. 입금 계좌를 넣어 두면 번호를 바로 복사해 보낼 수 있습니다."],
  ["한 달에 여러 번 모일 때", "모일 때마다 내역 추가를 누르면 됩니다. 상조나 예비처럼 매달 걷는 돈은 그 달 첫 모임에만 들어가고, 두 번째 모임부터는 모임 비용만 나눕니다."],
  ["글 공유", "비용과 참석을 넣으면 회비 안내 글이 저절로 써집니다. 밴드·카톡으로 보내기를 누르고 올릴 곳을 고르세요."],
  ["지난 모임 고치기", "홈의 모임 카드를 옆으로 밀어 그 모임을 누르고 수정을 누릅니다. 저장하면 뒤의 모임과 지금 낼 돈까지 함께 고쳐집니다."],
  ...(보관함.켜짐() ? [["회원 초대", "모임 설정의 회원 초대에서 공유를 시작하고 링크를 단톡방에 보냅니다. 회원은 링크를 눌러 보기만 합니다. 금액을 고친 뒤에는 새 내용 올리기를 눌러야 회원 화면이 바뀝니다. 링크가 밖으로 퍼졌으면 링크 새로 만들기를 누르세요."]] : []),
  ["총무 바꾸기", "모임을 만든 사람이 총무이고, 총무는 한 사람입니다. 모임 설정의 총무 넘기기에서 새 총무를 고르고 QR을 보여 주세요. 새 총무가 비춰 받은 뒤 나온 번호를 적으면 끝납니다. 넘긴 휴대폰에서는 보기만 됩니다. 회장은 이름표이며 총무를 겸할 수 있습니다."],
  ["모임이 여러 개일 때", "홈 맨 아래 다른 모임 만들기로 모임을 더합니다. 앱을 열면 메인 모임이 먼저 나오고, 메인은 모임 설정에서 바꿉니다. 회원, 금액, 공지, 계좌는 모임마다 따로 저장됩니다."],
  ["백업", "자료는 이 기기에 저장됩니다. 회원 초대를 켠 모임만 보이는 내용이 잠겨서 인터넷에도 올라갑니다. 휴대폰을 바꾸거나 인터넷 기록을 지우기 전에는 꼭 백업해 주세요. 백업 파일에는 회원 이름과 금액이 들어 있으니 아무에게나 보내지 마세요."],
].map(([제목, 글]) => `<div class="card"><h2>${제목}</h2><p>${글}</p></div>`).join("");

/* 시작 */
화면열기();
if (못읽음) 알림("저장된 자료를 읽지 못했습니다. 백업 파일이 있으면 설정에서 되살려 주세요.");

// 휴대폰이 저장 공간을 비울 때 회원과 영수증을 지우지 않게 부탁하고, 인터넷 없이도 열리게 한다
navigator.storage?.persist?.().catch(() => {});
if (location.protocol === "https:") navigator.serviceWorker?.register("sw.js").catch(() => {});
