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
    return 항.map(([이름, v], i) => `${v > 0 ? (i ? "+ " : "") : "- "}${이름} ${Math.abs(v).toLocaleString("ko-KR")}`).join(" ");
  }

  // 금액과 식이 같은 사람은 한 줄에 모은다.
  function 줄들(목록, 금액, 부호, 입금포함) {
    const 묶음 = new Map();
    for (const p of 목록) {
      const 이번만 = 부호 < 0 && !p.이전 && !p.대신결제 && !p.받은찬조 && !(입금포함 && p.입금);
      const 식 = 이번만 ? "" : ` (${풀이(p, 부호, 입금포함)})`;
      const 열쇠 = `${금액(p)}|${식}`;
      if (!묶음.has(열쇠)) 묶음.set(열쇠, { v: 금액(p), 식, 이름들: [] });
      묶음.get(열쇠).이름들.push(p.이름);
    }
    return [...묶음.values()].sort((a, b) => b.v - a.v)
      .map((g) => `${g.이름들.join(", ")} ${g.이름들.length > 1 ? "각 " : ""}${원(g.v)}${g.식}`);
  }

  function 안내글(자료, r) {
    const 이름 = (id) => (id === "통장" ? "회비 통장" : r.사람.find((p) => p.id === id)?.이름 || "회비 통장");
    const [y, m, d] = (자료.모임일 || "").split("-").map(Number);
    const 쓴차수 = r.차수.filter((c) => c.금액 > 0), 정모 = 쓴차수.length ? "정모 " : "", 걷은이름 = Object.keys(걷은표(r.걷음)).join("·");
    const 글 = [m ? `[${y}년 ${m}월 ${정모}회비 안내]` : `[${정모}회비 안내]`];
    if (m && 정모) 글.push("", `모임 날짜: ${m}월 ${d}일`);
    for (const c of 쓴차수) {
      글.push("", `■ ${c.번호}차${c.장소.trim() ? ` ${c.장소.trim()}` : ""}`, `${원(c.금액)} (${이름(c.결제)} 계산)`);
      for (const s of c.찬조) 글.push(`찬조 ${s.이름.trim()} ${원(s.금액)}`);
      const 앞 = c.찬조합 ? `(${원(c.금액)} - 찬조 ${원(c.찬조합)})` : 원(c.금액);
      글.push(c.찬조합 >= c.금액 ? "찬조로 모두 내서 나눌 돈 없음" : `${앞} ÷ ${c.참석.length}명 = ${원(c.몫)}`);
      글.push(`참석: ${c.참석.map(이름).join(", ")}`);
    }
    if (r.월회비) 글.push("", ...(정모 ? [`■ ${걷은이름}`, `전원 ${원(r.월회비)}`] : ["■ 이번 달 회비", `전원 ${원(r.월회비)} (${걷은이름})`]));
    const 찬조자 = [...new Set(쓴차수.flatMap((c) => c.찬조.map((s) => s.이름.trim())))];
    if (찬조자.length) 글.push("", `찬조해 주신 ${찬조자.map((n) => `${n}님`).join(", ")} 감사합니다.`);
    for (const [제목, 목록, 금액, 부호, 포함] of [
      ["입금 부탁드립니다", r.사람.filter((p) => p.잔액 < 0), (p) => -p.잔액, -1, true],
      ["입금 완료 (감사합니다)", r.사람.filter((p) => p.잔액 === 0 && p.입금), (p) => p.입금, -1, false],
      ["보유 잔액 (다음 회비에서 차감)", r.사람.filter((p) => p.잔액 > 0), (p) => p.잔액, 1, true],
    ]) if (목록.length) 글.push("", `■ ${제목}`, ...줄들(목록, 금액, 부호, 포함));
    const 영 = r.사람.filter((p) => p.잔액 === 0 && !p.입금);
    if (영.length) 글.push("", "■ 이번 달 낼 금액 없음", 영.map((p) => p.이름).join(", "));
    return 글.join("\n") + "\n";
  }

  // 장부.json 의 달 하나와 같은 꼴. 앱잔액은 옮긴 뒤 맞춰 보는 데만 쓰고 장부에는 넣지 않는다.
  function 장부용(자료, r) {
    const 이름 = (id) => (id === "통장" ? "통장" : r.사람.find((p) => p.id === id)?.이름 || "통장");
    const [y, m, d] = (자료.모임일 || "").split("-");
    return JSON.stringify({
      월: m ? `${y}-${m}` : "", ...(m && r.차수.some((c) => c.금액 > 0) ? { 모임일: `${Number(m)}월 ${Number(d)}일` } : {}),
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
      const 맞음 = (p) => p && 글자(p.글) && /^\d{4}-\d\d-\d\d$/.test(p.날짜) && Array.isArray(p.차수) && Array.isArray(p.사람) &&
        p.차수.every((c) => c && 글자(c.장소) && [c.금액, c.인원, c.몫, c.찬조합].every(수)) && p.사람.every((x) => x && 글자(x.이름) && 수(x.잔액)) && (p.걷은돈 === undefined || (p.걷은돈 && Object.values(p.걷은돈).every(수)));
      if (d.지난모임 !== undefined) {
        if (!Array.isArray(d.지난모임) || !d.지난모임.every(맞음)) throw new Error("지난 모임 기록을 읽을 수 없습니다.");
        지난모임 = d.지난모임.map((p) => ({ 날짜: p.날짜, 글: p.글, 사람: p.사람, 걷은돈: p.걷은돈, 차수: p.차수.map((c) => ({ ...c, 영수증: [] })) }));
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

  const api = { 계산, 안내글, 장부용, 기록, 가져오기, 조건표, 걷는달, 시작됨, 금액찾기, 원 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.총무 = api;
})(globalThis);
