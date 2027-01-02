// 정모 회비 계산과 안내 글. 같은 계산이 PC 장부의 정모.py 와 대시보드.html 에도 있다. 고치면 세 곳을 함께 고친다.
// 잔액: +는 보유금, -는 낼 돈.
// 새 잔액 = 이전 + 대신 결제한 돈 - 대신 받은 찬조 + 입금 - 걷는 조건(상조, 예비 등) - 참석한 차수의 몫
(function (root) {
  "use strict";
  const 합 = (목록, f) => 목록.reduce((s, x) => s + f(x), 0);
  const 원 = (n) => `${Math.abs(n).toLocaleString("ko-KR")}원`;

  const 시작됨 = (자료) => 자료.차수.some((c) => c.금액 > 0 || c.참석.length || c.찬조.length || c.영수증.length);
  const 걷는달 = (조건, m) => ((m - 조건.첫달) % 조건.주기 + 조건.주기) % 조건.주기 === 0;

  // 이 모임에서 전원에게 걷을 조건. 걷는 달이고 그 달에 아직 안 걷었으면 켜지고, 손으로 켜고 끈 것(걷기)이 먼저다.
  function 조건표(자료) {
    const 달 = (자료.모임일 || "").slice(0, 7), m = Number(달.slice(5));
    const 걷음 = (자료.지난모임 || []).filter((p) => 달 && p.날짜.slice(0, 7) === 달);
    return 자료.조건.map((c) => {
      const 이미 = 걷음.some((p) => !p.걷은돈 || Object.hasOwn(p.걷은돈, c.이름.trim()));
      return { ...c, 이미, 켬: 자료.걷기?.[c.id] ?? (!!m && 걷는달(c, m) && !이미) };
    });
  }
  // 아직 아무것도 안 넣은 새 모임에는 매기지 않는다. 모임 없이 걷기만 하는 달은 모임없음을 켜서 계산한다.
  function 걷을돈(자료) {
    if (!자료.조건) return [{ 이름: "상조·예비", 금액: 자료.월회비 }];
    if (!자료.모임없음 && !시작됨(자료)) return [];
    return 조건표(자료).filter((c) => c.켬 && c.금액 > 0).map((c) => ({ 이름: c.이름.trim() || "이름 없는 조건", 금액: c.금액 }));
  }
  const 걷은표 = (걷음) => 걷음.reduce((o, c) => ({ ...o, [c.이름]: (Object.hasOwn(o, c.이름) ? o[c.이름] : 0) + c.금액 }), {});

  function 계산(자료) {
    const 오류 = [], 주의 = [];
    const 회원 = 자료.회원;
    if (!회원.length) 오류.push("회원이 없습니다. 회원 명단부터 넣어 주세요.");
    if (회원.some((m) => !m.이름.trim())) 오류.push("이름이 빈 회원이 있습니다.");
    const 이름들 = 회원.map((m) => m.이름.trim()).filter(Boolean);
    const 겹침 = [...new Set(이름들.filter((n, i) => 이름들.indexOf(n) !== i))];
    if (겹침.length) 오류.push(`이름이 겹칩니다: ${겹침.join(", ")}`);

    const 차수 = 자료.차수.map((c, i) => {
      const 번호 = i + 1;
      const 참석 = 회원.filter((m) => c.참석.includes(m.id)).map((m) => m.id);
      const 찬조 = c.찬조.filter((s) => s.금액 > 0);
      const 찬조합 = 합(찬조, (s) => s.금액);
      const 나눌돈 = Math.max(0, c.금액 - 찬조합);
      const 몫 = 참석.length ? Math.floor(나눌돈 / 참석.length) : 0;
      if (c.금액 > 0 && !참석.length) 오류.push(`${번호}차에 참석한 회원을 체크해 주세요.`);
      if (!c.금액 && (참석.length || 찬조.length)) 오류.push(`${번호}차 비용을 넣어 주세요.`);
      if (c.금액 > 0 && 찬조합 > c.금액) 주의.push(`${번호}차 찬조가 비용보다 ${원(찬조합 - c.금액)} 많습니다. 남은 돈은 나누지 않습니다.`);
      if (c.찬조.some((s) => s.금액 > 0 && !s.이름.trim())) 오류.push(`${번호}차 찬조하신 분의 이름을 넣어 주세요.`);
      return { ...c, 번호, 참석, 찬조, 찬조합, 나눌돈, 몫, 우수리: 참석.length ? 나눌돈 - 몫 * 참석.length : 0 };
    });

    const 걷음 = 걷을돈(자료), 월회비 = 합(걷음, (c) => c.금액);
    const 사람 = 회원.map((m) => {
      const 몫들 = 차수.filter((c) => c.참석.includes(m.id)).map((c) => ({ 번호: c.번호, 금액: c.몫 }));
      const 대신결제 = 합(차수.filter((c) => c.결제 === m.id), (c) => c.금액);
      const 받은찬조 = 합(차수.flatMap((c) => c.찬조).filter((s) => s.받은곳 === m.id), (s) => s.금액);
      const 입금 = 자료.입금[m.id] || 0;
      const 이번 = 월회비 + 합(몫들, (x) => x.금액);
      return { id: m.id, 이름: m.이름.trim(), 이전: m.이전, 몫들, 대신결제, 받은찬조, 입금, 이번,
        잔액: m.이전 + 대신결제 - 받은찬조 + 입금 - 이번 };
    });
    return { 오류, 주의, 차수, 사람, 걷음, 월회비 };
  }

  // 잔액이 나온 과정을 "이전 20,000 + 이번 60,000" 꼴로 적는다. 부호 -1은 낼 돈 쪽에서 본 식.
  function 풀이(p, 부호, 입금포함) {
    let 항 = [[p.이전 > 0 ? "보유" : "이전", p.이전 * 부호], ["계산", p.대신결제 * 부호],
      ["받은 찬조", -p.받은찬조 * 부호], ["이번", -p.이번 * 부호]];
    if (입금포함) 항.push(["입금", p.입금 * 부호]);
    항 = 항.filter((t) => t[1]).sort((a, b) => (a[1] < 0) - (b[1] < 0));
    return 항.map(([이름, v], i) => `${v > 0 ? (i ? "+ " : "") : "- "}${이름} ${Math.abs(v).toLocaleString("ko-KR")}`);
  }

  // 휴대폰 한 줄에 들어가게 조각 사이에서만 줄을 바꾼다. 한글은 2, 나머지는 1로 세어 34를 넘기지 않는다.
  const 폭 = (s) => [...s].reduce((n, c) => n + (c > "\u00ff" ? 2 : 1), 0);
  function 접기(조각, 사이) {
    const 줄 = [];
    for (const s of 조각) {
      const 끝 = 줄.length - 1;
      if (끝 >= 0 && 폭(줄[끝] + 사이 + s) <= 34) 줄[끝] += 사이 + s;
      else { if (끝 >= 0) 줄[끝] += 사이.trimEnd(); 줄.push(s); }
    }
    return 줄;
  }

  // 한 사람이 한 줄이다. 금액과 식이 같은 사람은 이어 적고 식은 그 아래에 한 번만 적는다.
  function 줄들(목록, 금액, 부호, 입금포함) {
    const 묶음 = new Map();
    for (const p of 목록) {
      const 이번만 = 부호 < 0 && !p.이전 && !p.대신결제 && !p.받은찬조 && !(입금포함 && p.입금);
      const 식 = 이번만 ? [] : 풀이(p, 부호, 입금포함);
      const 열쇠 = `${금액(p)}|${식.join(" ")}`;
      if (!묶음.has(열쇠)) 묶음.set(열쇠, { v: 금액(p), 식, 이름들: [] });
      묶음.get(열쇠).이름들.push(p.이름);
    }
    return [...묶음.values()].sort((a, b) => b.v - a.v).flatMap((g, k) => [...(k ? [""] : []),
      ...g.이름들.map((n) => `${n}  ${원(g.v)}`), ...접기(g.식, " ").map((s, i) => (i ? `   ${s}` : `└ ${g.이름들.length > 1 ? "각 " : ""}${s}`))]);
  }

  // 밴드와 단톡방에 올리는 글. 휴대폰에서 읽기 좋게 짧은 줄로 적고 구역마다 선을 긋는다.
  function 안내글(자료, r) {
    const 이름 = (id) => (id === "통장" ? "회비 통장" : r.사람.find((p) => p.id === id)?.이름 || "회비 통장");
    const [y, m, d] = (자료.모임일 || "").split("-").map(Number);
    const 쓴차수 = r.차수.filter((c) => c.금액 > 0), 정모 = 쓴차수.length ? "정모 " : "", 걷은이름 = Object.keys(걷은표(r.걷음)).join("·");
    const 글 = [`📢 ${m ? `${y}년 ${m}월 ` : ""}${정모}회비 안내`], 구역 = (제목, ...줄) => 글.push("", "────────────", 제목, ...줄);
    if (m && 정모) 글.push(`📅 모임 날짜: ${m}월 ${d}일`);
    if (자료.안내) 글.push("", 자료.안내);
    for (const c of 쓴차수) {
      const 나눔 = c.찬조합 >= c.금액 ? ["찬조로 모두 내서 나눌 돈 없음"] : [...(c.찬조합 ? [`찬조 빼고 ${원(c.금액 - c.찬조합)}`] : []), `÷ ${c.참석.length}명 = 1인 ${원(c.몫)}`];
      구역(`🍴 ${c.번호}차${c.장소.trim() ? ` ${c.장소.trim()}` : ""}`, `비용 ${원(c.금액)}`, `계산 ${이름(c.결제)}`,
        ...c.찬조.map((s) => `찬조 ${s.이름.trim()} ${원(s.금액)}`), ...나눔, "", `참석 ${c.참석.length}명`, ...접기(c.참석.map(이름), ", "));
    }
    if (r.월회비) 구역(정모 ? "💵 전원에게 걷는 돈" : "💵 이번 달 회비", ...접기(걷은이름.split("·"), "·"), `전원 ${원(r.월회비)}${정모 ? " (안 온 회원 포함)" : ""}`);
    for (const [제목, 목록, 금액, 부호, 포함] of [
      ["💰 입금 부탁드립니다", r.사람.filter((p) => p.잔액 < 0), (p) => -p.잔액, -1, true],
      ["✅ 입금 완료 (감사합니다)", r.사람.filter((p) => p.잔액 === 0 && p.입금), (p) => p.입금, -1, false],
      ["🏦 보유 잔액 (다음에 차감)", r.사람.filter((p) => p.잔액 > 0), (p) => p.잔액, 1, true],
    ]) if (목록.length) 구역(제목, ...(부호 < 0 && 포함 && 정모 && r.월회비 ? ["이번 금액 = 모임 몫 + 걷는 돈", ""] : []), ...줄들(목록, 금액, 부호, 포함));
    const 영 = r.사람.filter((p) => p.잔액 === 0 && !p.입금);
    if (영.length) 구역("📌 이번 달 낼 금액 없음", ...접기(영.map((p) => p.이름), ", "));
    const 찬조자 = [...new Set(쓴차수.flatMap((c) => c.찬조.map((s) => s.이름.trim())))];
    if (찬조자.length) 구역("🙏 찬조 감사합니다", ...접기(찬조자.map((n) => `${n}님`), ", "));
    return 글.join("\n") + "\n";
  }

  // 장부.json 의 달 하나와 같은 꼴. 앱잔액은 옮긴 뒤 맞춰 보는 데만 쓰고 장부에는 넣지 않는다.
  function 장부용(자료, r) {
    const 이름 = (id) => (id === "통장" ? "통장" : r.사람.find((p) => p.id === id)?.이름 || "통장");
    const [y, m, d] = (자료.모임일 || "").split("-");
    return JSON.stringify({
      월: m ? `${y}-${m}` : "", ...(m && r.차수.some((c) => c.금액 > 0) ? { 모임일: `${Number(m)}월 ${Number(d)}일` } : {}), ...(자료.안내 ? { 안내: 자료.안내 } : {}),
      차수: r.차수.filter((c) => c.금액 > 0).map((c) => ({ 장소: c.장소.trim(), 금액: c.금액, 계산: 이름(c.결제), 참석: c.참석.map(이름),
        찬조: c.찬조.map((s) => ({ 이름: s.이름.trim(), 금액: s.금액, 받은곳: 이름(s.받은곳) })) })),
      입금: Object.fromEntries(r.사람.filter((p) => p.입금).map((p) => [p.이름, p.입금])),
      걷은돈: 걷은표(r.걷음),
      앱잔액: Object.fromEntries(r.사람.map((p) => [p.이름, p.잔액])),
    }, null, 1);
  }

  // 마감한 모임을 지난 모임으로 보관할 모양. 정모.py --앱자료 도 같은 모양으로 낸다.
  function 기록(자료, r) {
    return {
      날짜: 자료.모임일,
      차수: r.차수.filter((c) => c.금액 > 0).map((c) => ({ 장소: c.장소.trim(), 금액: c.금액, 인원: c.참석.length, 몫: c.몫, 찬조합: c.찬조합, 영수증: [...c.영수증] })),
      사람: r.사람.map((p) => ({ 이름: p.이름, 잔액: p.잔액 })),
      걷은돈: 걷은표(r.걷음),
      글: 안내글(자료, r),
      장부: 장부용(자료, r),
    };
  }

  // 지난 모임 기록을 고칠 수 있는 자료로 되살린다. 그럴 내용이 모자라면 null.
  // 앱에서 마감한 기록은 원본을, 가져온 기록은 장부 글을, 장부 글이 없던 때의 기록은 안내 글을 읽는다. 찾기(이름)는 회원 id를 준다.
  function 되살리기(p, 찾기) {
    const 걷은돈 = p.걷은돈 || {}, 모임없음 = !p.차수.length;
    if (p.원본) {
      const 조건 = p.원본.조건 || Object.entries(p.걷은돈 || (p.원본.월회비 ? { "상조·예비": p.원본.월회비 } : {})).map(([이름, 금액], k) => ({ id: `걷${k}`, 이름, 금액, 주기: 1, 첫달: 1 }));
      const 걷기 = Object.fromEntries(조건.map((c) => [c.id, c.금액 > 0 && (!p.걷은돈 || Object.hasOwn(걷은돈, c.이름.trim() || "이름 없는 조건"))]));
      return { ...structuredClone(p.원본), 조건: structuredClone(조건), 걷기, 모임없음 };
    }
    try {
      const 있음 = new Set(p.사람.map((x) => x.이름)), d = p.장부 ? JSON.parse(p.장부) : 글읽기(p);
      const id = (n) => { if (!있음.has(n)) throw 0; return 찾기(n); }, 곳 = (n) => (n === "통장" ? n : id(n));
      if (!p.사람.length || !p.걷은돈 || d.차수.length !== p.차수.length) return null;
      const 조건 = Object.entries(걷은돈).map(([이름, 금액], k) => ({ id: `걷${k}`, 이름, 금액, 주기: 1, 첫달: 1 }));
      const 새 = { 모임일: p.날짜, ...(d.안내 ? { 안내: d.안내 } : {}), 조건, 걷기: Object.fromEntries(조건.map((c) => [c.id, true])), 모임없음,
        회원: p.사람.map((x) => ({ id: id(x.이름), 이름: x.이름, 이전: 0 })),
        차수: d.차수.map((c, k) => ({ 장소: c.장소 || "", 금액: c.금액, 결제: 곳(c.계산), 참석: c.참석.map(id),
          찬조: (c.찬조 || []).map((s) => ({ 이름: s.이름, 금액: s.금액, 받은곳: 곳(s.받은곳) })), 영수증: [...p.차수[k].영수증] })),
        입금: Object.fromEntries(Object.entries(d.입금).map(([n, v]) => [id(n), v])) };
      if (모임없음) 새.차수 = [{ 장소: "", 금액: 0, 결제: "통장", 참석: [], 찬조: [], 영수증: [] }];
      const r = 계산(새);
      새.회원.forEach((m, k) => (m.이전 = p.사람[k].잔액 - r.사람[k].잔액)); // 그때 잔액이 나오려면 얼마가 넘어왔어야 하는지
      const 같음 = p.차수.every((c, k) => c.금액 === r.차수[k].금액 && c.인원 === r.차수[k].참석.length && c.몫 === r.차수[k].몫);
      return 같음 && !r.오류.length && 새.회원.every((m) => Number.isSafeInteger(m.이전)) ? 새 : null;
    } catch { return null; }
  }
  // 정모.py 의 밴드글에서 한 곳이 계산한 모임이나 모임 없는 달을 읽는다
  function 글읽기(p) {
    const 줄 = p.글.split("\n"), 입금 = {}, 수 = (s) => Number(s.replace(/,/g, ""));
    if (!줄.some((s) => s.startsWith("■ "))) return null; // 지금 앱의 글은 장부 글이 따로 있어 여기서 읽지 않는다
    const 안내 = 줄[2] && !/^(■|모임 날짜)/.test(줄[2]) ? 줄[2] : "";
    let 제목 = "";
    for (const s of 줄) {
      if (s.startsWith("■ ")) { 제목 = s; continue; }
      const m = /^■ (입금|보유)/.test(제목) && s.match(/^(.+?) (?:각 )?([\d,]+)원(?: \((.*)\))?$/);
      if (!m) continue;
      const 낸 = 제목.startsWith("■ 입금 완료") ? m[2] : m[3]?.match(/입금 ([\d,]+)/)?.[1];
      if (낸) m[1].split(", ").forEach((n) => (입금[n] = 수(낸)));
    }
    if (!p.차수.length) return { 안내, 차수: [], 입금 };
    const 계산줄 = 줄.map((s) => s.match(/ ([\d,]+)원 \((.+) 계산\)$/)).filter(Boolean), 참석 = 줄.find((s) => s.startsWith("참석: "));
    if (!줄.some((s) => s.startsWith("■ 모임 ")) || 계산줄.length !== 1 || !참석) return null;
    return { 안내, 입금, 차수: [{ 장소: p.차수[0].장소, 금액: 수(계산줄[0][1]), 계산: 계산줄[0][2], 참석: 참석.slice(4).split(", ") }] };
  }

  /* 지난 모임 하나를 고친 뒤의 모든 기록과 지금 회원. 목록은 최근 것이 앞이고, 자리는 고친 모임의 차례다.
     고친 모임의 잔액 차이를 그 뒤의 모임과 지금 회원의 넘어온 돈에 똑같이 더한다 */
  function 고쳐잇기(목록, 자리, 옛원본, 새원본, 회원, 찾기) {
    const 옛 = 계산(옛원본).사람, 차이 = {};
    for (const p of 계산(새원본).사람) { const v = p.잔액 - 옛.find((x) => x.id === p.id).잔액; if (v) 차이[p.id] = v; }
    const 더하기 = (m) => ({ ...m, 이전: m.이전 + (차이[m.id] || 0) });
    const 적기 = (p, 원본) => ({ id: p.id, ...기록(원본, 계산(원본)), 원본 });
    const 지난모임 = 목록.map((p, k) => {
      if (k === 자리) return 적기(p, 새원본);
      if (k > 자리 || !p.사람.some((x) => 차이[찾기(x.이름)]) && !p.원본?.회원.some((m) => 차이[m.id])) return p;
      const 원본 = 되살리기(p, 찾기);
      if (원본) return 적기(p, { ...원본, 회원: 원본.회원.map(더하기) });
      const 앞글 = "(앞 모임을 고치기 전에 만든 글이라 금액이 다를 수 있습니다)\n";
      return { ...p, 사람: p.사람.map((x) => ({ ...x, 잔액: x.잔액 + (차이[찾기(x.이름)] || 0) })), 글: p.글 && !p.글.startsWith(앞글) ? 앞글 + p.글 : p.글, 장부: undefined };
    });
    return { 차이, 지난모임, 회원: 회원.map(더하기) };
  }

  // 정모.py --앱자료 가 만든 글이나 "이름 금액" 줄 목록을 읽는다. 틀리면 이유를 알린다.
  function 가져오기(글) {
    글 = 글.replace(/^\uFEFF/, "").trim();
    if (!글) throw new Error("가져올 명단이 비어 있습니다.");
    let 회원, 지난모임 = [];
    if (/^[{[]/.test(글)) {
      let d;
      try { d = JSON.parse(글); } catch { throw new Error("글이 중간에 잘렸거나 앱자료 파일이 아닙니다."); }
      const 수 = Number.isSafeInteger, 글자 = (x) => typeof x === "string";
      if (!Array.isArray(d.회원) || !d.회원.every((m) => m && 글자(m.이름) && 수(m.이전))) throw new Error("앱자료 파일이 아닙니다. 장부.json이 아니라 앱자료.json을 골라 주세요.");
      회원 = d.회원.map((m) => ({ 이름: m.이름.trim(), 이전: m.이전 }));
      const 맞음 = (p) => p && 글자(p.글) && (p.장부 === undefined || 글자(p.장부)) && /^\d{4}-\d\d-\d\d$/.test(p.날짜) && Array.isArray(p.차수) && Array.isArray(p.사람) &&
        p.차수.every((c) => c && 글자(c.장소) && [c.금액, c.인원, c.몫, c.찬조합].every(수)) && p.사람.every((x) => x && 글자(x.이름) && 수(x.잔액)) && (p.걷은돈 === undefined || (p.걷은돈 && Object.values(p.걷은돈).every(수)));
      if (d.지난모임 !== undefined) {
        if (!Array.isArray(d.지난모임) || !d.지난모임.every(맞음)) throw new Error("지난 모임 기록을 읽을 수 없습니다.");
        지난모임 = d.지난모임.map((p) => ({ 날짜: p.날짜, 글: p.글, 사람: p.사람, 걷은돈: p.걷은돈, 장부: p.장부, 차수: p.차수.map((c) => ({ ...c, 영수증: [] })) }));
      }
    } else {
      회원 = 글.split("\n").map((s) => s.trim()).filter(Boolean).map((s) => {
        const m = s.match(/^(.*?)(?:[\s:]+([+-]?)\s*([\d,]+)\s*원?)?$/);
        return { 이름: m[1].trim(), 이전: (Number((m[3] || "").replace(/,/g, "")) || 0) * (m[2] === "-" ? -1 : 1) || 0 };
      });
    }
    const 이름들 = 회원.map((m) => m.이름);
    if (!회원.length || 이름들.includes("")) throw new Error("이름이 빈 줄이 있습니다.");
    if (new Set(이름들).size !== 이름들.length) throw new Error("같은 이름이 두 번 있습니다.");
    return { 회원, 지난모임 };
  }

  // 영수증에서 읽은 글에서 낼 금액으로 보이는 숫자를 그럴듯한 순서로 셋까지 고른다.
  function 금액찾기(글) {
    const 점수 = new Map(), 줄 = 글.split("\n").map((s) => s.trim()).filter(Boolean);
    const 수들 = (s) => [...s.matchAll(/(?<![\d-])(\d{1,5}(?:\s?[.,]\s?\d{3})+|\d{4,8})(?![\d-])/g)].map((m) => [Number(m[1].replace(/\D/g, "")), /[.,]/.test(m[1])]).filter(([v]) => v >= 100 && v < 1e8);
    const 셈 = (s) => {
      const t = s.replace(/[\s:·.]/g, "");
      if (/전화|TEL|사업자|승인번호|카드번호|가맹|주소|일시|날짜|번호|포인트|20\d\d[-\/년]/i.test(t)) return -1;
      if (/부가|공급|과세|면세|세액|VAT|할인|거스름|잔돈|봉사료/i.test(t)) return 0;
      if (/(결제|받을|청구|승인|합계|총|판매|매출|낼)[^\d]{0,2}금액|총합계|총액|총계|TOTAL/i.test(t)) return 30;
      if (/합계|결제|받을|카드|소계|계\d/.test(t)) return 20;
      return /금액|현금|받은/.test(t) ? 8 : 1;
    };
    줄.forEach((s, i) => {
      let 값 = 셈(s), 숫자 = 수들(s);
      if (값 < 0) return;
      if (값 >= 20 && !숫자.length && 줄[i + 1] && 셈(줄[i + 1]) === 1) 숫자 = 수들(줄[i + 1]); // 이름과 금액이 두 줄로 나뉜 영수증
      for (const [v, 쉼표] of 숫자) {
        if (!쉼표 && 값 < 20) continue;
        점수.set(v, (점수.get(v) || 0) + 값 + (v % 10 ? -5 : 0));
      }
    });
    const 큰 = Math.max(0, ...점수.keys());
    return [...점수].map(([v, s]) => [v, s + (v === 큰 ? 6 : 0)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1] || b[0] - a[0]).slice(0, 3).map(([v]) => v);
  }

  const api = { 계산, 안내글, 장부용, 기록, 되살리기, 고쳐잇기, 가져오기, 조건표, 걷는달, 시작됨, 금액찾기, 원 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.총무 = api;
})(globalThis);
