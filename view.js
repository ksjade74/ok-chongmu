// 회원이 링크로 보는 화면. 읽기만 하고, 고른 이름만 이 휴대폰에 저장한다.
"use strict";
(() => {
  const { 색들, 그림, 모임그림 } = 모임함, $ = (s) => document.querySelector(s), 칸 = $("#view-home");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), 원 = (n) => `${Math.abs(n).toLocaleString("ko-KR")}원`;
  const 날 = (s) => { const [, m, d] = s.split("-").map(Number); return `${m}월 ${d}일`; };
  const 시각 = (iso) => { const d = new Date(iso), h = d.getHours(); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`; };
  const 화살 = 그림("M9 5l7 7-7 7");
  let 링크, 본, 계좌, 때, 나 = null, 읽은때 = 0, 모두보기 = false, 차례 = 0, 시계;
  const 자리 = () => `옥총무보기.${링크.문서}`;
  const 기억 = (값) => { 나 = 값; try { localStorage.setItem(자리(), 값); } catch { /* 저장을 막아 둔 휴대폰에서는 볼 때마다 고른다 */ } };
  const 알림 = (글) => { $("#toast").textContent = 글; clearTimeout(시계); 시계 = setTimeout(() => ($("#toast").textContent = ""), 3000); };

  function 안내(제목, 글, 다시) {
    document.body.classList.remove("home"); $(".top").hidden = true;
    칸.innerHTML = `<div class="cut"><span class="mark">${그림("M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1")}</span><h1>${제목}</h1><p>${글}</p>${다시 ? '<button type="button" class="main wide" data-do="again">다시 보기</button>' : ""}</div>`;
  }
  const 말들 = {
    없음: ["이 링크는<br>이제 열리지 않습니다", "총무가 공유를 끄거나 링크를 새로 만들었습니다. 총무에게 새 링크를 보내 달라고 말씀해 주세요."],
    못풂: ["링크가 온전하지 않습니다", "링크가 중간에 잘린 것 같습니다. 받은 글에서 링크 전체를 다시 눌러 주세요."],
    인터넷: ["인터넷 연결을 확인해 주세요", "연결된 뒤에 아래를 눌러 주세요.", true],
    초과: ["잠시 볼 수 없습니다", "오늘 본 사람이 많아 쉬고 있습니다. 내일 다시 열어 주세요.", true],
    막힘: ["잠시 볼 수 없습니다", "조금 뒤에 다시 눌러 주세요.", true],
  };
  async function 열기(조용히) {
    // 총무를 넘긴 휴대폰에서 넘긴 날까지의 내용을 본다. 그 휴대폰에 저장된 것만 읽는다
    const 넘긴 = location.hash.match(/^#passed\.([\w-]+)$/);
    if (넘긴) {
      let g;
      try { g = JSON.parse(localStorage.getItem("옥총무.v2")).모임.find((x) => x.id === 넘긴[1]); } catch { /* 아래에서 알린다 */ }
      if (!g?.넘김?.본) return 안내("볼 내용이 없습니다", "옥총무에서 모임을 지웠거나 넘긴 내용이 남아 있지 않습니다.");
      링크 = { 문서: 넘긴[1] }; 본 = g.넘김.본; 계좌 = g.계좌; 때 = ""; 읽은때 = Infinity; 나 ??= "";
      return 그리기();
    }
    링크 = 보관함.링크읽기(location.hash);
    if (!링크) return 안내(...말들.못풂);
    const 번 = ++차례;
    try {
      const r = await 보관함.읽기(링크);
      if (번 !== 차례) return;
      ({ 본, 계좌, 때 } = r);
      읽은때 = Date.now();
      if (나 === null) try { 나 = localStorage.getItem(자리()); } catch { /* 위와 같다 */ }
      if (나 && !본.이번.사람.some((p) => p.이름 === 나)) 나 = null; // 총무가 이름을 바꿨거나 명단에서 뺐다
      그리기();
    } catch (e) {
      if (번 !== 차례 || (조용히 && ["인터넷", "초과", "막힘"].includes(e.꼴))) return; // 보던 내용은 그대로 둔다
      본 = null; 안내(...(말들[e.꼴] || 말들.막힘));
    }
  }

  function 그리기() {
    const 색 = 색들[본.색] || 색들[0];
    document.documentElement.style.setProperty("--key", 색[1]); document.documentElement.style.setProperty("--tint", 색[2]);
    document.title = `${본.이름} 회비 확인`;
    document.body.classList.toggle("home", 나 !== null);
    $(".top").hidden = 나 === null;
    $("meta[name=theme-color]").content = 나 === null ? "#ffffff" : 색[1];
    나 === null ? 이름그리기() : 홈그리기();
  }
  function 이름그리기() {
    칸.innerHTML = `<div class="hello"><span class="mark">${모임그림(본)}</span><h1>${esc(본.이름)}</h1><p>내 이름을 눌러 주세요.</p></div>
      <ul class="names">${본.이번.사람.map((p) => `<li><button type="button" data-name="${esc(p.이름)}">${esc(p.이름)}${화살}</button></li>`).join("")}</ul>
      <p class="hint center intro">고른 이름은 이 휴대폰에만 저장됩니다.</p><button type="button" class="text wide" data-name="">이름 안 고르고 모두의 금액 보기</button>`;
  }
  const 줄 = ([t, v, 설명]) => `<dt>${esc(t)}${설명 ? `<small>${esc(설명)}</small>` : ""}</dt><dd>${v < 0 ? "- " : ""}${원(v)}</dd>`;
  const 내칸 = (p) => !p ? `<h2>내 이름을 고르면 낼 돈이 바로 보입니다</h2><button type="button" class="main wide" data-do="change">내 이름 고르기</button>`
    : `<div class="heroname"><h2>${esc(p.이름)} 님이 ${p.잔액 > 0 ? "맡겨 둔 돈" : "낼 돈"}</h2><button type="button" class="text" data-do="change">이름 바꾸기</button></div>
      <strong class="sum ${p.잔액 < 0 ? "owe" : "hold"}">${p.잔액 ? 원(p.잔액) : p.냄 ? "다 냈습니다" : "없습니다"}</strong>${p.잔액 > 0 ? "<p>안 내셔도 됩니다. 다음에 낼 돈에서 뺍니다.</p>" : ""}
      ${p.줄.length ? `<dl class="calc">${p.줄.map(줄).join("")}</dl>` : ""}
      ${계좌 && p.잔액 < 0 ? `<div class="acc"><div><small>입금 계좌${계좌.예금주 ? ` (예금주 ${esc(계좌.예금주)})` : ""}</small><strong>${esc(계좌.은행)} ${esc(계좌.번호)}</strong></div><button type="button" class="line" data-do="copy" aria-label="계좌번호 복사">복사</button></div>` : ""}`;
  const 잔액말 = (v, 냄) => v < 0 ? `<strong class="owe">${원(v)}</strong>` : v > 0 ? `<strong class="hold">맡긴 돈 ${원(v)}</strong>` : `<strong class="done">${냄 ? "다 냄" : "낼 돈 없음"}</strong>`;
  function 지난줄(p) {
    const 걷음 = Object.entries(p.걷은돈);
    return `<li><details><summary><b>${p.차수.length ? 날(p.날짜) : `${Number(p.날짜.slice(5, 7))}월 모임 취소`}</b><strong>${p.차수.length ? `총 ${원(p.차수.reduce((s, c) => s + c.금액, 0))}` : ""}</strong></summary>
      <dl class="calc">${p.차수.map((c, k) => 줄([`${k + 1}차 ${c.장소}`, c.금액, `${c.찬조합 ? `찬조 ${원(c.찬조합)}을 빼고 ` : ""}${c.인원}명이 나눔, 1인 ${원(c.몫)}`])).join("")}${걷음.map(([t, v]) => 줄([`${t} (1인)`, v])).join("")}</dl>
      ${p.사람.length ? `<h3>그때 정산 결과</h3><ul class="all">${p.사람.map((x) => `<li><b>${esc(x.이름)}</b>${잔액말(x.잔액, true)}</li>`).join("")}</ul>` : ""}</details></li>`;
  }
  function 홈그리기() {
    const { 제목, 사람 } = 본.이번, 안낸 = 사람.filter((p) => p.잔액 < 0).length, 지난 = 모두보기 ? 본.지난 : 본.지난.slice(0, 3);
    $(".top h1").innerHTML = `${모임그림(본)}<span>${esc(본.이름)}</span><em class="maintag">보기 전용</em>`;
    칸.innerHTML = `<div class="mainzone">${본.공지 ? `<div class="notice"><p>${그림("M4 10v4h3l8 4V6l-8 4zM18 9.500c1 1.400 1 3.600 0 5")}<span>${esc(본.공지)}</span></p></div>` : ""}
      <p class="when">${esc(제목)}</p><section class="mybox">${내칸(사람.find((p) => p.이름 === 나))}</section></div>
      <section class="others"><div class="rhead"><h2>모두의 낼 돈</h2><span class="hint">${안낸 ? `아직 안 낸 사람 ${안낸}명` : "모두 냈습니다"}</span></div>
      <ul class="all">${사람.map((p) => `<li${p.이름 === 나 ? ' class="me"' : ""}><b>${esc(p.이름)}${p.이름 === 나 ? " (나)" : ""}</b>${잔액말(p.잔액, p.냄)}</li>`).join("")}</ul>
      ${지난.length ? `<h2>지난 모임</h2><ul class="old">${지난.map(지난줄).join("")}</ul>${지난.length < 본.지난.length ? '<button type="button" class="text wide" data-do="all">지난 모임 모두 보기</button>' : ""}` : ""}
      <p class="foot">${때 ? `${시각(때)}에 총무가 올린 내용입니다.` : "총무를 넘긴 날까지의 내용입니다."}</p>
      <p class="brand small"><img src="logo.svg" alt="" width="28" height="28">옥총무</p></section>`;
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("button"), 일 = b?.dataset.do;
    if (b && "name" in b.dataset) { 기억(b.dataset.name); 그리기(); scrollTo(0, 0); }
    if (일 === "change") { 나 = null; 그리기(); scrollTo(0, 0); }
    if (일 === "all") { 모두보기 = true; 홈그리기(); }
    if (일 === "again") { b.disabled = true; 열기(); }
    if (일 === "copy") try { await navigator.clipboard.writeText(계좌.번호); 알림("계좌번호를 복사했습니다."); } catch { 알림("복사하지 못했습니다. 번호를 길게 눌러 복사해 주세요."); }
  });
  // 열어 둔 화면으로 돌아오면 새 내용을 읽는다. 이름을 고르는 중이면 그대로 둔다
  document.addEventListener("visibilitychange", () => { if (!document.hidden && 본 && 나 !== null && Date.now() - 읽은때 > 60000) 열기(true); });
  addEventListener("hashchange", () => { 본 = null; 나 = null; 열기(); });
  열기();
})();
