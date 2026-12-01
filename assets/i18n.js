/* ภาษาของเว็บ: ไทย (ค่าเริ่มต้น หน้าเว็บเหมือนเดิมทุกอย่าง ไม่โหลดอะไรเพิ่ม) / English
   เลือกแยกแต่ละเครื่อง (localStorage bz-lang) · ใช้ร่วมกันทุกหน้า: หน้าแรก บทเรียน simulator ทดสอบจอย Scouting
   English: โหลดพจนานุกรม i18n-en.js (ข้อความไทยทุกชิ้นในหน้าเว็บ → อังกฤษ) แล้วแปลข้อความบนจอ ทั้งที่มีอยู่และที่ขึ้นทีหลัง
   (HUD ข้อความแจ้งเตือน หน้าต่างต่าง ๆ) รวม title / placeholder / tooltip / ชื่อแท็บ และกล่อง alert / confirm
   ส่วนที่ไม่ต้องแปลให้ใส่ data-notr (เช่น ปุ่มเลือกภาษาเอง) */
(() => {
  const KEY = 'bz-lang', TH = /[฀-๿]/;
  let lang = 'th'; try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'th'; } catch {}
  const me = document.currentScript, base = me ? me.src.replace(/[^/]*$/, '') : '../assets/', ver = me && /\?v=([^&]+)/.exec(me.src)?.[1] || '1';
  const api = window.BZLang = {
    lang,
    set(l) { if (l === lang) return; try { localStorage.setItem(KEY, l === 'en' ? 'en' : 'th'); } catch {} location.reload(); },
    t: s => s,
    /* ปุ่มเลือกภาษา ไทย / EN · ใส่ในแถบหัวของหน้า */
    switcher(cls = '') {
      const w = document.createElement('span'); w.className = 'bzLang ' + cls; w.dataset.notr = '1'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Language / ภาษา');
      w.innerHTML = `<button type="button" data-l="th" class="${lang === 'th' ? 'on' : ''}" title="ภาษาไทย">ไทย</button><button type="button" data-l="en" class="${lang === 'en' ? 'on' : ''}" title="English">EN</button>`;
      w.querySelectorAll('button').forEach(b => b.onclick = () => api.set(b.dataset.l));
      return w;
    },
  };
  if (lang !== 'en') return;

  document.documentElement.lang = 'en'; document.documentElement.classList.add('bz-en');
  /* ซ่อนหน้าแป๊บเดียวระหว่างแปลรอบแรก ไม่ให้เห็นภาษาไทยกะพริบ (ไม่เกิน 1.5 วิ) */
  const hide = document.createElement('style'); hide.textContent = 'html.bz-en.bz-wait body{opacity:0}'; document.head.appendChild(hide);
  document.documentElement.classList.add('bz-wait'); const show = () => document.documentElement.classList.remove('bz-wait'); setTimeout(show, 1500);
  document.write(`<script src="${base}i18n-en.js?v=${ver}"><\/script>`);

  /* แปลข้อความ: หาทุกคีย์ที่อยู่ในข้อความ แล้วเลือกชุดที่ไม่ทับกันและครอบคลุมตัวไทยได้มากที่สุด (ไม่ใช่เจออันแรกก็แทนเลย)
     กันกรณีคีย์สั้นที่ขึ้นต้นด้วยตัวเลขหรือภาษาอังกฤษ (เช่น "2 ลูก") มาตัดคีย์ยาวที่เริ่มทีหลัง (เช่น "ลูกออกนอกสนาม") */
  let RX = null, D = null, IDX = null; const memo = new Map();
  const thN = k => { let n = 0; for (const ch of k) if (TH.test(ch)) n++; return n; };
  const tr = s => {
    if (!s || !TH.test(s) || !RX) return s;
    let r = memo.get(s); if (r != null) return r;
    const n = s.length, best = new Float64Array(n + 1), pick = new Array(n + 1).fill(null);
    for (let i = n - 1; i >= 0; i--) {
      best[i] = best[i + 1];
      for (const list of [IDX.get(s.slice(i, i + 2)), IDX.get(s[i])]) if (list) for (const k of list) if (s.startsWith(k.k, i)) { const v = k.w + best[i + k.k.length]; if (v > best[i]) { best[i] = v; pick[i] = k.k; } }
    }
    let out = '', i = 0;
    while (i < n) { const k = pick[i]; if (k && best[i] !== best[i + 1]) { out += D[k]; i += k.length; } else { out += s[i]; i++; } }
    r = out; if (memo.size > 20000) memo.clear(); memo.set(s, r); return r;
  };
  api.t = tr;
  const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
  const skip = el => !el || el.closest?.('[data-notr],script,style,textarea,[contenteditable="true"]');
  function node(n) {
    if (n.nodeType === 3) { if (TH.test(n.nodeValue) && !skip(n.parentElement)) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } return; }
    if (n.nodeType !== 1 || skip(n)) return;
    attrs(n); const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let x;
    while ((x = w.nextNode())) { if (x.nodeType === 3) { if (TH.test(x.nodeValue) && !skip(x.parentElement)) { const v = tr(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v; } } else attrs(x); }
  }
  function attrs(el) {
    if (el.closest?.('[data-notr]')) return;
    for (const a of ATTR) { const v = el.getAttribute?.(a); if (v && TH.test(v)) el.setAttribute(a, tr(v)); }
    if (el.tagName === 'INPUT' && /^(button|submit)$/i.test(el.type) && TH.test(el.value)) el.value = tr(el.value);
  }
  function start() {
    D = window.BZ_EN || {}; const keys = Object.keys(D).filter(k => k && TH.test(k)).sort((a, b) => b.length - a.length);
    if (!keys.length) { show(); return; }
    /* ดัชนีคีย์ตามอักษร 2 ตัวแรก (คีย์ยาว 1 ตัวอักษรใช้ตัวแรกตัวเดียว) · น้ำหนัก = จำนวนตัวไทยที่ครอบคลุม ลบเล็กน้อยต่อชิ้น ให้ชอบคีย์ยาวชิ้นเดียวมากกว่าหลายชิ้น */
    IDX = new Map(); for (const k of keys) { const p = k.length > 1 ? k.slice(0, 2) : k; let l = IDX.get(p); if (!l) IDX.set(p, l = []); l.push({ k, w: thN(k) * 1000 + k.length - 1 }); }
    RX = true;
    node(document.documentElement); document.title = tr(document.title);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'childList') m.addedNodes.forEach(node); else if (m.type === 'characterData') node(m.target); else if (m.type === 'attributes') attrs(m.target); } })
      .observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATTR, 'value'] });
    /* ช่องข้อความที่โปรแกรมเขียนให้อ่าน (ใส่ data-tr เช่น รายงานส่งให้โค้ช) แปลด้วย · ช่องที่เก็บข้อมูลของผู้ใช้ (โน้ต Scouting รายชื่อทีม) ไม่แตะเด็ดขาด */
    const tv = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
    if (tv?.set) Object.defineProperty(HTMLTextAreaElement.prototype, 'value', { configurable: true, get() { return tv.get.call(this); }, set(v) { tv.set.call(this, this.hasAttribute('data-tr') ? tr(String(v ?? '')) : v); } });
    document.querySelectorAll('textarea[data-tr]').forEach(t => { if (TH.test(t.value)) t.value = t.value; });
    for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f]; if (typeof o === 'function') window[f] = (msg, ...r) => o.call(window, tr(String(msg ?? '')), ...r); }
    show();
  }
  /* พจนานุกรมโหลดจาก document.write ด้านบน → พร้อมก่อน body เริ่ม · ถ้าโหลดไม่ได้ ให้หน้าเป็นภาษาไทยตามเดิม */
  const go = () => { if (window.BZ_EN) start(); else show(); };
  if (document.readyState === 'loading') { const t = setInterval(() => { if (window.BZ_EN) { clearInterval(t); start(); } }, 10); document.addEventListener('DOMContentLoaded', () => { clearInterval(t); if (!RX) go(); }); } else go();
})();
