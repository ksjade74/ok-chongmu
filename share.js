// 회원 초대: 회원에게 보여 줄 내용을 꾸려 올리고, 링크를 보내고, 끊는다.
// 모임마다 공유 = { 문서, 열쇠, 계좌보임, 올린때, 지문, 잔액, 다시 }. 기기의 이름표는 통장.공유열쇠에 둔다.
"use strict";
const 본문한도 = 200000; // firestore.rules의 body 크기와 같게 둔다
const 시각 = (iso) => { const d = new Date(iso), h = d.getHours(); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`; };
const 계산줄 = (r) => (p) => [...p.몫들.map((x) => {
  const c = r.차수.find((y) => y.번호 === x.번호), 비용 = c.금액.toLocaleString("ko-KR");
  return [`${x.번호}차 ${c.장소.trim()}`.trim(), x.금액, `${c.찬조합 ? `(${비용} - 찬조 ${c.찬조합.toLocaleString("ko-KR")})` : `${비용}원`} ÷ ${c.참석.length}명`];
}), ...r.걷음.map((c) => [c.이름, c.금액]), p.이전 > 0 ? ["미리 맡긴 돈", -p.이전] : ["넘어온 밀린 돈", -p.이전], ["대신 결제한 돈", -p.대신결제], ["대신 받은 찬조", p.받은찬조], ["낸 돈", -p.입금]].filter((x) => x[1]);

// 회원에게 보일 내용. 아직 올릴 수 없으면 { 탈: 까닭 }
function 보일내용(g = 지금모임()) {
  const d = 떼자료(g.id === 통장.지금 ? 자료 : g.자료), r = 계산(d), 앞 = d.지난모임[0];
  if (d.예시) return { 탈: "예시 모임은 회원에게 보일 수 없습니다. 내 모임을 먼저 만들어 주세요." };
  if (!d.회원.length) return { 탈: "회원부터 추가해 주세요." };
  if (r.오류.length) return { 탈: `모임 내역을 먼저 고쳐 주세요. ${r.오류[0]}` };
  let 제목 = "첫 모임 전", 줄 = (p) => 계산줄(r)(p);
  if (시작됨(d)) 제목 = d.모임일 ? `${달(d.모임일)}월 모임, ${날(d.모임일)}` : "이번 모임";
  else if (앞) {
    제목 = 앞.차수.length ? `${달(앞.날짜)}월 모임, ${날(앞.날짜)}` : `${달(앞.날짜)}월 모임 취소`;
    // 새 달에 넣은 것이 없으면 지난달 계산 내용을 보여 준다. 그 뒤에 잔액을 고친 회원은 넘어온 돈만 적는다
    const 원본 = 되살리기(앞, 회원찾기(d)), 앞r = 원본 && 계산(원본);
    줄 = (p) => { const q = 앞r?.사람.find((x) => x.id === p.id); return q && q.잔액 === p.이전 ? 계산줄(앞r)({ ...q, 입금: q.입금 + p.입금 }) : 계산줄(r)(p); };
  }
  const 모양 = (c) => ({ 장소: c.장소, 금액: c.금액, 인원: c.인원, 몫: c.몫, 찬조합: c.찬조합 });
  const 본 = { 판: 1, 이름: g.이름, 색: g.색, 아이콘: g.아이콘, 공지: g.공지,
    이번: { 제목, 사람: r.사람.map((p) => { const s = 줄(p); return { 이름: p.이름, 잔액: p.잔액, 냄: s.some(([t]) => t === "낸 돈"), 줄: s }; }) },
    지난: 날짜순(d.지난모임).map((p) => ({ 날짜: p.날짜, 차수: p.차수.map(모양), 사람: p.사람.map((x) => ({ 이름: x.이름, 잔액: x.잔액 })), 걷은돈: p.걷은돈 || {} })) };
  // 아주 오래된 기록부터 빼서 저장소의 크기 한도를 지킨다. 잠그면 4/3배가 된다
  while (본.지난.length && new TextEncoder().encode(JSON.stringify(본)).length * 4 / 3 > 본문한도 - 200) 본.지난.pop();
  return { 본 };
}
const 지문 = (x) => { let a = 7, b = 11; for (const c of JSON.stringify(x)) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677) + a | 0; } return `${a >>> 0}.${b >>> 0}`; };
const 보일지문 = (g, 본) => 지문([본, g.공유.계좌보임 ? g.계좌 : null]);
// 올린 뒤에 무엇이 바뀌었는지. 그대로면 ""
function 바뀐것(g = 지금모임()) {
  if (!g.공유 || g.넘김) return "";
  const { 본, 탈 } = 보일내용(g);
  if (탈 || 보일지문(g, 본) === g.공유.지문) return "";
  const 이름들 = 본.이번.사람.filter((p) => g.공유.잔액[p.이름] !== p.잔액).map((p) => p.이름);
  return 이름들.length ? `금액이 바뀐 회원: ${이름들.slice(0, 3).join(", ")}${이름들.length > 3 ? ` 외 ${이름들.length - 3}명` : ""}` : "공지나 모임 내용이 바뀌었습니다.";
}
function 올릴알림() {
  $("shareNudge").hidden = !보관함.켜짐() || !!자료.수정 || !["home", "pay", "text"].includes(화면) || !바뀐것();
}

const 탈말 = (e) => ({ 인터넷: "인터넷 연결을 확인하고 다시 눌러 주세요.", 초과: "오늘 쓸 수 있는 만큼을 다 썼습니다. 내일 다시 해 주세요.", 없음: "이 링크는 이미 끊겼습니다. 공유를 다시 시작해 주세요." }[e.꼴] || "저장소가 받아 주지 않았습니다. 잠시 뒤에 다시 해 주세요.");
async function 표얻기() {
  const t = await 보관함.이름표(통장.공유열쇠);
  if (통장.공유열쇠?.갱신 !== t.갱신) { 통장.공유열쇠 = { uid: t.uid, 갱신: t.갱신 }; 저장(); }
  return t;
}
async function 올리기(g, 공유, 새로) {
  const { 본, 탈 } = 보일내용(g);
  if (탈) throw Object.assign(new Error(탈), { 말: 탈 });
  const 표 = await 표얻기(), 때 = new Date().toISOString(), 계좌 = 공유.계좌보임 && g.계좌;
  const 새 = { ...공유, 올린때: 때, 잔액: Object.fromEntries(본.이번.사람.map((p) => [p.이름, p.잔액])) };
  새.지문 = 보일지문({ ...g, 공유: 새 }, 본);
  const body = await 보관함.잠그기(본, 공유, "body"), acc = 계좌 ? await 보관함.잠그기(계좌, 공유, "acc") : "";
  await 보관함.쓰기(표, 공유.문서, { owner: 표.uid, body, acc, at: 때, ...(새로 ? { next: "" } : {}) }, 새로);
  g.공유 = 새; 저장();
}
// 계좌만 따로 올리거나 뺀다. 아직 안 올린 금액은 건드리지 않는다
async function 계좌올리기(g, 보임) {
  const 앞 = 보일내용(g).본, 같았음 = 앞 && !바뀐것(g);
  const acc = 보임 && g.계좌 ? await 보관함.잠그기(g.계좌, g.공유, "acc") : "", 표 = await 표얻기();
  try { await 보관함.쓰기(표, g.공유.문서, { acc }, false); } catch (e) {
    // 답을 못 받았을 뿐 이미 보일 수도 있으므로, 켜다가 끊기면 켜진 것으로 적고 다시 올리게 한다
    if (e.꼴 !== "인터넷" || !acc) throw e;
    Object.assign(g.공유, { 계좌보임: true, 지문: "" }); 저장();
    throw Object.assign(new Error(), { 말: "인터넷이 끊겨 계좌를 올렸는지 알 수 없습니다. 연결한 뒤 새 내용 올리기를 눌러 주세요." });
  }
  g.공유.계좌보임 = 보임;
  if (같았음) g.공유.지문 = 보일지문(g, 앞);
  저장();
}
// 링크를 끊는다. 이미 없는 링크면 끊긴 것으로 본다
async function 링크끊기(g) {
  try { await 보관함.지우기(await 표얻기(), g.공유.문서); } catch (e) { if (e.꼴 !== "없음") throw e; }
  delete g.공유; 저장();
}
const 링크주소 = (공유) => `${new URL("view.html", location.href.split("#")[0]).href}#${공유.문서}.${공유.열쇠}`;
const 초대글 = (g) => `${g.이름} 회비 확인\n${g.공유.다시 ? "예전 링크는 이제 열리지 않습니다. 이 링크로 봐 주세요.\n" : "아래를 누르면 내가 낼 돈이 나옵니다.\n"}${링크주소(g.공유)}`;

// 새 총무가 받았는데 번호를 적지 않았으면 저장소의 주인이 이미 바뀌어 있다. 그때는 넘긴 것으로 적는다
async function 넘어갔나(g) {
  if (!g.공유 || g.넘김) return false;
  const 주인 = await 보관함.있나(g.공유.문서).catch(() => "");
  if (!주인 || 주인 === 통장.공유열쇠?.uid) return false;
  넘김적기(g, g.넘기는중?.누구);
  return true;
}
let 일하는중 = false, 켤계좌 = false;
// 저장소에 다녀오는 일은 한 번에 하나만 한다
async function 하기(일, 글) {
  if (일하는중) return false;
  const 곳 = $(`view-${화면}`);
  일하는중 = true; 곳.inert = true; 알림("잠시만 기다려 주세요.");
  const g = 지금모임();
  try { await 일(g); 알림(글); return true; }
  catch (e) {
    if (e.꼴 === "없음" && g.공유) { delete g.공유; 저장(); }
    if (e.꼴 === "막힘" && await 넘어갔나(g)) { 가기("home"); 알림("총무를 넘긴 모임입니다. 이 휴대폰에서는 보기만 됩니다."); return false; }
    알림(e.말 || 탈말(e)); return false;
  }
  finally { 일하는중 = false; 곳.inert = false; if (화면 === "share") 공유그리기(); if (화면 === "handover") 넘기기그리기(); }
}
const 계좌칸 = (g, 켬, 말) => `<div class="card">${g.계좌 ? `<label class="sw"><span>입금 계좌도 보이기<small>${말}</small></span><input type="checkbox" role="switch" id="shareAcc"${켬 ? " checked" : ""}></label>` : `<p>입금 계좌를 넣으면 회원에게도 보일 수 있습니다.</p><button type="button" class="line wide" data-sheet="계좌">입금 계좌 넣기</button>`}</div>`;
function 공유그리기() {
  const g = 지금모임(), 공 = g.공유, 줄 = (d, 글, 꼴 = "") => `<li${꼴}>${d}<span>${글}</span></li>`, { 탈 } = 보일내용(g), 바뀜 = 바뀐것(g);
  $("view-share").innerHTML = !공 ? `
    <div class="card"><h2>회원에게 이렇게 보입니다</h2><p>회원은 링크만 누르면 됩니다. 설치도 로그인도 없고, 보기만 할 수 있습니다.</p>
      <ul class="see intro">${줄(체크, "공지")}${줄(체크, "모든 회원의 낼 돈과 계산 내용")}${줄(체크, "지난 모임")}${줄(그림("M7 7l10 10M17 7L7 17"), "영수증 사진과 다른 모임은 안 보입니다", ' class="no"')}</ul></div>
    ${계좌칸(g, 켤계좌, "켜면 회원이 계좌번호를 복사할 수 있습니다.")}
    <div class="card"><h2>알아 두세요</h2><p>링크를 전달받은 사람도 모든 회원의 이름과 금액을 볼 수 있습니다. 회원만 있는 방에 보내 주세요.</p><p class="hint intro">공유를 켜면 보이는 내용이 암호로 잠겨 인터넷 저장소에 올라갑니다.</p></div>
    ${탈 ? `<p class="error intro">${esc(탈)}</p>` : ""}<button type="button" class="main wide" data-share-do="start"${탈 ? " disabled" : ""}>공유 시작하기</button>` : `
    ${바뀜 || 탈 ? `<div class="card warn"><h2>${탈 ? "지금은 올릴 수 없습니다" : "아직 안 올린 내용이 있습니다"}</h2><p>${esc(탈 || 바뀜)}</p><p>회원에게는 ${시각(공.올린때)} 내용이 보입니다.</p>${탈 ? "" : '<button type="button" class="main wide" data-share-do="up">새 내용 올리기</button>'}</div>`
      : `<div class="card ok">${그림("M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17M8.500 12.200l2.500 2.500 4.500-5")}<span><b>회원 화면이 최신입니다</b><small>${시각(공.올린때)}에 올림</small></span></div>`}
    <div class="card"><h2>회원에게 알리기</h2><p>${공.다시 ? "새 링크를 만들었습니다. 회원에게 다시 보내 주세요." : "한 번만 보내면 됩니다. 새 내용을 올려도 링크는 그대로입니다."}</p><button type="button" class="main wide icon2" data-share-do="send">${그림("M20 4L3.500 11l6.500 2.500L12.500 20zM20 4L10 13.500")}밴드·카톡으로 링크 보내기</button>
      <a class="line wide center" href="${esc(링크주소(공))}" target="_blank" rel="noopener">회원 화면 미리 보기</a></div>
    ${계좌칸(g, 공.계좌보임, "올리기를 누르지 않아도 바로 바뀝니다.")}
    <ul class="card go set"><li><button type="button" data-share-do="relink">${그림("M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1")}<b>링크 새로 만들기</b><span></span>${화살}</button></li>
      <li><button type="button" data-share-do="stop">${그림("M12 4v8M7 6.800a7.500 7.500 0 1 0 10 0")}<b>공유 끄기</b><span></span>${화살}</button></li></ul>`;
}
설정화면.share = () => {
  if (!보관함.켜짐()) return 가기("group");
  켤계좌 = false; 공유그리기();
  // 다른 기기에서 끊었거나 옛 백업을 되살렸으면 링크가 이미 없을 수 있다
  const g = 지금모임(), 문서 = g.공유?.문서;
  if (문서) 보관함.있나(문서).then(async () => { if (!일하는중 && g === 지금모임() && await 넘어갔나(g)) { 가기("home"); 알림("총무를 넘긴 모임입니다. 이 휴대폰에서는 보기만 됩니다."); } }).catch((e) => { if (e.꼴 === "없음" && g.공유?.문서 === 문서 && !일하는중) { delete g.공유; 저장(); if (화면 === "share" && g === 지금모임()) 공유그리기(); 알림("이 링크는 이미 끊겨 있습니다. 공유를 다시 시작해 주세요."); } });
};
$("view-share").onclick = (e) => {
  const 일 = e.target.closest("[data-share-do]")?.dataset.shareDo, g = 지금모임();
  if (일 === "start") 하기((g) => 올리기(g, { ...보관함.새링크(), 계좌보임: 켤계좌 && !!g.계좌 }, true), "공유를 시작했습니다. 이제 링크를 보내 주세요.");
  if (일 === "up") 하기((g) => 올리기(g, g.공유, false), "올렸습니다. 회원 화면이 바뀌었습니다.");
  if (일 === "send") 보내기(초대글(g), false);
  if (일 === "relink") $("relink").showModal();
  if (일 === "stop" && confirm("공유를 끌까요?\n회원이 가진 링크가 바로 안 열립니다. 이 기기의 자료는 그대로입니다.")) 하기(링크끊기, "공유를 껐습니다.");
};
$("view-share").onchange = (e) => {
  if (e.target.id !== "shareAcc") return;
  const 켬 = e.target.checked;
  if (!지금모임().공유) return (켤계좌 = 켬);
  하기((g) => 계좌올리기(g, 켬), 켬 ? "회원 화면에 계좌가 보입니다." : "회원 화면에서 계좌를 뺐습니다.");
};
$("relinkNo").onclick = () => $("relink").close();
$("relinkYes").onclick = () => {
  $("relink").close();
  // 예전 링크부터 끊는다. 새로 만들기가 실패해도 예전 링크가 열려 있지 않게 하려는 것이다
  하기(async (g) => {
    const 보임 = g.공유.계좌보임;
    if (보일내용(g).탈) throw Object.assign(new Error(), { 말: 보일내용(g).탈 });
    await 링크끊기(g);
    try { await 올리기(g, { ...보관함.새링크(), 계좌보임: 보임, 다시: true }, true); }
    catch (e) { throw Object.assign(new Error(), { 말: `예전 링크는 끊었지만 새 링크를 만들지 못했습니다. ${탈말(e)}` }); }
  }, "새 링크를 만들었습니다. 회원에게 다시 보내 주세요.");
};
// 입금 계좌를 고치거나 지우면 회원 화면의 계좌도 바로 맞춘다
function 계좌바뀜() {
  const g = 지금모임();
  if (보관함.켜짐() && g.공유?.계좌보임 && !g.넘김) 하기((g) => 계좌올리기(g, !!g.계좌), g.계좌 ? "회원 화면의 계좌도 바꿨습니다." : "회원 화면에서도 계좌를 뺐습니다.");
}
