// 총무는 모임마다 한 사람이고, 고치는 권한은 총무 휴대폰에 있다. 모임.총무에 그 회원의 id를 적는다.
// 넘기기: 지금 총무가 QR을 보이고(넘기는중), 새 총무가 비춰 받으면 네 자리 번호가 나온다. 그 번호를 적으면 끝난다(넘김).
// 회원 링크가 있으면 저장소의 주인도 바꾼다. 저장소에는 비밀의 해시만 두고, QR로 비밀을 받은 기기만 주인이 될 수 있다.
"use strict";
let 넘길이 = "";
const 총무이름 = (g = 지금모임()) => 떼자료(g.자료).회원.find((m) => m.id === g.총무)?.이름.trim() || "";
const 네자리 = async (비밀) => String(parseInt((await 보관함.해시(`번호${비밀}`)).slice(0, 8), 16) % 10000).padStart(4, "0");

/* 누가 총무인지 모르는 모임은 홈을 열 때 한 번 묻는다 */
function 총무묻기() {
  const g = 지금모임();
  if (화면 !== "home" || 자료.예시 || 자료.수정 || g.넘김 || 총무이름(g) || !자료.회원.length || document.querySelector("dialog[open]")) return;
  $("whoList").innerHTML = 자료.회원.map((m) => `<li><button type="button" data-who="${esc(m.id)}">${esc(m.이름)}${화살}</button></li>`).join("");
  $("who").showModal();
}
$("who").onclick = (e) => {
  const id = e.target.closest("[data-who]")?.dataset.who;
  if (!id) return;
  지금모임().총무 = id; 저장(); $("who").close(); 알림(`총무: ${총무이름()}`);
};

