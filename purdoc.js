// 採購合約共用：合約版面、付款明細、簽名板、PDF（purchase.html 與 pursign.html 共用）
(function () {
  'use strict';
  const css = `
.pdoc{width:210mm;height:297mm;padding:8mm 10mm 7mm;background:#fff;position:relative;font-size:8.4pt;line-height:1.4;overflow:hidden;color:#161616;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;transform-origin:top left;box-sizing:border-box}
.pdoc *{box-sizing:border-box}
.pdoc h1{font-size:18pt;letter-spacing:.35em;text-align:center;margin:0 0 1mm}
.pdoc .sub{display:flex;justify-content:space-between;font-size:9.2pt;margin-bottom:1.3mm}
.pdoc .parties{border:1px solid #2b2b2b;padding:1.1mm 2mm;margin-bottom:1.1mm}
.pdoc .sec{font-weight:700;font-size:9pt;margin:1.2mm 0 .35mm}
.pdoc .box{border:1px solid #2b2b2b}
.pdoc .r{padding:.5mm 2mm;border-top:1px solid #2b2b2b}
.pdoc .box>.r:first-child{border-top:0}
.pdoc table.g{width:100%;border-collapse:collapse}
.pdoc table.g td,.pdoc table.g th{border:1px solid #2b2b2b;padding:.45mm 1.4mm;text-align:left}
.pdoc table.g td.h,.pdoc table.g th{background:rgba(120,105,80,.09);font-weight:500;white-space:nowrap;width:1%}
.pdoc .v{font-weight:500;border-bottom:1px solid #777;padding:0 .3em;white-space:nowrap}
.pdoc .v.blank{display:inline-block;min-width:3.2em}
.pdoc .v.todo{color:#888;font-weight:400}
.pdoc .big{font-weight:700}
.pdoc .cl{margin:.35mm 0;font-size:8.3pt}
.pdoc .ck{display:inline-block;width:1em;height:1em;border:1px solid #222;vertical-align:-.15em;margin:0 .2em 0 .45em;position:relative}
.pdoc .ck.on::after{content:"";position:absolute;left:.3em;top:.02em;width:.3em;height:.6em;border:solid #000;border-width:0 .15em .15em 0;transform:rotate(45deg)}
.pdoc .km{display:flex;align-items:flex-end;gap:1mm;justify-content:space-between}.pdoc .km .kt{white-space:nowrap;letter-spacing:-.02em}.pdoc .km .v{padding:0 .12em}.pdoc .km .ks{flex:none;display:flex;flex-direction:column;align-items:flex-start}
.pdoc .sig2{display:inline-block;width:26mm;height:9mm;border-bottom:1px solid #777;position:relative}
.pdoc .sig2 img{position:absolute;left:0;bottom:0;max-width:100%;max-height:100%}
.pdoc .sign{display:grid;grid-template-columns:1fr 1fr;border:1px solid #2b2b2b;margin-top:1.4mm}
.pdoc .sign>div{padding:1.3mm 2mm}.pdoc .sign>div+div{border-left:1px solid #2b2b2b}
.pdoc .sign p{margin:.35mm 0}
.pdoc .stamp{display:flex;gap:2mm;margin-top:1mm}
.pdoc .stamp i{border:1px dashed #999;height:18mm;flex:1;font-style:normal;font-size:7pt;color:#999;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}
.pdoc .stamp i.s{flex:none;width:18mm}
.pdoc .stamp i.has{border-color:transparent}
.pdoc .stamp img{max-width:100%;max-height:100%;object-fit:contain}
.pdoc .when{font-size:6.8pt;color:#555}.pdoc .km .when{font-size:6pt}
.pdoc .foot{position:absolute;left:10mm;right:10mm;bottom:4mm;display:flex;justify-content:space-between;font-size:7pt;color:#666;border-top:1px solid #ccc;padding-top:.6mm}
.pdoc table.pm td,.pdoc table.pm th{font-size:8.2pt;padding:.9mm 1.4mm}
.pdoc table.pm td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.pdoc .signoff{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #2b2b2b;margin-top:3mm}
.pdoc .signoff div{border-left:1px solid #2b2b2b;padding:1mm 2mm;min-height:16mm}.pdoc .signoff div:first-child{border-left:0}
.pdoc .signoff b{display:block;font-size:7.5pt;color:#555;font-weight:500}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const N = x => Number(String(x == null ? '' : x).replace(/[,\s]/g, '')) || 0;
  const money = n => Number(n || 0).toLocaleString('en-US');
  function cnAmount(n) {
    if (n == null || isNaN(n)) return ''; if (n === 0) return '零元整';
    const D = '零壹貳參肆伍陸柒捌玖', U = ['', '拾', '佰', '仟'], B = ['', '萬', '億'];
    const grp = x => { let r = '', z = false; const s = String(x).padStart(4, '0'); for (let k = 0; k < 4; k++) { const c = +s[k]; if (c === 0) z = true; else { if (z && r) r += '零'; z = false; r += D[c] + U[3 - k]; } } return r; };
    const parts = []; let t = n; while (t > 0) { parts.unshift(t % 10000); t = Math.floor(t / 10000); }
    let out = '', needZ = false; parts.forEach((g, i) => { const bi = parts.length - 1 - i; if (g === 0) { needZ = true; return; } if (out && (needZ || g < 1000)) out += '零'; out += grp(g) + B[bi]; needZ = false; });
    return out + '元整';
  }
  const iso = s => { const m = String(s || '').match(/^(\d{4})[-\/](\d{2})[-\/](\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const mfg = s => { const m = String(s || '').trim().match(/^(\d{4})[.\/\-年](\d{1,2})/); return m && +m[2] >= 1 && +m[2] <= 12 ? { y: +m[1], m: +m[2] } : null; };
  const rocTxt = d => d ? `${d.getFullYear() - 1911} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日` : '';
  const V = (s, cls) => `<span class="v ${cls || ''}${s === '' || s == null ? ' blank' : ''}">${esc(s)}</span>`;
  const T = s => `<span class="v todo">${esc(s || '（交車時填寫）')}</span>`;
  const CK = on => `<span class="ck${on ? ' on' : ''}"></span>`;
  function parts(d) {
    const P = []; if (d.pt_hood) P.push('引擎蓋'); if (d.pt_roof) P.push('車頂'); if (d.pt_door) P.push('車門（' + (d.doorPos || '') + '）');
    if (d.pt_ff) P.push('前葉子板' + (d.ffPos ? '（' + d.ffPos + '）' : '')); if (d.pt_rf) P.push('後葉子板' + (d.rfPos ? '（' + d.rfPos + '）' : ''));
    if (d.pt_trunk) P.push('後廂蓋／行李箱蓋／尾門'); if (d.pt_other) P.push(d.otherPart || ''); return P;
  }
  // 合約一頁。d＝表單欄位；o＝{company, no, staffName, sigs:{s1,s1seal,s2}, s1At, s2At, s2:{handover,mileage}, seals:{big,small}, copy}
  function page(d, o) {
    o = o || {}; const c = o.company || {}, corp = d.sellerType === '公司', one = d.payMode === 'one';
    const price = N(d.price), dep = one ? 0 : N(d.deposit), bal = price - dep;
    const sd = iso(d.signDate), dd = iso(d.depDate), bd = iso(d.balDue), db = iso(d.deliverBy), mf = mfg(d.mfg);
    const swap = d.balMethod === '抵付車款', yes = d.panel === '是', P = parts(d), loan = d.loan === '有';
    const cnt = k => d[k + 'Count'] === '' || d[k + 'Count'] == null ? '' : String(N(d[k + 'Count']));
    const amt = k => N(d[k + 'Amt']) ? money(N(d[k + 'Amt'])) : '—';
    const s2 = o.s2 || null, ho = s2 && String(s2.handover || '').match(/^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2})/);
    const sg = o.sigs || {}, img = u => u ? `<img src="${u}" alt="">` : '';
    const who = x => x === '甲' ? '甲方' : x === '乙' ? '乙方' : (x || '');
    return `<section class="pdoc">
  <h1>汽車買賣合約書</h1>
  <div class="sub"><span>（採購・線上簽署）</span><b>簽約日期：中華民國 ${V(sd ? sd.getFullYear() - 1911 : '')} 年 ${V(sd ? sd.getMonth() + 1 : '')} 月 ${V(sd ? sd.getDate() : '')} 日</b><span>合約編號 ${V(o.no || '（鎖定後產生）')}</span></div>
  <div class="parties">立合約人　賣方：${V(d.sellerName || '')}（以下簡稱甲方）　買方：${V(c.name || '')}（以下簡稱乙方）<br>茲經雙方同意，共立買賣合約如下：</div>
  <div class="sec">第一條：標的物（依行照記載）</div>
  <table class="g">
    <tr><td class="h">廠　牌</td><td>${esc(d.brand)}</td><td class="h">型　式</td><td>${esc(d.model)}</td><td class="h">出廠年月</td><td>${mf ? mf.y + ' 年 ' + mf.m + ' 月' : ''}</td></tr>
    <tr><td class="h">牌照號碼</td><td>${esc(String(d.plate || '').toUpperCase())}</td><td class="h">車身號碼</td><td>${esc(String(d.vin || '').toUpperCase())}</td><td class="h">引擎號碼</td><td>${d.engineNone ? '（行照未記載）' : esc(String(d.engineNo || '').toUpperCase())}</td></tr>
    <tr><td class="h">牌照種類</td><td>${esc(d.plateKind)}</td><td class="h">排氣量</td><td>${d.cc ? esc(d.cc) + ' cc' : ''}</td><td class="h">參考里程</td><td>${d.refMileage ? esc(d.refMileage) + ' 公里（以接管時為準）' : ''}</td></tr>
  </table>
  <div class="sec">第二條：價金及付款</div>
  <div class="box">
    <div class="r">一、成交總價：新臺幣 ${V(price ? cnAmount(price) : '', 'big')}（NT$${price ? money(price) : '　　　'}）</div>
    <div class="r">二、定　　金：新臺幣 ${V(cnAmount(dep), 'big')}（NT$${money(dep)}）付款方式${CK(!one && d.depMethod === '現金')}現金${CK(!one && d.depMethod === '匯款')}匯款　收受日：${V(one ? '—' : (dd ? `${dd.getFullYear() - 1911}/${dd.getMonth() + 1}/${dd.getDate()}` : ''))}</div>
    <div class="r">三、尾　　款：新臺幣 ${V(price ? cnAmount(bal) : '', 'big')}（NT$${price ? money(bal) : '　　'}）付款方式${CK(d.balMethod === '現金')}現金${CK(d.balMethod === '匯款')}匯款${CK(swap)}抵付車款，應於中華民國 ${V(bd ? rocTxt(bd) : '')} 前付清。${loan ? '尾款應先扣除第八條之代償金額。' : ''}
      <br><span style="font-size:7.8pt;color:#444">款項匯入甲方本人帳戶；如需匯入他人帳戶，甲方應另簽第三人支付授權書。各筆款項詳附件付款明細。</span></div>
    ${swap ? `<div class="r">四、本車款用以抵付甲方向乙方購買車輛之車款。若甲方未成立購車合約，本車款改以匯款或現金支付。</div>` : ''}
  </div>
  <div class="sec">第三條：證件及鑰匙</div>
  <div class="box"><div class="r">甲方應交付：出廠證明 ${V(cnt('fc'))} 本、海關完稅證明 ${V(cnt('tax'))} 本、備份鑰匙 ${V(cnt('key'))} 支。交車時如有短少，甲方同意每短少一項依下列金額自尾款扣除：備份鑰匙每支新臺幣 ${V(amt('key'))} 元、出廠證明新臺幣 ${V(amt('fc'))} 元、海關完稅證明新臺幣 ${V(amt('tax'))} 元。</div></div>
  <div class="sec">第四條：交車、接管及里程保證</div>
  <p class="cl">一、甲方應於中華民國 ${V(db ? rocTxt(db) : '')} 前，帶齊證件連同本車交付乙方，交車時車況應與議價時相同。乙方發現議價時所無之碰撞損傷、零件故障、證件不齊，或引擎、變速系統故障時，得要求退車或重新議價，甲方不得異議。</p>
  <div class="cl km"><div class="kt">二、乙方於中華民國 ${ho ? V(+ho[1] - 1911) : T('　')} 年 ${ho ? V(+ho[2]) : T('　')} 月 ${ho ? V(+ho[3]) : T('　')} 日 ${ho ? V(ho[4]) : T('　')} 時 ${ho ? V(ho[5]) : T('　')} 分接管本車及配件、附件，里程表數 ${s2 && s2.mileage ? V(money(s2.mileage), 'big') : T('　　　　')} 公里，甲方確認簽名：</div><div class="ks"><span class="sig2">${img(sg.s2)}</span>${o.s2At ? `<span class="when">${esc(o.s2At)}</span>` : ''}</div></div>
  <p class="cl"><b>甲方保證上述里程為本車實際行駛里程，未經調整、竄改或更換儀表；如有不實，乙方得逕行解除契約退車，甲方應返還全部已收款項並賠償乙方所受損害，並自負民事及刑事責任，雙方不另行議價。</b></p>
  <div class="sec">第五條：鈑件及第三方鑑定</div>
  <div class="box"><div class="r">本車是否曾更換鈑件：${CK(d.panel === '否')}否${CK(yes)}是${yes && P.length ? '，已知更換部位：' + P.map(p => V(p)).join('、') : ''}</div>
    <div class="r">${d.panel ? (yes ? '除上述已註記之更換部位外，可配合第三方鑑定，車況若與現場約定不符，買方有權依鑑價比例圖折抵車款或全額解約退車。' : '全車原鈑件，可配合第三方鑑定，若發現鈑件更換，買方有權依鑑價比例圖折抵車款或全額解約退車。') : '　'}</div></div>
  <div class="sec">第六條：退車事由</div>
  <p class="cl">一、本車如遭吊扣牌照，或因其他原因無法辦理過戶，乙方得無條件解約退車，甲方應退還全部已收款項。<br>二、交車後乙方發現本車為借屍還魂車，或有車身熔接、證件或引擎號碼偽造、泡水等情事，得要求退車，甲方應無條件退還全部車款（代售人視同法定代理人）。</p>
  <div class="sec">第七條：違約及不得轉賣</div>
  <p class="cl">一、合約成立後雙方不得違約。甲方違約不賣時，應按已收款項之倍數償還乙方；甲方及代售人應負民法物之瑕疵擔保責任。<br>二、甲方收受乙方所支付之定金或簽訂本合約後，於約定期限內不得轉賣本車；如需轉賣，應經乙方同意。</p>
  <div class="sec">第八條：代償及稅費</div>
  <p class="cl">一、本車目前${CK(!loan && d.loan === '無')}無${CK(loan)}有貸款或動產擔保設定。如有，甲方同意乙方自車款中代為清償，代償金額以實際結清金額為準，詳附件付款明細；代償金額超過應付甲方之車款時，甲方應先將差額支付乙方，乙方再代為清償。<br>
  二、甲方同意乙方自車款扣除代繳之稅金、罰鍰及其他一切費用。<br>
  三、本車 ${V(d.taxYear || '')} 年度牌照稅由 ${V(who(d.licTax))} 負責繳清；公路養管費由 ${V(who(d.fuelFee))} 負責繳清；過戶手續費由乙方負責；保險由乙方負責。甲方同意由乙方全權辦理過戶。</p>
  <div class="sec">第九條：其他</div>
  <p class="cl">本合約以電子簽名方式簽署，與親筆簽名有同等效力；合約內容分簽約、交車接管兩次完成，雙方各存一份電子檔為憑，簽約當日生效。<br>因本合約發生之爭議，雙方同意以${esc(c.court || '臺灣桃園地方法院')}為第一審管轄法院。</p>
  <div class="sign">
    <div><b>甲方（賣方）</b>
      <p>${corp ? '公司名稱' : '姓名'}：${V(d.sellerName || '')}　${corp ? '統一編號' : '身分證統一編號'}：${V(String(d.sellerId || '').toUpperCase())}</p>
      ${corp ? `<p>代表人：${V(d.sellerRep || '')}</p>` : ''}
      <p>地址：<span class="v" style="white-space:normal">${esc(d.sellerAddr)}</span></p>
      <p>電話：${V(d.sellerPhone || '')}　代售人：${V(d.agentName || '無')}${d.agentPhone ? '　' + esc(d.agentPhone) : ''}</p>
      <div class="stamp"><i class="${sg.s1 ? 'has' : ''}">${sg.s1 ? img(sg.s1) : (corp ? '代表人簽名' : '簽名')}</i>${corp ? `<i class="${sg.s1seal ? 'has' : ''}">${sg.s1seal ? img(sg.s1seal) : '公司大小章'}</i>` : ''}</div>
      ${o.s1At ? `<div class="when">電子簽署：${esc(o.s1At)}</div>` : ''}</div>
    <div><b>乙方（買方）</b>
      <p>${esc(c.name || '')}　統編：${esc(c.tax || '')}</p>
      <p>地址：${esc(c.addr || '')}</p>
      <p>電話：${esc(c.phone || '')}　業務代表：${V(o.staffName || '')}</p>
      <div class="stamp"><i class="${o.seals && o.seals.big ? 'has' : ''}">${o.seals && o.seals.big ? img(o.seals.big) : '公司大章'}</i><i class="s ${o.seals && o.seals.small ? 'has' : ''}">${o.seals && o.seals.small ? img(o.seals.small) : '負責人章'}</i></div></div>
  </div>
  <div class="foot"><span>${esc(o.copy || ('採購合約 ' + (o.no || '')))}</span><span>附件：付款明細</span></div>
</section>`;
  }
  // 付款明細（附件）。pur＝採購合約紀錄（含 pays、money、data）；o＝{company, receipts:{payId:png}, names:{en:中文}}
  function payPage(pur, o) {
    o = o || {}; const c = o.company || {}, m = pur.money, L = pur.loan || {}, nm = en => (o.names && o.names[en]) || en || '';
    const pays = (pur.pays || []).filter(p => p.state !== '作廢');
    const dt = s => String(s || '').slice(0, 10);
    const rows = pays.map((p, i) => `<tr><td>${i + 1}</td><td>${esc(dt(p.paidAt || p.applyAt))}</td><td>${esc(p.kind)}</td><td>${p.dir === '收入' ? '收入' : '付出'}</td>
      <td>${esc(p.kind === '代償' ? (p.payee || L.lender || '') : p.dir === '收入' ? pur['賣方姓名'] + '（補款）' : (p.payee || pur['賣方姓名']))}${p.acct ? `<br><span style="font-size:7pt">${esc(p.acct.bank)} ${esc(p.acct.no)}・${esc(p.acct.holder)}</span>` : ''}</td>
      <td>${esc(p.method)}</td><td class="n">${money(p.amount)}</td><td>${esc(p.state)}</td>
      <td style="height:9mm">${o.receipts && o.receipts[p.id] ? `<img src="${o.receipts[p.id]}" style="max-height:8mm;max-width:24mm" alt="">` : p.method === '現金' && p.signed ? '已簽收' : p.proofCount ? '憑證 ' + p.proofCount : ''}</td></tr>`).join('');
    const last = k => { const xs = pays.filter(p => p[k]); return xs.length ? xs[xs.length - 1] : null; };
    const so = (k, at) => { const p = last(k); return p ? `${esc(nm(p[k]))}<br><span style="font-size:6.8pt;color:#666">${esc(String(p[at] || '').slice(0, 16))}</span>` : ''; };
    const now = new Date(), today = `${now.getFullYear() - 1911}/${now.getMonth() + 1}/${now.getDate()}`;
    return `<section class="pdoc">
  <h1 style="letter-spacing:.25em">付 款 明 細</h1>
  <div class="sub"><span>採購合約 ${esc(pur['合約編號'])} 附件</span><b>列印日期：中華民國 ${today}</b><span>以最新列印版本為準</span></div>
  <table class="g"><tr><td class="h">買方（乙方）</td><td>${esc(c.name || '')}</td><td class="h">賣方（甲方）</td><td>${esc(pur['賣方姓名'])}</td></tr>
    <tr><td class="h">車輛</td><td>${esc(pur['車款'])}</td><td class="h">牌照號碼</td><td>${esc(pur['車牌'])}</td></tr></table>
  <div class="sec" style="margin-top:3mm">結算</div>
  <table class="g pm">
    <tr><td>成交總價</td><td class="n">${money(m.price)}</td></tr>
    <tr><td>減：定金</td><td class="n">− ${money(m.dep)}</td></tr>
    ${m.hasLoan ? `<tr><td>減：代償結清（${esc(L.lender || '待確認')}）</td><td class="n">${m.loanPending ? '待確認' : '− ' + money(m.loan)}</td></tr>` : ''}
    ${m.short ? `<tr><td>減：證件鑰匙短少${m.hold ? '（保留，補交後支付）' : '扣款'}：${esc(m.lack.join('、'))}</td><td class="n">− ${money(m.short)}</td></tr>` : ''}
    ${m.topup ? `<tr><td><b>甲方應補差額予乙方（代償超過車款）</b></td><td class="n"><b>${money(m.topup)}</b></td></tr>` : `<tr><td><b>應付甲方尾款</b></td><td class="n"><b>${money(m.pay)}</b></td></tr>`}
  </table>
  <div class="sec" style="margin-top:3mm">款項紀錄</div>
  <table class="g pm"><tr><th>#</th><th>日期</th><th>項目</th><th>收／付</th><th>對象／帳戶</th><th>方式</th><th style="text-align:right">金額</th><th>狀態</th><th>簽收／憑證</th></tr>
    ${rows || '<tr><td colspan="9">尚無款項</td></tr>'}</table>
  <p class="cl" style="margin-top:2mm">說明：1. 本明細為採購合約之附件，記載乙方支付甲方（含代為清償貸款）及甲方補付乙方之全部款項。2. 現金支付者由甲方簽收；匯款以匯款憑證為準。3. 代償金額以貸款機構實際結清金額為準。</p>
  <div class="signoff"><div><b>經手人</b>${so('applyBy', 'applyAt')}</div><div><b>會計</b>${so('paidBy', 'paidAt')}</div><div><b>財務經辦</b>${so('approveBy', 'approveAt')}</div><div><b>主管簽核</b>${so('signBy', 'signAt')}</div></div>
  <div class="foot"><span>付款明細・採購合約 ${esc(pur['合約編號'])}</span><span>${esc(c.name || '')}</span></div>
</section>`;
  }
  // ===== PDF =====
  function jpegPdf(imgs) {
    const enc = new TextEncoder(), parts = [], off = []; let len = 0;
    const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    push(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));
    const n = 2 + imgs.length * 3, W = 595.28; const obj = (k, fn) => { off[k] = len; push(k + ' 0 obj\n'); fn(); push('\nendobj\n'); };
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push('<< /Type /Pages /Kids [' + imgs.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] /Count ' + imgs.length + ' >>'));
    imgs.forEach((im, i) => { const p = 3 + i * 3, H = im.a4 === false ? +(W * im.h / im.w).toFixed(2) : 841.89;
      obj(p, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${p + 1} 0 R >> >> /Contents ${p + 2} 0 R >>`));
      obj(p + 1, () => { push(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.data.length} >>\nstream\n`); push(im.data); push('\nendstream'); });
      const cs = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`; obj(p + 2, () => push(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`)); });
    const x = len; let xr = 'xref\n0 ' + (n + 1) + '\n0000000000 65535 f \n'; for (let k = 1; k <= n; k++) xr += String(off[k]).padStart(10, '0') + ' 00000 n \n';
    push(xr + 'trailer\n<< /Size ' + (n + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function canvasJpeg(cv, a4) { return new Promise((res, rej) => { cv.toBlob(b => { if (!b) return rej(new Error('toBlob failed')); b.arrayBuffer().then(a => res({ data: new Uint8Array(a), w: cv.width, h: cv.height, a4: a4 !== false })); }, 'image/jpeg', 0.9); }); }
  // 把 html（一或多個 .pdoc）轉成 PDF Blob
  async function htmlPdf(htmls, host, wm) {
    if (typeof html2canvas !== 'function') throw new Error('PDF 元件載入失敗，請確認網路連線後重新整理頁面');
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const imgs = [];
    for (const h of htmls) {
      host.innerHTML = h; const pg = host.firstElementChild; if (wm) { pg.style.backgroundImage = `url(${wm})`; pg.style.backgroundSize = '330px 230px'; }
      await Promise.all(Array.from(pg.querySelectorAll('img')).map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
      const cv = await html2canvas(pg, { scale: 2, backgroundColor: '#ffffff', logging: false }); imgs.push(await canvasJpeg(cv));
    }
    host.innerHTML = '';
    return jpegPdf(imgs);
  }
  function watermark(name, sub) {
    if (!name) return '';
    const cv = document.createElement('canvas'), S = 2, TW = 330, TH = 230; cv.width = TW * S; cv.height = TH * S;
    const x = cv.getContext('2d'); x.scale(S, S); x.translate(TW / 2, TH / 2); x.rotate(-28 * Math.PI / 180); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(150,25,25,.075)';
    const ff = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'; let fs = 21; x.font = `700 ${fs}px ${ff}`; while (x.measureText(name).width > 300 && fs > 12) { fs--; x.font = `700 ${fs}px ${ff}`; }
    x.fillText(name, 0, -9); x.font = `500 11px ${ff}`; x.fillText(sub || '本公司專用合約', 0, 14); return cv.toDataURL('image/png');
  }
  // ===== 簽名板 =====
  function pad(cv) {
    const ctx = cv.getContext('2d'); let drawing = false, dirty = false, last = null;
    function size() { const r = cv.getBoundingClientRect(), k = window.devicePixelRatio || 1; const old = dirty ? cv.toDataURL() : null; cv.width = r.width * k; cv.height = r.height * k; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
      if (old) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, r.width, r.height); im.src = old; } }
    const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => { drawing = true; last = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; dirty = true; e.preventDefault(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => cv.addEventListener(t, () => { drawing = false; }));
    size(); window.addEventListener('resize', size);
    return {
      clear() { ctx.clearRect(0, 0, cv.width, cv.height); dirty = false; },
      empty: () => !dirty,
      png() {   // 裁掉空白
        const k = window.devicePixelRatio || 1, w = cv.width, h = cv.height, d = ctx.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0;
        for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 <= x0) return ''; const p = 8 * k; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(w, x1 + p); y1 = Math.min(h, y1 + p);
        const o = document.createElement('canvas'), sc = Math.min(1, 600 / (x1 - x0)); o.width = Math.round((x1 - x0) * sc); o.height = Math.round((y1 - y0) * sc);
        o.getContext('2d').drawImage(cv, x0, y0, x1 - x0, y1 - y0, 0, 0, o.width, o.height); return o.toDataURL('image/png');
      }
    };
  }
  function shrink(file, max) {
    return new Promise((res, rej) => { const rd = new FileReader(); rd.onerror = rej; rd.onload = () => { const img = new Image(); img.onerror = () => rej(new Error('圖片讀取失敗')); img.onload = () => {
      const k = Math.min(1, (max || 1600) / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.82)); }; img.src = rd.result; }; rd.readAsDataURL(file); });
  }
  const blobUrl = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
  window.PurDoc = { page, payPage, cnAmount, jpegPdf, canvasJpeg, htmlPdf, watermark, pad, shrink, blobUrl, esc, money, N };
})();
