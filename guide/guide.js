/* 作業ガイドの動き。文章は content.js にある。
   印と設定は、このブラウザの中だけに残す（どこにも送らない）。 */
'use strict';
{
const $ = id => document.getElementById(id);
const mem = {
  get(k) { try { return localStorage.getItem('od_guide_' + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('od_guide_' + k, v); } catch (e) { /* 残せなくても使える */ } }
};
const narrow = matchMedia('(max-width:980px)');
const HINT = { translate: '例：開かない、JSON、言語', proof: '例：ふりがな、空白、上書き', daisy: '例：題名、出版日、要確認', voice: '例：声が出ない、取り消し' };
let work = '', mode = 1, done = new Set(), cat = '', showAll = false;

/* ── 作業を選ぶ ── */
$('form-link').href = FORM;
$('manual-link').href = PAGE + '#manual-section';
$('tabs').innerHTML = Object.entries(WORKS).map(([k, w]) => `<a href="#${k}">${w.short}</a>`).join('');
$('cards').innerHTML = Object.entries(WORKS).map(([k, w]) => `<a class="w-${k}" href="#${k}">${ART[k]}<span><b>${w.name}</b>${w.card}<small>${w.facts[0][1]}<br>${w.facts[1][1]}</small></span></a>`).join('');

function openWork(k) {
  work = k;
  const w = WORKS[k];
  mem.set('work', k);
  mode = mem.get('mode_' + k) === '2' ? 2 : 1;
  done = new Set(JSON.parse(mem.get('done_' + k) || '[]'));
  cat = ''; showAll = false; $('q').value = '';
  $('home').hidden = true; $('work').hidden = false; $('open-help').hidden = false;
  [...$('tabs').children].forEach(a => a.hash === '#' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = w.name + '｜OurDAISY 作業ガイド';
  $('work').className = 'w-' + k;
  $('art').innerHTML = ART[k];
  $('name').textContent = w.name;
  $('lead').textContent = w.lead;
  $('facts').innerHTML = w.facts.map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('');
  $('steps').innerHTML = w.steps.map((s, i) => `<li class="st" id="${k}-${i + 1}"><div class="st-h">
    <button class="no" type="button" data-i="${i}"></button>
    <button class="st-t" type="button" aria-expanded="false" aria-controls="bd-${i}"><span><b>${s.t}</b><small>${s.s}</small></span></button></div>
    <div class="bd" id="bd-${i}" hidden>${s.b}<p class="next"><button class="btn" type="button" data-next="${i}">${i + 1 < w.steps.length ? 'できました。次へ' : 'できました。これで終わり'}</button></p></div></li>`).join('');
  $('after').innerHTML = w.after || '';
  $('q').placeholder = HINT[k];
  $('t-ck').hidden = k !== 'proof';
  panel('qa');
  const back = [...done].some(i => !w.steps[i].once) && done.size < w.steps.length;
  $('resume').hidden = !back;
  if (back) $('resume').firstElementChild.textContent = '前回の続きから開いています。';
  layout();
  drawQA();
}
function openHome() {
  work = '';
  $('home').hidden = false; $('work').hidden = true; $('open-help').hidden = true;
  [...$('tabs').children].forEach(a => a.removeAttribute('aria-current'));
  document.title = '作業ガイド｜OurDAISY ボランティア';
}

/* ── 手順：番号を押すと印が付く ── */
const steps = () => [...$('steps').children];
const firstLeft = () => WORKS[work].steps.findIndex((s, i) => !done.has(i) && !(mode === 2 && s.once));
function setOpen(i, on) {
  const st = steps()[i];
  st.querySelector('.st-t').setAttribute('aria-expanded', on);
  st.querySelector('.bd').hidden = !on;
}
function marks() {
  const now = firstLeft();
  steps().forEach((st, i) => {
    const ok = done.has(i), b = st.querySelector('.no');
    st.classList.toggle('done', ok);
    st.classList.toggle('now', i === now);
    b.textContent = ok ? '✓' : i + 1;
    b.setAttribute('aria-pressed', ok);
    b.setAttribute('aria-label', `手順${i + 1}を${ok ? '「まだ」に戻す' : '「できた」にする'}`);
  });
  const need = steps().map((_, i) => i).filter(i => !(mode === 2 && WORKS[work].steps[i].once)), n = need.filter(i => done.has(i)).length;
  flower(Math.floor(8 * n / need.length));
  $('cheer').textContent = cheer(n, need.length);
  $('prog').hidden = now === -1;
  $('fin').hidden = now !== -1;
  if (now === -1) $('resume').hidden = true;
  mem.set('done_' + work, JSON.stringify([...done]));
}
function flower(on) {   // アプリの進み具合と同じ、デイジーの花。進むと花びらに色が付く
  $('flower').innerHTML = Array.from({ length: 8 }, (_, i) => `<ellipse cx="24" cy="11" rx="5.2" ry="9" transform="rotate(${i * 45} 24 24)" class="${i < on ? 'on' : ''}"/>`).join('') + '<circle cx="24" cy="24" r="7.5"/>';
}
function layout() {   // はじめて＝いまの手順だけ開く／2回目から＝見出しだけを並べる
  $('m1').setAttribute('aria-pressed', mode === 1);
  $('m2').setAttribute('aria-pressed', mode === 2);
  const now = firstLeft();
  steps().forEach((st, i) => setOpen(i, mode === 1 && i === now));
  marks();
}
function setMode(m) { mode = m; mem.set('mode_' + work, m); layout(); }
$('m1').onclick = () => setMode(1);
$('m2').onclick = () => setMode(2);
function finish(i) {
  done.add(i); setOpen(i, false);
  const now = firstLeft();
  marks();
  if (now === -1) { $('fin').scrollIntoView({ block: 'center' }); return; }
  if (mode === 1) setOpen(now, true);
  steps()[now].scrollIntoView({ block: 'start' });
  steps()[now].querySelector('.st-t').focus({ preventScroll: true });
}
$('steps').addEventListener('click', e => {
  const no = e.target.closest('.no'), t = e.target.closest('.st-t'), nx = e.target.closest('[data-next]');
  if (no) { const i = +no.dataset.i; if (done.has(i)) { done.delete(i); marks(); } else if (mode === 1) finish(i); else { done.add(i); marks(); } }
  else if (t) setOpen(steps().indexOf(t.closest('.st')), t.getAttribute('aria-expanded') !== 'true');
  else if (nx) finish(+nx.dataset.next);
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-reset]')) {   // はじめに1回だけの手順は、済みのまま残す
    done = new Set([...done].filter(i => WORKS[work].steps[i].once));
    $('resume').hidden = true; layout();
    $('name').scrollIntoView({ block: 'center' }); $('name').focus({ preventScroll: true });
  }
  if (e.target.closest('[data-check]')) { showHelp(); panel('ck'); $('ck').focus(); }
  const s = e.target.closest('.shot');
  if (s) { const im = $('zoom').querySelector('img'), src = s.querySelector('img'); im.src = src.src; im.alt = src.alt; $('zoom').showModal(); }
});
$('zoom').onclick = () => $('zoom').close();

/* ── 迷ったとき ── */
const norm = s => s.replace(/<[^>]*>/g, '').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
const bi = s => { const a = []; for (let i = 0; i < s.length - 1; i++) a.push(s.slice(i, i + 2)); return a; };
const IDX = QA.map(r => ({ id: r[0], works: r[1], cat: r[2], html: `<details id="${r[0]}"><summary>${r[3]}</summary><div><strong>${r[4]}</strong>${r[5]}</div></details>`,
  head: norm(r[3] + ' ' + r[6] + ' ' + r[2]), text: norm(r.slice(2).join(' ')) }));
const mine = r => !r.works.length || r.works.includes(work);

function find(words) {   // 全部の言葉が入る答え。なければ、文で書かれた質問に近い答え
  const ws = norm(words).split(/[\s、。？?]+/).filter(Boolean);
  if (!ws.length) return [];
  const exact = IDX.filter(r => ws.every(w => r.text.includes(w)));
  if (exact.length) return exact.sort((a, b) => ws.every(w => b.head.includes(w)) - ws.every(w => a.head.includes(w)));
  const g = bi(ws.join('')).filter(x => !/^(です|ます|した|ない|のか|には|する|いい|ので|すか|って|ている|てい|いる|ても|よい)$/.test(x));
  if (!g.length) return [];
  return IDX.map(r => ({ r, n: g.filter(x => r.head.includes(x)).length / g.length })).filter(x => x.n >= .25).sort((a, b) => b.n - a.n).slice(0, 5).map(x => x.r);
}
function drawQA(openId) {
  const w = $('q').value.trim(), own = IDX.filter(mine);
  const cats = [...new Set(own.map(r => r.cat))];
  $('tags').innerHTML = cats.map(c => `<button type="button" aria-pressed="${c === cat}">${c}</button>`).join('');
  let h = '';
  if (w) {
    const hit = find(w), a = hit.filter(mine), b = hit.filter(r => !mine(r));
    h = a.map(r => r.html).join('') + (b.length ? '<h3>ほかの作業の答え</h3>' + b.map(r => r.html).join('') : '');
    if (!hit.length) h = '<p>見つかりませんでした。別の言葉でも探せます。</p>';
  } else if (cat) h = own.filter(r => r.cat === cat).map(r => r.html).join('');
  else {
    const list = showAll ? own : own.slice(0, 6);
    if (openId && !list.some(r => r.id === openId)) list.push(IDX.find(r => r.id === openId));
    h = list.map(r => r.html).join('') + (showAll || own.length <= 6 ? '' : `<button class="link all" type="button">${own.length}の答えをすべて見る</button>`);
  }
  $('qa').innerHTML = h;
  if (openId && $(openId)) { $(openId).open = true; return $(openId); }
}
$('ask').innerHTML = `ここにないときは、${ext(FORM, 'フォーム')}の「困ったときは」から聞いてください。`;
$('q').addEventListener('input', () => { cat = ''; drawQA(); });
$('tags').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cat = cat === b.textContent ? '' : b.textContent; $('q').value = ''; drawQA(); } });
$('qa').addEventListener('click', e => { if (e.target.closest('.all')) { showAll = true; drawQA(); } });

