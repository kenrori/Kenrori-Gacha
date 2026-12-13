/* Kenrori: Sưu tầm nhân vật. Quay gacha cá nhân bằng Linh Thạch, bộ sưu tập, bảng xếp hạng,
   nhân vật yêu thích trên hồ sơ. Trang riêng #suu-tam (mục Sưu tầm trên thanh bên), dùng hàm gc_* trên Supabase (suu-tam.sql). */
(() => {
  const $ = s => document.querySelector(s), app = document.getElementById("app");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const n0 = v => (+v || 0).toLocaleString("vi-VN");
  const okImg = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || ""));
  const RN = ["N", "R", "SR", "SSR", "UR"], GN = { f: "Waifu", m: "Husbando", x: "Khác" };
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  let K = null, ME = null, CAT = null, COL = null, F = { g: "", r: 0, q: "", all: false, sort: "r" };
  const rpc = (fn, a) => K.rpc(fn, a);
  const err = e => { const m = String((e && (e.message || e.error_description)) || e || ""); return /gc_[a-z_]+|schema cache|does not exist|404/i.test(m) ? "Máy chủ chưa có hệ thống Sưu tầm. Chủ web cần chạy file suu-tam.sql trong Supabase." : m || "Có lỗi xảy ra, hãy thử lại." };
  const stars = n => `<span class="gcs" aria-label="${n} sao">${"★".repeat(Math.min(n, 6))}</span>`;
  const rn = r => (ME && ME.cfg && ME.cfg.names && ME.cfg.names[r - 1]) || RN[r - 1];
  const card = (c, o = {}) => `<button type="button" class="gcc r${c.r}${o.lock ? " lock" : ""}${o.fav ? " fav" : ""}" data-gc="${c.id}" aria-label="${esc(c.name)}, ${esc(rn(c.r))}${o.lock ? ", chưa có" : ""}"><span class="gcim">${okImg(c.img) ? `<img src="${esc(c.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}${o.lock ? '<i class="gclk" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></i>' : ""}<em class="gcr">${esc(rn(c.r))}</em>${o.fav ? '<em class="gcfv" title="Nhân vật yêu thích">♥</em>' : ""}</span><span class="gcn">${esc(c.name)}</span><small class="gcse">${esc(c.series || "")}</small>${c.stars ? stars(c.stars) : ""}</button>`;
  const tabs = cur => `<div class="utabs gctb" role="tablist" aria-label="Sưu tầm">${[["", "Quay"], ["bo-suu-tap", "Bộ sưu tập"], ["xep-hang", "Xếp hạng"]].map(([h, l]) => `<a role="tab" href="#suu-tam${h ? "/" + h : ""}"${h === cur ? ' class="on" aria-selected="true"' : ' aria-selected="false"'}>${l}</a>`).join("")}</div>`;
  const shell = (cur, body) => { app.innerHTML = K.nav("suu-tam") + `<section class="sec gcp">${K.head("Sưu tầm nhân vật", ME ? `<span class="gcbal" title="${esc(K.cur())}">${K.STONE}<b>${n0(ME.stones)}</b></span>` : "")}${tabs(cur)}<div id="gcb">${body}</div></section>` };

  /* ---------- Trang Quay ---------- */
  function pRoll() {
    const c = ME.cfg, free = ME.free, pityLeft = Math.max(0, (+c.pity_ur || 90) - ME.pity), tot = (c.rates || []).reduce((a, b) => a + +b, 0) || 1;
    const price1 = free > 0 ? "1 lượt miễn phí" : `${n0(c.cost)} ${esc(K.cur())}`, price10 = free >= 10 ? "10 lượt miễn phí" : free > 0 ? `${free} miễn phí + ${n0((10 - free) * c.cost)} ${esc(K.cur())}` : `${n0(c.cost10)} ${esc(K.cur())}`;
    shell("", `<div class="gcban"><div class="gcbt"><h3>Vòng quay nhân vật</h3><p>${n0(ME.total)} nhân vật đang chờ. Bạn đã có <b>${n0(ME.owned)}</b> (${ME.total ? Math.round(ME.owned / ME.total * 100) : 0}%).</p>
<p class="gcpity">Còn <b>${n0(pityLeft)}</b> lượt chắc chắn ra ${esc(rn(5))}${c.ten_sr ? `, quay 10 lượt luôn có ít nhất một ${esc(rn(3))}` : ""}.</p></div>
<div class="gcbtn"><button type="button" class="btn gcgo" data-n="1"><b>Quay 1</b><small>${price1}</small></button><button type="button" class="btn pri gcgo" data-n="10"><b>Quay 10</b><small>${price10}</small></button></div>
${free > 0 ? `<p class="gcfree">Bạn có <b>${n0(free)}</b> lượt miễn phí, được dùng trước.</p>` : ""}</div>
<div class="gcread">${ME.read_avail > 0 ? `<span>Bạn đọc đủ chương để nhận <b>${n0(ME.read_avail)}</b> lượt quay miễn phí.</span><button type="button" class="btn sm pri" id="gc_claim">Nhận ${n0(ME.read_avail)} lượt</button>` : `<span>Đọc thêm <b>${n0(ME.read_left)}</b> chương để được 1 lượt quay miễn phí (tối đa ${n0(c.read_max_day)} lượt mỗi ngày). Mỗi ngày đăng nhập cũng được ${n0(c.daily_free)} lượt.</span>`}</div>
<details class="gcrate"><summary>Tỉ lệ và luật quay</summary><ul>${RN.map((_, i) => `<li><em class="gcr r${i + 1}">${esc(rn(i + 1))}</em> ${(+c.rates[i] / tot * 100).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%</li>`).join("")}</ul>
<p>Trùng nhân vật đã có thì nhân vật đó lên thêm một sao, tối đa ${n0(c.max_stars)} sao. Đủ sao rồi mà trùng nữa thì được hoàn ${esc(K.cur())}: ${RN.map((_, i) => `${esc(rn(i + 1))} ${n0((c.refund || [])[i])}`).join(", ")}.</p>
<p>Điểm bộ sưu tập: mỗi nhân vật tính điểm theo độ hiếm (${RN.map((_, i) => `${esc(rn(i + 1))} ${n0((c.points || [])[i])}`).join(", ")}) nhân số sao.</p></details>`);
    app.querySelectorAll(".gcgo").forEach(b => b.onclick = () => roll(+b.dataset.n));
    const cl = $("#gc_claim"); if (cl) cl.onclick = async () => { cl.disabled = true; try { ME = await rpc("gc_claim"); K.toast(`Đã nhận ${ME.claimed} lượt quay miễn phí`); pRoll() } catch (e) { K.toast(err(e)); cl.disabled = false } };
  }

  let busy = false;
  async function roll(n) {
    if (busy) return; busy = true; app.querySelectorAll(".gcgo").forEach(b => b.disabled = true);
    let R; try { R = await rpc("gc_roll", { n, use_free: true }) } catch (e) { busy = false; app.querySelectorAll(".gcgo").forEach(b => b.disabled = false); K.toast(err(e)); return }
    ME = R; COL = null; K.refresh && K.refresh();
    busy = false; show(R, n);
  }

  /* Màn mở thẻ: chớp sáng theo độ hiếm cao nhất rồi lật từng thẻ */
  function show(R, n) {
    const G = R.got || [], top = Math.max(...G.map(x => x.r)), nw = G.filter(x => x.new).length, up = G.filter(x => !x.new && !x.refund).length;
    const d = document.createElement("div"); d.className = "gcov t" + top; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Kết quả quay");
    d.innerHTML = `<div class="gcfl" aria-hidden="true"></div><div class="gcres${G.length > 1 ? " ten" : ""}">${G.map((c, i) => `<div class="gcw" style="--i:${i}">${card(c)}${c.new ? '<b class="gcnew">Mới</b>' : c.refund ? `<b class="gcref">+${n0(c.refund)}</b>` : '<b class="gcup">+1 sao</b>'}</div>`).join("")}</div>
<div class="gcsum"><p>${nw ? `<b>${nw}</b> nhân vật mới` : "Không có nhân vật mới"}${up ? `, ${up} nhân vật lên sao` : ""}${R.refund ? `, hoàn ${n0(R.refund)} ${esc(K.cur())}` : ""}.</p>
<div class="acts"><button type="button" class="btn" data-x>Đóng</button><button type="button" class="btn pri" data-again>Quay tiếp ${n}</button></div><button type="button" class="gcskip" data-skip>Xem hết ngay</button></div>`;
    document.body.append(d); document.body.classList.add("gcopen");
    const fin = () => { d.classList.add("done") };
    if (RM.matches) fin(); else { requestAnimationFrame(() => d.classList.add("go")); setTimeout(fin, 900 + G.length * 160) }
    const close = () => { d.remove(); document.body.classList.remove("gcopen"); document.removeEventListener("keydown", key); if (location.hash.startsWith("#suu-tam")) pRoll() };
    const key = e => { if (e.key === "Escape") close() };
    document.addEventListener("keydown", key);
    d.onclick = e => { if (e.target.closest("[data-x]")) close(); else if (e.target.closest("[data-skip]")) fin(); else if (e.target.closest("[data-again]")) { close(); roll(n) } else { const c = e.target.closest("[data-gc]"); if (c && d.classList.contains("done")) detail(G.find(x => String(x.id) === c.dataset.gc)) } };
    setTimeout(() => d.querySelector("[data-x]")?.focus(), 50);
  }

  /* ---------- Bộ sưu tập ---------- */
  async function pCol() {
    shell("bo-suu-tap", '<p class="empty">Đang tải...</p>');
    try { const [c, cat] = await Promise.all([COL ? Promise.resolve(COL) : rpc("gc_collection", { uid: null }), CAT ? Promise.resolve(CAT) : rpc("gc_catalog")]); COL = c; CAT = cat } catch (e) { $("#gcb").innerHTML = `<p class="empty">${esc(err(e))}</p>`; return }
    const own = new Map((COL.mine || []).map(x => [x.id, x]));
    const ser = [...new Set(CAT.map(x => x.series).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
    $("#gcb").innerHTML = `<div class="gcf"><div class="utabs" role="tablist" aria-label="Lọc">${[["", "Tất cả"], ["f", "Waifu"], ["m", "Husbando"]].map(([k, l]) => `<button type="button" role="tab" data-fg="${k}"${F.g === k ? ' class="on"' : ""}>${l}</button>`).join("")}</div>
<select id="gc_r" aria-label="Độ hiếm"><option value="0">Mọi độ hiếm</option>${RN.map((_, i) => `<option value="${i + 1}"${F.r === i + 1 ? " selected" : ""}>${esc(rn(i + 1))}</option>`).join("")}</select>
<select id="gc_s" aria-label="Bộ truyện"><option value="">Mọi bộ</option>${ser.map(s => `<option${F.s === s ? " selected" : ""}>${esc(s)}</option>`).join("")}</select>
<input type="search" id="gc_q" placeholder="Tìm tên nhân vật" value="${esc(F.q)}" aria-label="Tìm tên nhân vật">
<label class="ck"><input type="checkbox" id="gc_all"${F.all ? " checked" : ""}> Hiện cả nhân vật chưa có</label></div><p class="gcct" id="gc_ct"></p><div class="gcg" id="gc_g"></div>`;
    const draw = () => {
      const q = F.q.trim().toLowerCase();
      let L = (F.all ? CAT.map(x => own.get(x.id) || { ...x, lock: true }) : [...own.values()]).filter(x => (!F.g || x.g === F.g) && (!F.r || x.r === F.r) && (!F.s || x.series === F.s) && (!q || (x.name + " " + (x.alt || "") + " " + x.series).toLowerCase().includes(q)));
      L.sort((a, b) => (!!a.lock - !!b.lock) || b.r - a.r || (b.stars || 0) - (a.stars || 0) || a.name.localeCompare(b.name, "vi"));
      const have = CAT.filter(x => (!F.g || x.g === F.g) && (!F.s || x.series === F.s) && own.has(x.id)).length, all = CAT.filter(x => (!F.g || x.g === F.g) && (!F.s || x.series === F.s)).length;
      $("#gc_ct").textContent = `Đã có ${n0(have)} trên ${n0(all)} nhân vật${F.s ? " của " + F.s : ""}.`;
      $("#gc_g").innerHTML = L.length ? L.slice(0, 600).map(x => card(x, { lock: x.lock, fav: x.id === COL.fav })).join("") : `<p class="empty">${own.size ? "Không có nhân vật nào khớp." : 'Bạn chưa có nhân vật nào. Qua mục <a href="#suu-tam">Quay</a> để bắt đầu.'}</p>`;
    };
    $("#gcb").querySelector(".utabs").onclick = e => { const b = e.target.closest("[data-fg]"); if (!b) return; F.g = b.dataset.fg; $("#gcb").querySelectorAll("[data-fg]").forEach(x => x.classList.toggle("on", x === b)); draw() };
    $("#gc_r").onchange = e => { F.r = +e.target.value; draw() }; $("#gc_s").onchange = e => { F.s = e.target.value; draw() };
    $("#gc_q").oninput = e => { F.q = e.target.value; draw() }; $("#gc_all").onchange = e => { F.all = e.target.checked; draw() };
    $("#gc_g").onclick = e => { const c = e.target.closest("[data-gc]"); if (!c) return; const id = +c.dataset.gc; detail(own.get(id) || { ...CAT.find(x => x.id === id), lock: true }) };
    draw();
  }

  function detail(c) {
    if (!c) return; const mine = c.stars && !c.lock, fav = COL && COL.fav === c.id, s = c.slug && window.DATA ? [...(DATA.novels || []), ...(DATA.manga || [])].find(x => x.slug === c.slug) : null;
    const d = document.createElement("div"); d.className = "gcov gcdt done"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", c.name);
    d.innerHTML = `<div class="gcdb r${c.r}"><div class="gcdi${c.lock ? " lock" : ""}">${okImg(c.img) ? `<img src="${esc(c.img)}" alt="${esc(c.name)}" referrerpolicy="no-referrer">` : ""}</div><div class="gcdx"><em class="gcr r${c.r}">${esc(rn(c.r))}</em><h3>${esc(c.name)}</h3>${c.alt ? `<p class="mu">${esc(c.alt)}</p>` : ""}<p>${s ? `<a href="#${(DATA.manga || []).includes(s) ? "manga" : "novel"}/${esc(s.slug)}">${esc(c.series)}</a>` : esc(c.series || "")}</p><p class="mu">${esc(GN[c.g] || "")}</p>
${mine ? `${stars(c.stars)}<p class="mu">Đã nhận ${n0(c.copies)} lần${c.at ? `, lần đầu ngày ${new Date(c.at).toLocaleDateString("vi-VN")}` : ""}.</p>${(c.imgs || []).length > 1 ? `<p class="gcpk-l">Chọn ảnh hiển thị <small class="mu">(${n0(c.imgs.length)} ảnh)</small></p><div class="gcpk">${c.imgs.map((u, i) => okImg(u) ? `<button type="button" data-pic="${i}"${(c.pic || 0) === i ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'} aria-label="Ảnh ${i + 1}"><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>` : "").join("")}</div>` : ""}<button type="button" class="btn${fav ? "" : " pri"}" data-fv>${fav ? "Bỏ khỏi hồ sơ" : "Đặt làm nhân vật yêu thích"}</button><p class="mu gcfvh">Nhân vật yêu thích hiện trên hồ sơ của bạn và ở bảng xếp hạng.</p>` : c.lock ? '<p class="mu">Bạn chưa có nhân vật này. Quay để có cơ hội nhận.</p>' : ""}
<button type="button" class="btn gcdc" data-x>Đóng</button></div></div>`;
    document.body.append(d);
    const close = () => { d.remove(); document.removeEventListener("keydown", key); if (d.dataset.ch && location.hash.startsWith("#suu-tam/bo-suu-tap")) pCol() }, key = e => { if (e.key === "Escape") close() };
    document.addEventListener("keydown", key);
    d.onclick = async e => { if (e.target === d || e.target.closest("[data-x]")) return close(); const pk = e.target.closest("[data-pic]"); if (pk) { const i = +pk.dataset.pic; if (i === (c.pic || 0)) return; d.querySelectorAll("[data-pic]").forEach(x => x.disabled = true); try { await rpc("gc_set_pic", { cid: c.id, i }); c.pic = i; c.img = c.imgs[i]; const im = d.querySelector(".gcdi img"); if (im) im.src = c.img; d.querySelectorAll("[data-pic]").forEach(x => { const on = +x.dataset.pic === i; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on) }); if (fav && ME && ME.fav) ME.fav.img = c.img; d.dataset.ch = "1"; K.toast("Đã đổi ảnh của " + c.name) } catch (x) { K.toast(err(x)) } d.querySelectorAll("[data-pic]").forEach(x => x.disabled = false); return } const b = e.target.closest("[data-fv]"); if (!b) return; b.disabled = true; try { ME = await rpc("gc_set_fav", { cid: fav ? null : c.id }); if (COL) COL.fav = fav ? null : c.id; K.toast(fav ? "Đã bỏ nhân vật yêu thích" : `Đã đặt ${c.name} lên hồ sơ`); close(); if (location.hash.startsWith("#suu-tam/bo-suu-tap")) pCol() } catch (x) { K.toast(err(x)); b.disabled = false } };
    setTimeout(() => d.querySelector("[data-x]").focus(), 30);
  }

  /* ---------- Xếp hạng ---------- */
  async function pBoard() {
    shell("xep-hang", '<p class="empty">Đang tải...</p>');
    let L; try { L = await rpc("gc_board", { lim: 50 }) } catch (e) { $("#gcb").innerHTML = `<p class="empty">${esc(err(e))}</p>`; return }
    const uid = K.me() && K.me().id;
    $("#gcb").innerHTML = L.length ? `<ol class="gclb">${L.map((x, i) => `<li${x.id === uid ? ' class="me"' : ""}><span class="gcrk">${i + 1}</span><span class="gcav">${okImg(x.avatar) ? `<img src="${esc(x.avatar)}" alt="" referrerpolicy="no-referrer">` : esc([...(x.name || "?")][0])}</span><a class="gcnm" href="#tg/${esc(x.id)}">${esc(x.name || "Ẩn danh")}</a>${x.fav ? `<span class="gcfm r${x.fav.r}" title="${esc(x.fav.name)}">${okImg(x.fav.img) ? `<img src="${esc(x.fav.img)}" alt="" referrerpolicy="no-referrer">` : ""}</span>` : '<span class="gcfm"></span>'}<span class="gcsc"><b>${n0(x.score)}</b><small>${n0(x.owned)} nhân vật</small></span></li>`).join("")}</ol>` : '<p class="empty">Chưa có ai sưu tầm. Bạn sẽ là người đầu tiên!</p>';
  }

  /* ---------- Vào trang ---------- */
  async function page(b, kit) {
    K = kit;
    if (!K.me()) { app.innerHTML = K.nav("suu-tam") + K.gate(); return }
    app.innerHTML = K.nav("suu-tam") + '<section class="sec"><p class="empty">Đang tải...</p></section>';
    try { ME = await rpc("gc_me") } catch (e) { app.innerHTML = K.nav("suu-tam") + `<section class="sec"><p class="empty">${esc(err(e))}</p></section>`; return }
    if (b === "bo-suu-tap") return pCol(); if (b === "xep-hang") return pBoard(); return pRoll();
  }

  /* Thẻ nhân vật yêu thích trên trang hồ sơ */
  async function profileCard(uid, box, kit) {
    if (!box) return; K = K || kit;
    let P; try { P = await kit.rpc("gc_public", { ids: [uid] }) } catch (e) { return }
    const x = P && P[uid]; if (!x || (!x.fav && !x.owned)) return;
    const el = document.createElement("div"); el.className = "tgcard gcpf";
    el.innerHTML = `<h2>Sưu tầm <small>${n0(x.owned)} nhân vật, ${n0(x.score)} điểm</small></h2>${x.fav ? `<div class="gcpfx">${card(x.fav, { fav: true })}<p class="mu">Nhân vật yêu thích</p></div>` : ""}`;
    box.append(el);
  }

  const css = document.createElement("style");
  css.textContent = `
.gcp,.gcov,.gcpf{--r1:#8e95a3;--r2:#3d8bff;--r3:#a74dff;--r4:#ffae1a;--r5:#ff3df2}
.gcbal{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:var(--s1);font-size:.9rem}.gcbal .kst{width:18px;height:18px}
.gctb{margin:4px 0 18px}
.gcban{position:relative;overflow:hidden;border-radius:18px;padding:26px 24px;color:#fff;background:radial-gradient(120% 140% at 85% 0%,#ff3df255,transparent 55%),radial-gradient(90% 120% at 0% 100%,#3d8bff55,transparent 60%),linear-gradient(135deg,#1b1233,#2a0f3d 55%,#120c22);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:18px 26px;align-items:center}
.gcban h3{margin:0 0 6px;font-size:1.5rem}.gcban p{margin:0 0 4px;color:#e9e3ff}.gcpity{font-size:.9rem;opacity:.9}.gcfree{grid-column:1/-1;font-size:.9rem;margin:0!important}
.gcbtn{display:flex;gap:10px;flex-wrap:wrap}.gcgo{flex-direction:column;align-items:center;gap:2px;min-width:150px;padding:12px 18px;margin:0}.gcgo b{font-size:1.05rem}.gcgo small{font-size:.78rem;opacity:.85;font-weight:500}
.gcgo:not(.pri){background:#ffffff1f;color:#fff;border-color:#ffffff40}.gcgo:not(.pri):hover{background:#ffffff33}
.gcread{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:14px 0;padding:12px 16px;border-radius:12px;background:var(--s1);font-size:.92rem}.gcread .btn{margin:0}
.gcrate{margin-top:6px;font-size:.9rem}.gcrate summary{cursor:pointer;font-weight:600}.gcrate ul{list-style:none;padding:0;margin:10px 0;display:flex;flex-wrap:wrap;gap:8px 18px}
.gcr{display:inline-block;font-style:normal;font-weight:800;font-size:.72rem;letter-spacing:.04em;padding:2px 7px;border-radius:6px;color:#fff;background:var(--r1)}
.gcr.r2,.r2>.gcim .gcr{background:var(--r2)}.gcr.r3,.r3>.gcim .gcr{background:var(--r3)}.gcr.r4,.r4>.gcim .gcr{background:var(--r4);color:#2a1800}.gcr.r5,.r5>.gcim .gcr{background:linear-gradient(90deg,#ff3df2,#ffd84d,#4dfff3,#a74dff)}
.gcf{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:6px}.gcf select,.gcf input[type=search]{width:auto;min-width:0;flex:0 1 200px;margin:0}.gcf .utabs{margin:0}.gcf .ck{margin:0}
.gcct{font-size:.88rem;color:var(--mu);margin:4px 0 12px}
.gcg{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:14px}
.gcc{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:3px;min-width:0;--rc:var(--r1)}
.gcc.r2{--rc:var(--r2)}.gcc.r3{--rc:var(--r3)}.gcc.r4{--rc:var(--r4)}.gcc.r5{--rc:#ff3df2}
.gcim{position:relative;display:block;aspect-ratio:3/4;border-radius:12px;overflow:hidden;background:var(--s2);box-shadow:0 0 0 2px var(--rc)}
.gcc.r4 .gcim{box-shadow:0 0 0 2px var(--rc),0 6px 18px -6px var(--rc)}
.gcc.r5 .gcim{box-shadow:0 0 0 2px transparent,0 8px 22px -6px #ff3df2;background:conic-gradient(from var(--gca,0deg),#ff3df2,#ffd84d,#4dfff3,#a74dff,#ff3df2) border-box;padding:2px}
.gcc.r5 .gcim img{border-radius:10px}
.gcim img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .25s}.gcc:hover .gcim img{transform:scale(1.04)}
.gcim .gcr{position:absolute;left:6px;top:6px}.gcfv{position:absolute;right:6px;top:4px;font-style:normal;color:#ff4d8d;font-size:1.1rem;text-shadow:0 1px 3px #0008}
.gcn{font-weight:700;font-size:.88rem;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gcse{font-size:.75rem;color:var(--mu);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gcs{color:#ffb020;font-size:.78rem;letter-spacing:1px}
.gcc.lock .gcim img{filter:grayscale(1) brightness(.35)}.gcc.lock .gcn{color:var(--mu)}
.gclk{position:absolute;inset:0;display:grid;place-items:center}.gclk svg{width:30px;height:30px;fill:none;stroke:#fff;stroke-width:2;opacity:.8}
.gcc:focus-visible .gcim{outline:3px solid var(--ac);outline-offset:2px}
body.gcopen{overflow:hidden}
.gcov{position:fixed;inset:0;z-index:300;background:#07040fe8;display:flex;flex-direction:column;align-items:center;justify-content:center;justify-content:safe center;gap:18px;padding:20px;overflow:auto}
.gcfl{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 45%,var(--fc,#fff) 0,transparent 60%)}
.gcov.t3{--fc:#a74dff}.gcov.t4{--fc:#ffae1a}.gcov.t5{--fc:#ff3df2}.gcov.t1,.gcov.t2{--fc:#6aa8ff}
.gcov.go .gcfl{animation:gcfl 1s ease-out forwards}
@keyframes gcfl{0%{opacity:0;transform:scale(.3)}35%{opacity:1}100%{opacity:0;transform:scale(1.6)}}
.gcres{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,190px));justify-content:center;gap:16px;width:min(1100px,100%)}
.gcres.ten{grid-template-columns:repeat(5,minmax(0,150px))}
.gcw{position:relative;opacity:0;transform:translateY(18px) rotateY(80deg)}
.gcov.go .gcw{animation:gcin .45s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(.75s + var(--i) * .16s)}
.gcov.done .gcw{opacity:1;transform:none;animation:none}
@keyframes gcin{to{opacity:1;transform:none}}
.gcw .gcn{color:#fff}.gcw .gcse{color:#cfc8e8}
.gcw>b{position:absolute;right:-6px;top:-8px;font-size:.72rem;padding:3px 8px;border-radius:999px;color:#fff}
.gcnew{background:#ff2b6a}.gcup{background:#3d8bff}.gcref{background:#1f9d55}
.gcsum{position:relative;text-align:center;color:#fff}.gcsum p{margin:0 0 12px}.gcsum .acts{justify-content:center;margin:0}
.gcskip{all:unset;cursor:pointer;margin-top:10px;font-size:.85rem;color:#cfc8e8;text-decoration:underline}.gcov.done .gcskip{visibility:hidden}
.gcov:not(.done) .gcsum .acts{visibility:hidden}
.gcdt{background:#07040fcc}
.gcdb{display:grid;grid-template-columns:minmax(0,300px) minmax(0,320px);gap:22px;background:var(--bg);color:var(--tx);border-radius:18px;padding:22px;max-width:100%}
.gcdi{border-radius:14px;overflow:hidden;aspect-ratio:3/4;background:var(--s2)}.gcdi img{width:100%;height:100%;object-fit:cover;display:block}.gcdi.lock img{filter:grayscale(1) brightness(.4)}
.gcpk-l{margin-top:12px!important;font-size:.86rem;font-weight:600}.gcpk{display:flex;gap:6px;overflow-x:auto;padding:4px 2px 6px;max-width:320px}.gcpk button{flex:0 0 48px;height:64px;padding:0;border:2px solid transparent;border-radius:8px;overflow:hidden;background:var(--s2);cursor:pointer}.gcpk button.on{border-color:var(--ac,#c0f)}.gcpk button:focus-visible{outline:2px solid var(--ac,#c0f);outline-offset:2px}.gcpk img{width:100%;height:100%;object-fit:cover;display:block}
.gcdx h3{margin:8px 0 2px;font-size:1.4rem}.gcdx p{margin:4px 0}.gcdx .btn{margin:12px 8px 0 0}.gcfvh{font-size:.82rem}
.gclb{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px}
.gclb li{display:grid;grid-template-columns:34px 40px minmax(0,1fr) 44px auto;align-items:center;gap:12px;padding:8px 12px;border-radius:12px;background:var(--s1)}
.gclb li.me{box-shadow:inset 0 0 0 2px var(--ac)}.gcrk{font-weight:800;text-align:center;color:var(--mu)}.gclb li:nth-child(-n+3) .gcrk{color:#ffb020;font-size:1.1rem}
.gcav{width:40px;height:40px;border-radius:50%;overflow:hidden;background:var(--s2);display:grid;place-items:center;font-weight:700}.gcav img{width:100%;height:100%;object-fit:cover}
.gcnm{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tx)}
.gcfm{width:44px;height:58px;border-radius:8px;overflow:hidden;background:var(--s2)}.gcfm img{width:100%;height:100%;object-fit:cover}.gcfm.r5{box-shadow:0 0 0 2px #ff3df2}.gcfm.r4{box-shadow:0 0 0 2px #ffae1a}
.gcsc{text-align:right;display:flex;flex-direction:column}.gcsc small{color:var(--mu);font-size:.75rem}
.gcpf h2 small{font-weight:500;color:var(--mu);font-size:.8rem;margin-left:6px}.gcpfx{display:flex;align-items:flex-end;gap:12px}.gcpfx .gcc{width:130px}
@media(max-width:760px){.gcov{justify-content:flex-start;padding:16px 12px calc(16px + env(safe-area-inset-bottom))}.gcban{grid-template-columns:1fr;padding:20px}.gcbtn .gcgo{flex:1 1 0;min-width:0}.gcres.ten{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 8px}.gcres.ten .gcse,.gcres.ten .gcs{display:none}.gcres.ten .gcn{font-size:.72rem}.gcres.ten .gcw>b{font-size:.6rem;padding:2px 5px;right:-3px;top:-6px}.gcres{grid-template-columns:repeat(auto-fit,minmax(110px,150px))}
 .gcg{grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}.gcdb{grid-template-columns:1fr;padding:16px}.gcdi{max-height:44vh;aspect-ratio:auto}.gclb li{grid-template-columns:26px 34px minmax(0,1fr) 36px auto;gap:8px}.gcfm{width:36px;height:48px}.gcav{width:34px;height:34px}
 .gcf select,.gcf input[type=search]{flex:1 1 140px}}
@media(prefers-reduced-motion:reduce){.gcov.go .gcfl,.gcov.go .gcw{animation:none}.gcw{opacity:1;transform:none}.gcim img{transition:none}}
`;
  document.head.append(css);
  window.KGC = { page, profileCard };
})();