설정화면.handover = () => 넘기기그리기();
function 넘기기그리기() {
  const g = 지금모임(), 중 = g.넘기는중, 남 = 자료.회원.filter((m) => m.id !== g.총무), 이름 = (id) => esc(자료.회원.find((m) => m.id === id)?.이름 || "");
  if (!남.some((m) => m.id === 넘길이)) 넘길이 = "";
  const 번호 = g.받은번호?.날짜 === 오늘() ? `<div class="card"><h2>이전 총무에게 알려 줄 번호</h2><p class="code">${esc(g.받은번호.번호)}</p><p class="hint">이전 총무가 이 번호를 적으면 그 휴대폰은 보기만 됩니다.</p></div>` : "";
  $("view-handover").innerHTML = 자료.예시 ? '<p class="card">예시 모임은 총무를 넘길 수 없습니다.</p>' : 중 ? `
    <form class="card" id="codeForm"><h2>${이름(중.누구)} 님에게 넘기는 중입니다</h2><p>새 총무 휴대폰에 나온 네 자리 번호를 적어 주세요. 번호를 적어야 넘기기가 끝납니다.</p>
      <label class="intro">번호<input id="codeIn" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="0000"></label><p class="error" id="codeError" role="alert"></p>
      <button class="main wide">넘기기 마치기</button><button type="button" class="line wide" data-hand="qr">QR 다시 보이기</button><button type="button" class="text wide" data-hand="stop">넘기지 않기</button></form>
    <p class="hint intro">새 총무가 이미 받았으면 그 뒤에 여기서 고친 금액은 넘어가지 않습니다.</p>` : `${번호}
    <div class="card"><h2>지금 총무: ${esc(총무이름(g)) || "정하지 않음"}</h2><p>총무는 한 사람이고, 고치는 일은 총무 휴대폰에서만 합니다.</p></div>
    ${남.length ? `<div class="card"><h2>새 총무 고르기</h2><p>두 분이 함께 있을 때 해 주세요. 새 총무가 이 휴대폰의 QR을 비춰 받습니다.</p>
      <ul class="names pickone">${남.map((m) => `<li><label><input type="radio" name="next" value="${esc(m.id)}"${m.id === 넘길이 ? " checked" : ""}><span>${esc(m.이름)}</span></label></li>`).join("")}</ul>
      <button type="button" class="main wide" data-hand="qr"${넘길이 ? "" : " disabled"}>QR 보이기</button></div>
    <div class="card"><h2>넘기면 이렇게 됩니다</h2><ul class="plain"><li>이 휴대폰에서는 보기만 할 수 있습니다.</li><li>지난 모임은 최근 12회까지 넘어갑니다.</li><li>영수증 사진은 넘어가지 않고 이 휴대폰에 남습니다.</li><li>회장 이름표는 그대로입니다.</li>${g.공유 ? "<li>회원이 가진 링크는 그대로 씁니다.</li>" : ""}</ul></div>`
      : '<div class="card"><p>넘겨받을 회원이 없습니다. 회원부터 추가해 주세요.</p><a class="main wide center" href="#members">회원 추가하기</a></div>'}`;
}
$("view-handover").onchange = (e) => { if (e.target.name === "next") { 넘길이 = e.target.value; document.querySelector('[data-hand="qr"]').disabled = false; } };
$("view-handover").onclick = (e) => {
  const 일 = e.target.closest("[data-hand]")?.dataset.hand, g = 지금모임();
  if (일 === "stop" && confirm("넘기기를 그만둘까요?\n새 총무가 이미 QR을 받았으면 그만두지 말고 번호를 적어 주세요.")) 하기(async (g) => {
    if (g.공유) await 보관함.쓰기(await 표얻기(), g.공유.문서, { next: "" }, false);
    delete g.넘기는중; 저장();
  }, "넘기지 않았습니다. 총무는 그대로입니다.");
  if (일 === "qr") {
    if (결과.오류.length) return 알림(결과.오류[0]);
    const 누구 = g.넘기는중?.누구 || 넘길이;
    // QR을 새로 띄울 때마다 비밀을 바꾼다. 앞서 찍힌 QR로는 받을 수 없게 된다
    하기(async (g) => {
      const 비밀 = 보관함.새링크().열쇠;
      if (g.공유) await 보관함.쓰기(await 표얻기(), g.공유.문서, { next: await 보관함.해시(비밀) }, false);
      g.넘기는중 = { 누구, 비밀 }; 저장();
      await QR보이기({ ...g, 총무: 누구 }, { 비밀, 공유: g.공유 });
    }, "새 총무 휴대폰으로 비춰 주세요.");
  }
};
$("view-handover").onsubmit = async (e) => {
  e.preventDefault();
  const g = 지금모임(), 적은 = $("codeIn").value.replace(/\D/g, "");
  if (적은 !== await 네자리(g.넘기는중.비밀)) { $("codeError").textContent = "번호가 다릅니다. 새 총무 화면의 번호를 다시 봐 주세요."; return $("codeIn").focus(); }
  넘김적기(g, g.넘기는중.누구); 가기("home"); 알림("총무를 넘겼습니다.");
};
// 이 기기에서는 이제 보기만 한다. 회원 링크가 없으면 지금 내용을 남겨 두고 그것을 보여 준다
function 넘김적기(g, 누구) {
  const 본 = g.공유 ? undefined : 보일내용(g).본;
  g.총무 = 누구;
  g.넘김 = { 이름: 총무이름(g), 날짜: 오늘(), ...(본 ? { 본 } : {}) };
  delete g.넘기는중; delete g.받은번호; 저장();
}
const 넘긴홈 = (g) => `<div class="mainzone"><section class="hero"><p class="when">${날(g.넘김.날짜)}에 총무를 넘겼습니다</p><strong class="sum passed">${g.넘김.이름 ? `새 총무 ${esc(g.넘김.이름)}` : "총무가 바뀌었습니다"}</strong>
  <p class="before">이 휴대폰에서는 보기만 할 수 있습니다.${g.공유 ? "" : " 넘긴 날까지의 내용이 보입니다."}</p>
  <a class="white" href="${g.공유 ? esc(링크주소(g.공유)) : `view.html#passed.${esc(g.id)}`}" target="_blank" rel="noopener">모임 내용 보기</a></section></div>`;

/* 새 총무가 QR을 받은 뒤. 저장소의 주인을 이 기기로 바꾸고 나서 모임을 저장한다 */
async function 넘겨받기(새것, 있던) {
  const { 비밀, 공유 } = 새것.받기;
  delete 새것.받기;
  if (있던?.공유 && !있던.넘김 && 있던.공유.문서 !== 공유?.문서) await 링크끊기(있던); // 이 기기에서 따로 만든 링크가 남지 않게 한다
  if (공유) {
    const 표 = await 표얻기();
    await 보관함.쓰기(표, 공유.문서, { owner: 표.uid, next: 비밀 }, false);
    새것.공유 = { ...공유, 올린때: new Date().toISOString(), 지문: "", 잔액: {} };
  }
  새것.받은번호 = { 번호: await 네자리(비밀), 날짜: 오늘() };
}
function 번호보이기(g) {
  $("codeText").textContent = g.받은번호.번호;
  $("codeShow").showModal();
  if (g.공유) 하기((x) => 올리기(x, x.공유, false), "회원 링크도 이어받았습니다.");
}
$("codeClose").onclick = () => $("codeShow").close();