function panel(p) {
  ['qa', 'ck'].forEach(k => { const on = k === p; $('p-' + k).hidden = !on; $('t-' + k).setAttribute('aria-selected', on); });
}
$('t-qa').onclick = () => panel('qa');
$('t-ck').onclick = () => panel('ck');

/* 細い画面では、上に重ねて開く。とじると、読んでいた所に戻る */
let from = null;
function showHelp() { if (!narrow.matches || $('help').classList.contains('open')) return; from = document.activeElement; $('help').classList.add('open'); document.body.style.overflow = 'hidden'; $('close').focus(); }
function hideHelp() { $('help').classList.remove('open'); document.body.style.overflow = ''; if (from) from.focus({ preventScroll: true }); from = null; }
$('open-help').onclick = () => { showHelp(); panel('qa'); };
$('close').onclick = hideHelp;
narrow.addEventListener('change', hideHelp);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('help').classList.contains('open')) hideHelp(); });

/* ── 文のチェック（やさしい版） ── */
const G = new Set(GRADE12), easy = k => [...k].every((c, i) => G.has(c === '々' ? k[i - 1] : c));
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function check() {
  const src = $('ck').value, add = [], cut = [], etc = new Set();
  if (!src.trim()) { $('ck-out').innerHTML = ''; return; }
  const html = src.split(/([\u4e00-\u9fff\u3400-\u4dbf々]+(?:[（(][ぁ-ゖァ-ヺー]+[）)])?)/).map((p, i) => {
    if (i % 2 === 0) return esc(p);
    const m = p.match(/^([^（(]+)([（(].+)?$/), k = m[1], ruby = m[2];
    if (!ruby && !easy(k)) { add.push(k); return `<mark class="add">${k}</mark>`; }
    if (ruby && easy(k)) { cut.push(k + ruby); return `${k}<mark class="cut">${ruby}</mark>`; }
    return p;
  }).join('');
  (src.match(/[日月火水木金土]よう[日び]/g) || []).forEach(x => etc.add(`「${x}」は「${x[0]}曜日」にします`));
  if (/」。/.test(src)) etc.add('」のあとの「。」は消します');
  const uniq = a => [...new Set(a)].map(x => `「${esc(x)}」`).join('');
  const li = [];
  if (add.length) li.push(`ふりがなを付けます：${uniq(add)}`);
  if (cut.length) li.push(`ふりがなは要りません：${uniq(cut)}`);
  li.push(...etc);
  $('ck-out').innerHTML = li.length ? `<div class="txt">${html}</div><ul>${li.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p>直す所は見つかりませんでした。</p>';
}
$('ck').addEventListener('input', check);

/* ── 文字の大きさ・小さい窓 ── */
function big(on) { document.documentElement.classList.toggle('big', on); $('big').setAttribute('aria-pressed', on); mem.set('big', on ? 1 : 0); }
$('big').onclick = () => big(!document.documentElement.classList.contains('big'));
big(mem.get('big') === '1');
if (!narrow.matches && window.self === window.top && !window.opener) {
  $('popup').hidden = false;
  $('popup').onclick = () => {
    const w = 430, h = screen.availHeight - 40;
    window.open(location.pathname + '#' + work, 'od_guide', `popup,width=${w},height=${h},left=${screen.availWidth - w},top=0`);
  };
}

/* ── 番地：#proof（作業）、#proof-3（手順）、#furigana（答え）、#check（文のチェック） ── */
function route(to) {
  const h = typeof to === 'string' ? to : decodeURIComponent(location.hash.slice(1)), [k, n] = h.split('-');
  if (WORKS[h]) { openWork(h); scrollTo(0, 0); return; }
  if (WORKS[k] && +n && WORKS[k].steps[n - 1]) { openWork(k); steps().forEach((s, i) => setOpen(i, i === n - 1)); steps()[n - 1].scrollIntoView(); return; }
  if (h === 'check') { if (work !== 'proof') openWork('proof'); showHelp(); panel('ck'); return; }
  const a = IDX.find(r => r.id === h);
  if (a) {
    const last = mem.get('work');
    if (!work) openWork(!a.works.length || a.works.includes(last) ? (WORKS[last] ? last : 'proof') : a.works[0]);
    cat = ''; $('q').value = ''; showHelp(); panel('qa');
    const d = drawQA(h);
    d.scrollIntoView({ block: 'nearest' }); d.querySelector('summary').focus({ preventScroll: true });
    try { history.replaceState(null, '', '#' + work); } catch (e) { /* 番地を変えられない所でも、答えは開く */ }   // 同じ答えを、もう一度開けるように戻しておく
    return;
  }
  if (!h && WORKS[mem.get('work')]) { openWork(mem.get('work')); return; }
  openHome();
}
addEventListener('hashchange', () => route());
if (window.self !== window.top) document.addEventListener('click', e => {   // 別の画面の中に表示されていて、番地が使えないとき
  const a = e.target.closest('a[href^="#"]');
  if (a) { e.preventDefault(); route(a.getAttribute('href').slice(1)); }
});
addEventListener('beforeprint', () => { if (work) document.querySelectorAll('.bd').forEach(b => b.hidden = false); });
addEventListener('afterprint', () => { if (work) layout(); });
route();
}
