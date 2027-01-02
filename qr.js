// 다른 기기로 QR로 옮기기. 자료는 화면의 QR과 카메라로만 오가고 인터넷을 거치지 않는다. 영수증 사진은 커서 옮기지 않는다.
// 보내는 쪽은 자료를 줄여 여러 장의 QR로 차례로 보여 주고, 받는 쪽은 비추는 동안 장을 모두 모아 되돌린다.
"use strict";
const QR옮김 = (() => {
  const 함 = typeof module !== "undefined" ? require("./moim.js") : 모임함;
  const 장크기 = 450, 지난개수 = 12;

  /* 자료 → 짧은 배열. 사람은 명단 순번으로 적고 -1은 회비 통장 */
  // 넘김이 있으면 총무를 넘기는 QR이다. 예전 앱이 보통 옮기기로 잘못 받지 않게 판을 3으로 적는다
  function 꾸리기(자료, 모임, 넘김) {
    const 번 = (id) => 자료.회원.findIndex((m) => m.id === id);
    return [넘김 ? 3 : 2, 자료.모임일, 자료.회원.map((m) => [m.이름, m.이전, 자료.입금[m.id] || 0, m.직책 || "회원"]),
      자료.조건.map((c) => [c.이름, c.금액, c.주기, c.첫달, 자료.걷기[c.id] === undefined ? -1 : Number(자료.걷기[c.id])]),
      자료.차수.map((c) => [c.장소, c.금액, 번(c.결제), c.참석.map(번).filter((k) => k >= 0), c.찬조.map((s) => [s.이름, s.금액, 번(s.받은곳)])]),
      자료.지난모임.slice(0, 지난개수).map((p) => [p.날짜, p.차수.map((c) => [c.장소, c.금액, c.인원, c.몫, c.찬조합]), p.사람.map((x) => [x.이름, x.잔액]), p.걷은돈 ? Object.entries(p.걷은돈) : 0, p.글, p.장부 || ""]),
      [모임.id, 모임.이름, 모임.색, 모임.아이콘, 모임.공지, 모임.계좌 ? [모임.계좌.은행, 모임.계좌.번호, 모임.계좌.예금주] : 0],
      [번(모임.총무), ...(넘김 ? [넘김.비밀, 넘김.공유 ? [넘김.공유.문서, 넘김.공유.열쇠, Number(넘김.공유.계좌보임)] : 0] : [])]];
  }
  /* 짧은 배열 → 모임. 예전 판(1)에는 모임 이름과 직책이 없다. 모르는 모양이면 받지 않는다 */
  function 풀기(a, 새id) {
    const 틀림 = () => { throw new Error("옥총무 자료가 아니거나 앱 판이 서로 다릅니다. 두 기기 모두 새 앱인지 확인해 주세요."); };
    const 봄 = (맞음) => 맞음 || 틀림();
    const 글 = (x) => (봄(typeof x === "string"), x), 수 = (x) => (봄(Number.isSafeInteger(x)), x), 양수 = (x) => (봄(수(x) >= 0), x);
    const 줄 = (x, f) => (봄(Array.isArray(x)), x.map((y) => f(y))), 날 = (x) => (봄(/^\d{4}-\d\d-\d\d$/.test(글(x))), x);
    봄(Array.isArray(a) && [1, 2, 3].includes(a[0]));
    const 회원 = 줄(a[2], ([이름, 이전, , 직책 = "회원"]) => (봄(함.직책들.includes(직책)), { id: 새id(), 이름: 글(이름), 이전: 수(이전), 직책 })), 곳 = (k) => (봄(Number.isInteger(k) && k >= -1 && k < 회원.length), k < 0 ? "통장" : 회원[k].id);
    const 걷기 = {}, 입금 = {};
    a[2].forEach((m, k) => { if (양수(m[2])) 입금[회원[k].id] = m[2]; });
    const 조건 = 줄(a[3], ([이름, 금액, 주기, 첫달, 켬]) => {
      봄([1, 2, 3, 4, 6, 12].includes(주기) && Number.isInteger(첫달) && 첫달 >= 1 && 첫달 <= 주기);
      const c = { id: 새id(), 이름: 글(이름), 금액: 양수(금액), 주기, 첫달 };
      if (켬 === 0 || 켬 === 1) 걷기[c.id] = !!켬;
      return c;
    });
    const 차수 = 줄(a[4], ([장소, 금액, 결제, 참석, 찬조]) => ({ 장소: 글(장소), 금액: 양수(금액), 결제: 곳(결제), 참석: 줄(참석, (k) => (봄(k >= 0), 곳(k))),
      찬조: 줄(찬조, ([이름, 돈, 받은곳]) => ({ 이름: 글(이름), 금액: 양수(돈), 받은곳: 곳(받은곳) })), 영수증: [] }));
    봄(차수.length);
    const 지난모임 = 줄(a[5], ([날짜, 차, 사람, 걷은돈, 안내, 장부]) => ({ id: 새id(), 날짜: 날(날짜),
      차수: 줄(차, ([장소, 금액, 인원, 몫, 찬조합]) => ({ 장소: 글(장소), 금액: 양수(금액), 인원: 양수(인원), 몫: 양수(몫), 찬조합: 양수(찬조합), 영수증: [] })),
      사람: 줄(사람, ([이름, 잔액]) => ({ 이름: 글(이름), 잔액: 수(잔액) })),
      ...(걷은돈 ? { 걷은돈: Object.fromEntries(줄(걷은돈, ([이름, 돈]) => [글(이름), 양수(돈)])) } : {}), 글: 글(안내), ...(글(장부) ? { 장부 } : {}) }));
    const 새자료 = { 예시: false, 모임일: a[1] === "" ? "" : 날(a[1]), 조건, 걷기, 회원, 차수, 입금, 지난모임 };
    if (a[0] === 1) return 함.빈모임(새id(), "받은 모임", 새자료);
    const [id, 이름, 색, 아이콘, 공지, 계] = a[6];
    봄(글(id) && 글(이름).trim() && Number.isInteger(색) && 함.색들[색] && Object.hasOwn(함.아이콘들, 아이콘));
    const [누구 = -1, 비밀, 공] = a[7] || [], 더 = 회원[누구] ? { 총무: 회원[누구].id } : {};
    if (a[0] === 3) {
      봄(회원[누구] && /^[\w-]{43}$/.test(글(비밀)) && (!공 || /^[\w-]{22}$/.test(글(공[0])) && /^[\w-]{43}$/.test(글(공[1]))));
      더.받기 = { 비밀, 공유: 공 ? { 문서: 공[0], 열쇠: 공[1], 계좌보임: !!공[2] } : null };
    }
    return 함.빈모임(id, 이름, 새자료, { ...더, 색, 아이콘, 공지: 글(공지), 계좌: 계 ? { 은행: 글(계[0]), 번호: 글(계[1]), 예금주: 글(계[2]) } : null });
  }

  const 거쳐 = async (b, 길) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(길)).arrayBuffer());
  async function 장만들기(자료, 모임, 넘김) {
    const b = await 거쳐(new TextEncoder().encode(JSON.stringify(꾸리기(자료, 모임, 넘김))), new CompressionStream("gzip"));
    const 글 = btoa(Array.from(b, (x) => String.fromCharCode(x)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const 표 = Math.random().toString(36).slice(2, 6).padEnd(4, "0"), n = Math.ceil(글.length / 장크기), 폭 = Math.ceil(글.length / n);
    return [...Array(n)].map((_, k) => `OQ1.${표}.${k + 1}.${n}.${글.slice(k * 폭, (k + 1) * 폭)}`);
  }
  /* 읽은 장을 모은다. 다른 묶음의 장이 들어오면 처음부터 다시 모은다 */
  function 모으개() {
    let 표 = "", 장 = new Map(), 모두 = 0;
    return (글) => {
      const m = 글.match(/^OQ1\.(\w{4})\.(\d{1,3})\.(\d{1,3})\.([\w-]+)$/);
      if (!m) return null;
      if (m[1] + m[3] !== 표) { 표 = m[1] + m[3]; 장 = new Map(); 모두 = Number(m[3]); }
      장.set(Number(m[2]), m[4]);
      return { 모음: 장.size, 모두, 글: 장.size === 모두 ? [...Array(모두)].map((_, k) => 장.get(k + 1)).join("") : "" };
    };
  }
  async function 되돌리기(글, 새id) {
    let a;
    try {
      const b = Uint8Array.from(atob(글.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
      a = JSON.parse(new TextDecoder().decode(await 거쳐(b, new DecompressionStream("gzip")))); // gzip 검사값이 틀리면 여기서 걸린다
    } catch { throw new Error("QR을 끝까지 읽지 못했습니다. 다시 비춰 주세요."); }
    return 풀기(a, 새id);
  }
  return { 꾸리기, 풀기, 장만들기, 모으개, 되돌리기 };
})();
if (typeof module !== "undefined") module.exports = QR옮김;

if (typeof document !== "undefined") {
  const 부르기 = (src) => document.querySelector(`script[src="${src}"]`)?.됨 ?? (() => {
    const s = Object.assign(document.createElement("script"), { src });
    s.됨 = new Promise((ok, no) => { s.onload = ok; s.onerror = () => { s.remove(); no(new Error("QR 파일을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.")); }; });
    document.head.append(s);
    return s.됨;
  })();

  const 오래됨 = () => !window.CompressionStream && (알림("기기의 인터넷 앱이 오래되어 QR을 쓸 수 없습니다. 파일로 옮겨 주세요."), true);

  /* 보내기 */
  let 넘김;
  $("qrSend").onclick = () => {
    if (지금모임().넘김) return 알림("총무를 넘긴 모임은 보낼 수 없습니다.");
    if (자료.예시 || !자료.회원.length) return 알림("보낼 명단이 없습니다. 회원부터 넣어 주세요.");
    QR보이기(지금모임()).catch((e) => 알림(e.message || "QR을 만들지 못했습니다."));
  };
  const 보통글 = $("qrHow").innerHTML;
  window.QR보이기 = async (모임, 넘길) => {
    if (오래됨()) throw Object.assign(new Error(), { 말: "기기의 인터넷 앱이 오래되어 QR을 쓸 수 없습니다." });
    $("qrHow").innerHTML = 넘길 ? `새 총무 휴대폰의 옥총무에서 <b>설정, 다른 기기로 옮기기, QR 받기</b>를 누르고 비춰 주세요. 번호가 나오면 이 창을 닫고 적습니다.` : 보통글;
      await 부르기("qr/qrcode.js");
      const 그림들 = (await QR옮김.장만들기(자료, 모임, 넘길)).map((글) => { const q = qrcode(0, "L"); q.addData(글, "Byte"); q.make(); return q; });
      const 그리기 = (k) => {
        const q = 그림들[k], n = q.getModuleCount() + 8, c = $("qrCanvas"), 칸 = Math.max(4, Math.floor(960 / n)), g = c.getContext("2d");
        c.width = c.height = n * 칸;
        g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#000";
        for (let y = 0; y < n - 8; y++) for (let x = 0; x < n - 8; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * 칸, (y + 4) * 칸, 칸, 칸);
        $("qrPage").textContent = 그림들.length > 1 ? `QR ${그림들.length}장이 저절로 넘어갑니다. 다 읽을 때까지 계속 비춰 주세요.` : "";
      };
      let k = 0;
      그리기(0);
      $("qrShow").showModal();
      clearInterval(넘김);
      if (그림들.length > 1) 넘김 = setInterval(() => 그리기((k = (k + 1) % 그림들.length)), 450);
  };
  $("qrShow").addEventListener("close", () => clearInterval(넘김));
  $("qrShowClose").onclick = () => $("qrShow").close();

  /* 받은 모임을 이 기기에 넣는다. 받기가 들어 있으면 총무를 넘겨받는 것이다 */
  window.모임받기 = async (새것) => {
    // 같은 모임을 다시 받으면 바꾸고, 처음 받는 모임이면 더한다
    const 있던 = 통장.모임.find((g) => g.id === 새것.id), 회 = 새것.자료;
    const 총무받기 = 새것.받기;
    if (있던?.넘김 && !총무받기) return 알림("총무를 넘긴 모임입니다. 총무를 다시 받으려면 지금 총무가 총무 넘기기에서 QR을 보여 주세요.");
    if (!confirm(총무받기 ? `${새것.이름}의 총무가 됩니다: ${총무이름(새것)}\n맞으면 확인을 눌러 주세요.\n\n회원 ${회.회원.length}명, 지난 모임 ${회.지난모임.length}회를 받습니다. 영수증 사진은 넘어오지 않습니다.${있던 ? `\n이 기기에 있던 ${있던.이름} 자료는 받은 것으로 바뀝니다.` : ""}` : `${새것.이름}: 회원 ${회.회원.length}명, 지난 모임 ${회.지난모임.length}회를 받을까요?\n${있던 ? `이 기기에 있던 ${있던.이름}의 회원, 비용, 영수증 사진, 지난 모임은 지워지고 받은 것으로 바뀝니다.` : "이 기기에 새 모임으로 더합니다."}`)) return;
    if (총무받기) try { await 넘겨받기(새것, 있던); } catch (e) { return 알림(`총무를 받지 못했습니다. ${e.말 || (e.꼴 === "막힘" ? "QR을 다시 띄워 비춰 주세요." : 탈말(e))}`); }
    if (통장.모임.find((g) => g.id === 통장.메인).자료.예시) 통장.메인 = 새것.id;
    if (있던?.공유 && !총무받기) 새것.공유 = 있던.공유; // 회원이 가진 링크는 그대로 이어 쓴다
    통장.모임 = 있던 ? 통장.모임.map((g) => (g === 있던 ? 새것 : g)) : [...통장.모임, 새것];
    통장.지금 = 새것.id; 자료 = 회;
    저장(); 알림(`회원 ${회.회원.length}명을 받았습니다.`);
    if (있던) 남는사진지우기().catch(() => {});
    가기("home");
    if (총무받기) 번호보이기(새것);
  };

  /* 받기 */
  let 카메라, 차례 = 0;
  const 끄기 = () => { 차례++; 카메라?.getTracks().forEach((t) => t.stop()); 카메라 = null; $("qrVideo").srcObject = null; };
  $("qrScan").addEventListener("close", 끄기);
  $("qrScanClose").onclick = () => $("qrScan").close();
  document.addEventListener("visibilitychange", () => { if (document.hidden && $("qrScan").open) $("qrScan").close(); });
  // 기기에 QR 읽기가 있으면 쓰고, 없으면 jsQR로 읽는다. 잡티가 많은 화면은 줄여서 읽어야 잘 되므로 크기를 바꿔 가며 본다
  async function 읽개() {
    try { if ((await window.BarcodeDetector?.getSupportedFormats())?.includes("qr_code")) { const d = new BarcodeDetector({ formats: ["qr_code"] }); return async (c) => (await d.detect(c))[0]?.rawValue; } } catch { /* 아래로 */ }
    await 부르기("qr/jsQR.js");
    return async (c, g) => jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" })?.data;
  }
  $("qrGet").onclick = async () => {
    if (오래됨()) return;
    if (!navigator.mediaDevices?.getUserMedia) return 알림("이 기기에서는 카메라를 열 수 없습니다. 파일로 가져와 주세요.");
    const 말 = (t) => ($("qrState").textContent = t), 나 = ++차례, 비디오 = $("qrVideo");
    let 읽기;
    말("카메라를 여는 중입니다.");
    $("qrScan").showModal();
    try {
      읽기 = await 읽개();
      const 새카메라 = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 1280 } } });
      if (나 !== 차례) return 새카메라.getTracks().forEach((t) => t.stop()); // 여는 사이에 닫았다
      카메라 = 새카메라;
      비디오.srcObject = 카메라;
      await 비디오.play();
    } catch (e) {
      if (나 !== 차례) return;
      끄기();
      return 말(e.name === "NotAllowedError" ? "카메라를 쓸 수 없습니다. 휴대폰 설정에서 카메라 사용을 허락해 주세요." : e.name === "NotFoundError" ? "이 기기에 카메라가 없습니다." : e.message);
    }
    말("보내는 기기의 QR을 네모 안에 맞춰 주세요.");
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }), 모으기 = QR옮김.모으개();
    for (let 번 = 0; 나 === 차례; 번++) {
      await new Promise((ok) => setTimeout(ok, 60));
      const 변 = Math.min(비디오.videoWidth, 비디오.videoHeight);
      if (나 !== 차례) return;
      if (!변) continue;
      c.width = c.height = Math.min([900, 640, 450][번 % 3], 변);
      g.imageSmoothingQuality = "high";
      g.drawImage(비디오, (비디오.videoWidth - 변) / 2, (비디오.videoHeight - 변) / 2, 변, 변, 0, 0, c.width, c.height);
      const 읽은 = await 읽기(c, g).catch(() => "");
      if (나 !== 차례) return;
      if (!읽은) continue;
      const r = 모으기(읽은);
      if (!r) { 말("옥총무 QR이 아닙니다. 보내는 기기의 QR을 비춰 주세요."); continue; }
      말(`${r.모두}장 가운데 ${r.모음}장 읽었습니다.`);
      if (!r.글) continue;
      let 새것;
      try { 새것 = await QR옮김.되돌리기(r.글, 새id); } catch (e) { 끄기(); return 말(e.message); }
      if (나 !== 차례) return;
      $("qrScan").close();
      return window.모임받기(새것);
    }
  };
}
