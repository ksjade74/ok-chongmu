// 회원에게 보여 줄 내용을 잠그고, 인터넷 저장소에 올리고, 읽고, 지운다. 총무 앱과 회원 화면(view.html)이 함께 쓴다.
// 여는 열쇠는 링크의 # 뒤에만 있고 저장소로는 보내지 않는다.
"use strict";
const 보관함 = (() => {
  const 칸 = (id, 더 = "") => `https://firestore.googleapis.com/v1/projects/${저장소.프로젝트}/databases/(default)/documents/share/${id}?key=${저장소.열쇠}${더}`;
  const 글로 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  const 바이트로 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const 아무 = (n) => 글로(crypto.getRandomValues(new Uint8Array(n))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const 문서꼴 = /^[\w-]{22}$/, 열쇠꼴 = /^[\w-]{43}$/;

  const 열쇠만들기 = (열쇠, 일) => crypto.subtle.importKey("raw", 바이트로(열쇠), "AES-GCM", false, [일]);
  // 본문과 계좌를 서로 바꿔 넣을 수 없게 어느 문서의 어느 칸인지도 함께 잠근다
  const 묶기 = (iv, 문서, 이름) => ({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(`${문서}.${이름}`) });
  async function 잠그기(값, { 문서, 열쇠 }, 이름) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const 속 = new Uint8Array(await crypto.subtle.encrypt(묶기(iv, 문서, 이름), await 열쇠만들기(열쇠, "encrypt"), new TextEncoder().encode(JSON.stringify(값))));
    const 모두 = new Uint8Array(12 + 속.length);
    모두.set(iv); 모두.set(속, 12);
    return 글로(모두);
  }
  async function 풀기(글, { 문서, 열쇠 }, 이름) {
    const b = 바이트로(글);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(묶기(b.slice(0, 12), 문서, 이름), await 열쇠만들기(열쇠, "decrypt"), b.slice(12))));
  }

  // 오류의 꼴: 인터넷, 없음(404), 초과(429), 막힘(그 밖)
  const 탈 = (꼴) => Object.assign(new Error(꼴), { 꼴 });
  async function 부르기(주소, 할일 = {}) {
    let r;
    try {
      r = await fetch(주소, { cache: "no-store", signal: AbortSignal.timeout?.(15000), ...할일 });
      if (r.ok) return await r.json();
    } catch { throw 탈("인터넷"); }
    throw 탈(r.status === 404 ? "없음" : r.status === 429 ? "초과" : "막힘");
  }
  const 보낼 = (값, 꼴 = "application/json") => ({ method: "POST", headers: { "Content-Type": 꼴 }, body: 값 });

  /* 이 기기를 가리키는 이름표. 가입이나 로그인 화면은 없고, 처음 공유할 때 한 번 받는다. 표 = { uid, 갱신 } */
  let 지금 = null;
  async function 이름표(표) {
    if (지금 && 지금.uid === 표?.uid && Date.now() < 지금.끝) return 지금;
    let 새;
    if (표) {
      const d = await 부르기(`https://securetoken.googleapis.com/v1/token?key=${저장소.열쇠}`, 보낼(new URLSearchParams({ grant_type: "refresh_token", refresh_token: 표.갱신 }).toString(), "application/x-www-form-urlencoded"));
      새 = { uid: d.user_id, 갱신: d.refresh_token, 글: d.id_token, 초: d.expires_in };
    } else {
      const d = await 부르기(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${저장소.열쇠}`, 보낼('{"returnSecureToken":true}'));
      새 = { uid: d.localId, 갱신: d.refreshToken, 글: d.idToken, 초: d.expiresIn };
    }
    return (지금 = { ...새, 끝: Date.now() + (Number(새.초) - 120) * 1000 });
  }

  const 해시 = async (글) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(글)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const 칸들 = ["owner", "body", "acc", "at"];
  // 새로면 없던 문서만 만들고, 아니면 있는 문서만 고친다. 끊은 링크가 되살아나지 않게 하려는 것이다
  const 쓰기 = (표, 문서, 값, 새로) => 부르기(칸(문서, `&currentDocument.exists=${!새로}${Object.keys(값).map((k) => `&updateMask.fieldPaths=${k}`).join("")}&mask.fieldPaths=at`),
    { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${표.글}` }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(값).map(([k, v]) => [k, { stringValue: v }])) }) }).catch((e) => { if (새로) throw e; return 없으면(문서)(e); });
  const 있나 = (문서) => 부르기(칸(문서, "&mask.fieldPaths=owner")).then((d) => d.fields.owner.stringValue);
  // 있나는 주인의 uid를 준다
  // 이미 없는 문서를 고치거나 지우면 저장소는 막혔다고만 답한다. 정말 없는지 보아 "없음"으로 알린다
  const 없으면 = (문서) => async (e) => { if (e.꼴 === "막힘") await 있나(문서); throw e; };
  const 지우기 = (표, 문서) => 부르기(칸(문서), { method: "DELETE", headers: { Authorization: `Bearer ${표.글}` } }).catch(없으면(문서));
  async function 읽기(링크) {
    const d = await 부르기(칸(링크.문서));
    try {
      const [, 본, 계, 때] = 칸들.map((k) => d.fields[k].stringValue);
      return { 본: await 풀기(본, 링크, "body"), 계좌: 계 ? await 풀기(계, 링크, "acc") : null, 때 };
    } catch { throw 탈("못풂"); }
  }
  const 링크읽기 = (글) => { const [문서, 열쇠, 더] = 글.replace(/^#/, "").split("."); return 문서꼴.test(문서) && 열쇠꼴.test(열쇠 || "") && 더 === undefined ? { 문서, 열쇠 } : null; };
  return { 켜짐: () => !!(저장소.프로젝트 && 저장소.열쇠), 새링크: () => ({ 문서: 아무(16), 열쇠: 아무(32) }), 잠그기, 해시, 이름표, 쓰기, 지우기, 있나, 읽기, 링크읽기 };
})();
