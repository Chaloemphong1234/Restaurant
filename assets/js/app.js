/* assets/js/app.js (offline, no CDN) */
(() => {
  const DATA_PATH = "assets/data/th_restos_reviews.csv";
  const $ = (id)=>document.getElementById(id);

  // ===== สีทึบ (ไม่โปร่งใส) =====
  const PALETTE = [
    "#2563eb","#f97316","#22c55e","#8b5cf6","#ef4444",
    "#14b8a6","#f59e0b","#0ea5e9","#ec4899","#84cc16",
    "#6366f1","#fb7185","#06b6d4","#a855f7"
  ];
  const pickColor = (i)=> PALETTE[i % PALETTE.length];

  let RAW = [];
  let READY = false;

  function setStatus(html, type="info"){
    const el = $("globalStatus");
    if(!el) return;
    el.dataset.type = type;
    el.style.display = html ? "block" : "none";
    el.innerHTML = html || "";
  }

  function fmt(n){
    if(n==null || Number.isNaN(+n)) return "-";
    const x = +n;
    if(Math.abs(x) >= 1e6) return (x/1e6).toFixed(1)+"M";
    if(Math.abs(x) >= 1e3) return (x/1e3).toFixed(1)+"K";
    return x.toLocaleString("th-TH");
  }

  // ===== CSV Parser (รองรับ "..." และ comma ในข้อความ) =====
  function parseCSV(text){
    const rows = [];
    let row = [];
    let cur = "";
    let i = 0;
    let inQuotes = false;

    while(i < text.length){
      const ch = text[i];

      if(inQuotes){
        if(ch === '"'){
          if(text[i+1] === '"'){ // escaped quote
            cur += '"';
            i += 2;
            continue;
          }else{
            inQuotes = false;
            i++;
            continue;
          }
        }else{
          cur += ch;
          i++;
          continue;
        }
      }else{
        if(ch === '"'){
          inQuotes = true;
          i++;
          continue;
        }
        if(ch === ','){
          row.push(cur);
          cur = "";
          i++;
          continue;
        }
        if(ch === '\n'){
          row.push(cur);
          rows.push(row);
          row = [];
          cur = "";
          i++;
          continue;
        }
        if(ch === '\r'){ // ignore CR
          i++;
          continue;
        }
        cur += ch;
        i++;
      }
    }
    // last cell
    row.push(cur);
    rows.push(row);
    // remove empty trailing rows
    return rows.filter(r => r.some(c => String(c||"").trim() !== ""));
  }

  function toObjects(rows){
    if(!rows.length) return [];
    const headers = rows[0].map(h => String(h||"").trim());
    const out = [];
    for(let r=1; r<rows.length; r++){
      const obj = {};
      const row = rows[r];
      for(let c=0; c<headers.length; c++){
        obj[headers[c]] = row[c] ?? "";
      }
      out.push(obj);
    }
    return out;
  }

  function normalizeRow(r){
    const get = (...keys) => {
      for(const k of keys){
        if(k in r) return r[k];
        const kk = Object.keys(r).find(x => x.trim() === k);
        if(kk) return r[kk];
      }
      return "";
    };
    const storeId = get("StoreId","storeId","id");
    const name = get("CompleteStoreName","StoreName","storeName","name");
    const food = get("FoodType","foodType","category");
    const rating = Number(get("AverageRating","rating","Score","score"));
    const reviewers = Number(get("Reviewers","reviewers","ReviewCount")) || 0;
    const city = get("City","city","Province","province");
    const reviewText = get("ReviewText","reviewText","Text","text");
    return { storeId, name, food, rating, reviewers, city, reviewText };
  }

  function showFilePickerUI(reasonText){
    setStatus(`
      <div style="font-size:14px; font-weight:900; line-height:1.65">
        ⚠️ <b>ยังโหลดข้อมูลอัตโนมัติไม่ได้</b><br/>
        ${reasonText ? `<span style="color:#9a3412">${reasonText}</span><br/>` : ""}
        สาเหตุที่พบบ่อย: เปิดเว็บแบบ <b>ดับเบิลคลิก (file://)</b> ทำให้ fetch ไฟล์ CSV ไม่ได้<br/><br/>
        ✅ <b>วิธีแก้ทันที:</b> เลือกไฟล์ <b>th_restos_reviews.csv</b> แล้วระบบจะสร้าง KPI/กราฟ/ตัวกรองให้ทันที
      </div>
      <div style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap">
        <label class="btn secondary" style="display:inline-flex; align-items:center; gap:8px; cursor:pointer">
          <input id="csvPicker" type="file" accept=".csv,text/csv" style="display:none">
          เลือกไฟล์ CSV
        </label>
        <a class="btn ghost" href="README.txt" target="_blank" rel="noopener">ดูวิธีเปิดผ่านเซิร์ฟเวอร์</a>
      </div>
    `, "warn");

    const picker = $("csvPicker");
    if(!picker) return;
    picker.addEventListener("change", async (e)=>{
      const file = e.target.files && e.target.files[0];
      if(!file) return;
      setStatus("กำลังอ่านไฟล์ที่เลือก…", "info");
      try{
        const text = await file.text();
        const rows = parseCSV(text);
        const objs = toObjects(rows);
        RAW = (objs || []).map(normalizeRow).filter(x => String(x.name||"").trim());
        READY = true;
        setStatus("", "info");
        bootstrapCurrentPage();
      }catch(err){
        console.error(err);
        setStatus("❌ อ่านไฟล์ไม่สำเร็จ (ลองเลือกไฟล์ .csv อีกครั้ง)", "error");
      }
    });
  }

  async function loadData(){
    if(READY) return RAW;
    setStatus("กำลังโหลดข้อมูลจากไฟล์ CSV…", "info");
    try{
      const res = await fetch(DATA_PATH, { cache:"no-store" });
      if(!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const rows = parseCSV(text);
      const objs = toObjects(rows);
      RAW = (objs || []).map(normalizeRow).filter(x => String(x.name||"").trim());
      READY = true;
      if(!RAW.length){
        setStatus("โหลดไฟล์ได้ แต่ไม่พบข้อมูล (ตรวจสอบว่า CSV มีข้อมูลจริงและมีหัวคอลัมน์)", "warn");
      }else{
        setStatus("", "info");
      }
      return RAW;
    }catch(err){
      console.error(err);
      showFilePickerUI(err?.message ? `fetch ไม่สำเร็จ: ${String(err.message)}` : "");
      throw err;
    }
  }

  function aggregateStores(rows){
    const map = new Map();
    for(const r of rows){
      const key = (r.name || "").trim();
      if(!key) continue;
      if(!map.has(key)){
        map.set(key, { name:key, city:r.city||"", food:r.food||"", ratingSum:0, ratingN:0, reviewersMax:0, reviewTexts:[] });
      }
      const o = map.get(key);
      if(Number.isFinite(r.rating)){ o.ratingSum += r.rating; o.ratingN += 1; }
      if(Number.isFinite(r.reviewers)) o.reviewersMax = Math.max(o.reviewersMax, r.reviewers);
      if(r.reviewText) o.reviewTexts.push(String(r.reviewText));
      if(!o.city && r.city) o.city = r.city;
      if(!o.food && r.food) o.food = r.food;
    }
    const out = [];
    for(const o of map.values()){
      out.push({
        name:o.name, city:o.city, food:o.food,
        avgRating: o.ratingN ? (o.ratingSum/o.ratingN) : NaN,
        reviewers: o.reviewersMax,
        reviewTexts:o.reviewTexts
      });
    }
    return out;
  }

  function unique(arr){
    return [...new Set(arr.filter(Boolean))].sort((a,b)=> String(a).localeCompare(String(b),"th"));
  }

  function computeOverview(){
    const stores = aggregateStores(RAW);
    const totalRows = RAW.length;
    const totalStores = stores.length;
    const cities = unique(stores.map(s=>s.city));
    const foods = unique(stores.map(s=>s.food));
    const avgRating = (() => {
      const v = stores.map(s=>s.avgRating).filter(Number.isFinite);
      return v.length ? v.reduce((a,b)=>a+b,0)/v.length : NaN;
    })();
    const topFood = (() => {
      const c = new Map();
      for(const s of stores){
        const k = s.food || "ไม่ระบุ";
        c.set(k,(c.get(k)||0)+1);
      }
      let best=["-",0];
      for(const [k,v] of c.entries()) if(v>best[1]) best=[k,v];
      return best[0];
    })();
    return { totalRows, totalStores, totalCities:cities.length, totalFoods:foods.length, avgRating, topFood };
  }

  // ===== Word frequency =====
  const TH_STOP = new Set(["และ","หรือ","คือ","ที่","ใน","ของ","ได้","ให้","ไป","มา","มี","ไม่","ค่ะ","ครับ","คะ","นะ","เลย","มาก","ดี","อร่อย","ร้าน","อาหาร","เครื่องดื่ม"]);
  const EN_STOP = new Set(["the","a","an","and","or","to","in","of","for","is","are","was","were","it","this","that","i","you","we","they"]);
  function tokenize(text){
    if(!text) return [];
    const t = String(text).toLowerCase();
    return t.replace(/[0-9]/g," ")
            .replace(/[^\p{L}\s]/gu," ")
            .split(/\s+/).map(s=>s.trim()).filter(s=>s.length>=2)
            .filter(w=>!TH_STOP.has(w) && !EN_STOP.has(w));
  }
  function topWords(stores, limit=12){
    const freq = new Map();
    const hasReviewText = stores.some(s=> (s.reviewTexts||[]).length);
    for(const s of stores){
      const source = hasReviewText ? (s.reviewTexts||[]).join(" ") : [s.name, s.food].join(" ");
      for(const w of tokenize(source)) freq.set(w,(freq.get(w)||0)+1);
    }
    const arr=[...freq.entries()].sort((a,b)=>b[1]-a[1]).slice(0,limit);
    return { hasReviewText, words:arr.map(x=>x[0]), counts:arr.map(x=>x[1]) };
  }

  const escapeHtml = (s)=> String(s??"").replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

  // ===== Simple Canvas Charts (offline) =====
  function fitCanvas(canvas){
    // ใช้ขนาด CSS (clientWidth/clientHeight) เป็นหลัก เพื่อไม่ให้ canvas "โตขึ้นเรื่อยๆ"
    const dpr = window.devicePixelRatio || 1;
    const cssW = Math.max(320, canvas.clientWidth || Math.floor(canvas.getBoundingClientRect().width) || 600);
    const cssH = Math.max(180, canvas.clientHeight || Math.floor(canvas.getBoundingClientRect().height) || 240);

    // fix ขนาดแสดงผล (CSS pixels)
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";

    // ขนาดวาดจริง (device pixels)
    const pxW = Math.floor(cssW * dpr);
    const pxH = Math.floor(cssH * dpr);

    if(canvas.width !== pxW || canvas.height !== pxH){
      canvas.width = pxW;
      canvas.height = pxH;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0); // กลับมาเป็นหน่วย CSS pixel สำหรับวาด
    return { w: cssW, h: cssH, dpr };
  }

  function clear(ctx, w, h){
    ctx.clearRect(0,0,w,h);
  }

  function roundRect(ctx, x, y, w, h, r){
    const rr = Math.min(r, w/2, h/2);
    ctx.beginPath();
    ctx.moveTo(x+rr, y);
    ctx.arcTo(x+w, y, x+w, y+h, rr);
    ctx.arcTo(x+w, y+h, x, y+h, rr);
    ctx.arcTo(x, y+h, x, y, rr);
    ctx.arcTo(x, y, x+w, y, rr);
    ctx.closePath();
  }

  function ellipsis(str, n){
    const s = String(str||"");
    return s.length > n ? s.slice(0,n-1) + "…" : s;
  }

  function drawVBarChart(canvas, labels, values, title, opts={}){
    if(!canvas) return;
    const ctx = canvas.getContext("2d");
    const {w,h} = fitCanvas(canvas);
    clear(ctx,w,h);

    const padTop = 30;
    const padBottom = 54;
    const padLeft = 60;
    const padRight = 18;

    // Card-like background inside canvas (subtle)
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(255,255,255,.88)";
    roundRect(ctx, 8, 8, w-16, h-16, 16);
    ctx.fill();
    ctx.restore();

    // Title
    ctx.fillStyle = "#0b1220";
    ctx.font = "900 15px Sarabun, sans-serif";
    if(title) ctx.fillText(title, padLeft, 24);

    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;
    const x0 = padLeft;
    const y0 = padTop + chartH;

    // Axis
    ctx.strokeStyle = "rgba(15,23,42,.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, padTop);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0+chartW, y0);
    ctx.stroke();

    // Max value
    const maxRaw = Math.max(1, ...values.map(v => (+v||0)));
    const maxCap = (opts.max != null) ? opts.max : maxRaw;
    const maxV = Math.max(1, maxCap);

    // Grid + ticks
    const ticks = 5;
    ctx.font = "800 11px Sarabun, sans-serif";
    for(let t=0; t<=ticks; t++){
      const y = padTop + chartH - (chartH * (t/ticks));
      const v = maxV * (t/ticks);
      ctx.strokeStyle = "rgba(15,23,42,.07)";
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0+chartW, y); ctx.stroke();
      ctx.fillStyle = "rgba(15,23,42,.55)";
      ctx.textAlign = "right";
      ctx.fillText((opts.decimals!=null? v.toFixed(opts.decimals) : (maxV<=5? v.toFixed(1): v.toFixed(0))), x0-10, y+4);
    }

    // Bars
    const n = labels.length;
    const gap = Math.max(10, Math.floor(chartW * 0.02));
    const barW = n ? (chartW - gap*(n+1))/n : 0;

    for(let i=0;i<n;i++){
      const v = Math.max(0, +values[i] || 0);
      const bh = (v/maxV)*chartH;
      const x = x0 + gap + i*(barW+gap);
      const y = y0 - bh;

      // subtle shadow
      ctx.save();
      ctx.shadowColor = "rgba(15,23,42,.14)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;

      ctx.fillStyle = pickColor(i);
      roundRect(ctx, x, y, barW, bh, 10);
      ctx.fill();
      ctx.restore();

      // value label (always on top like the first bars)
      ctx.font = "900 12px Sarabun, sans-serif";
      ctx.textAlign = "center";
      const valText = (opts.decimals!=null? v.toFixed(opts.decimals) : (maxV<=5? v.toFixed(2): v.toFixed(0)));

      // default: above bar
      let yText = y - 10;

      // If bar is too small, y is near baseline; clamp higher to avoid overlapping x labels
      if(yText > (y0 - 8)){
        yText = (y0 - 8) - ((i % 2) * 14); // stagger
      }
      // Also keep within top padding
      const minTop = 34;
      if(yText < minTop) yText = minTop;

      // Draw with subtle outline for readability
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255,255,255,.95)";
      ctx.strokeText(valText, x + barW/2, yText);
      ctx.fillStyle = "#0b1220";
      ctx.fillText(valText, x + barW/2, yText);

      // x label (adaptive: avoid overlap)
      const nBars = labels.length;
      const cellW = chartW / Math.max(1, nBars);
      // decide step: how many labels to skip
      let step = 1;
      if(cellW < 70) step = 2;
      if(cellW < 48) step = 3;

      // decide rotation
      let rot = -0.35;
      if(cellW < 70) rot = -0.55;
      if(cellW < 48) rot = -0.75;

      // draw label only if i % step == 0
      if(i % step === 0){
        ctx.save();
        ctx.fillStyle = "#334155";
        // shrink font slightly when tight
        const fz = (cellW < 60) ? 10 : 11;
        ctx.font = `800 ${fz}px Sarabun, sans-serif`;

        // if still too long, ellipsis more
        const maxChars = (cellW < 48) ? 10 : (cellW < 70 ? 14 : 18);
        const lab = ellipsis(labels[i], maxChars);

        // Stagger baseline every other label to reduce collisions
        const stagger = (i/step) % 2 === 1 ? 10 : 0;

        ctx.translate(x + barW/2, y0 + 18 + stagger);
        ctx.rotate(rot);
        ctx.textAlign = "center";
        ctx.fillText(lab, 0, 0);
        ctx.restore();
      }
    }
  }

  function drawHBarChart(canvas, labels, values, title, opts={}){
    if(!canvas) return;
    const ctx = canvas.getContext("2d");
    const {w,h} = fitCanvas(canvas);
    clear(ctx,w,h);

    // background card
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,.88)";
    roundRect(ctx, 8, 8, w-16, h-16, 16);
    ctx.fill();
    ctx.restore();

    // layout
    const padTop = 34;
    const padBottom = 22;
    const padLeft = 210;  // space for labels
    const padRight = 26;

    // title
    ctx.fillStyle = "#0b1220";
    ctx.font = "900 15px Sarabun, sans-serif";
    if(title) ctx.fillText(title, 18, 24);

    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;
    const x0 = padLeft;
    const y0 = padTop;

    const maxRaw = Math.max(1, ...values.map(v => (+v||0)));
    const maxCap = (opts.max != null) ? opts.max : maxRaw;
    const maxV = Math.max(1, maxCap);

    // grid ticks
    const ticks = 5;
    ctx.strokeStyle = "rgba(15,23,42,.07)";
    ctx.lineWidth = 1;
    for(let t=0; t<=ticks; t++){
      const x = x0 + chartW * (t/ticks);
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0+chartH); ctx.stroke();
      ctx.fillStyle = "rgba(15,23,42,.55)";
      ctx.font = "800 11px Sarabun, sans-serif";
      ctx.textAlign = "center";
      const v = maxV * (t/ticks);
      const txt = (opts.decimals!=null? v.toFixed(opts.decimals) : (maxV<=5? v.toFixed(1): v.toFixed(0)));
      ctx.fillText(txt, x, y0+chartH+14);
    }

    // bars
    const n = labels.length;
    const gap = 14;
    const barH = n ? (chartH - gap*(n+1))/n : 0;

    for(let i=0;i<n;i++){
      const v = Math.max(0, +values[i] || 0);
      const bw = (v/maxV) * chartW;
      const x = x0;
      const y = y0 + gap + i*(barH+gap);

      // label (left)
      ctx.fillStyle = "#334155";
      ctx.font = "900 12px Sarabun, sans-serif";
      ctx.textAlign = "right";
      const lab = ellipsis(labels[i], 28);
      ctx.fillText(lab, x0-12, y + barH/2 + 4);

      // bar shadow
      ctx.save();
      ctx.shadowColor = "rgba(15,23,42,.12)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;

      ctx.fillStyle = pickColor(i);
      roundRect(ctx, x, y, Math.max(6, bw), barH, 12);
      ctx.fill();
      ctx.restore();

      // value on bar end
      ctx.fillStyle = "#0b1220";
      ctx.font = "900 12px Sarabun, sans-serif";
      ctx.textAlign = "left";
      const valText = (opts.decimals!=null? v.toFixed(opts.decimals) : (maxV<=5? v.toFixed(2): v.toFixed(0)));
      const tx = Math.min(x + bw + 10, w - padRight - 44);
      ctx.fillText(valText, tx, y + barH/2 + 4);
    }
  }


  function drawDoughnut(canvas, labels, values, title){
    if(!canvas) return;
    const ctx = canvas.getContext("2d");
    const {w,h} = fitCanvas(canvas);
    clear(ctx,w,h);

    // background card
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,.88)";
    roundRect(ctx, 8, 8, w-16, h-16, 16);
    ctx.fill();
    ctx.restore();

    // optional title inside canvas (ปกติเรามีหัวข้ออยู่ใน HTML แล้ว)
    if(title){
      ctx.fillStyle="#0b1220";
      ctx.font="900 15px Sarabun, sans-serif";
      ctx.fillText(title, 18, 24);
    }

    const sum = values.reduce((a,b)=>a+(+b||0),0) || 1;

    // Layout: reserve legend area on the left, donut on the right (prevent overlap)
    const legendW = 280; // wider legend column to prevent overlap
    const innerW = Math.max(320, w - 36);
    const narrow = innerW < 680;

    // donut region width
    const gap = narrow ? 0 : 26;
    const donutRegionW = narrow ? innerW : Math.max(280, innerW - legendW - gap);
    const donutLeft = narrow ? 18 : (18 + legendW + gap);
    const donutRight = 18 + (narrow ? innerW : (legendW + donutRegionW));

    // donut center & radius
    let cx = (donutLeft + donutRight) / 2;
    if(!narrow) cx += 10; // small nudge right for extra breathing room
    const cy = title ? (h*0.56) : (h*0.58);
    const maxROuter = Math.min(donutRegionW, h) * 0.32;
    const rOuter = Math.max(86, Math.min(maxROuter, 140));
    const rInner = rOuter * 0.70; // bigger hole so center text never touches slices

    // donut slices
    let ang = -Math.PI/2;
    for(let i=0;i<values.length;i++){
      const val = +values[i]||0;
      const a2 = ang + (val/sum)*Math.PI*2;

      ctx.beginPath();
      ctx.moveTo(cx,cy);
      ctx.arc(cx,cy,rOuter,ang,a2);
      ctx.closePath();
      ctx.fillStyle = pickColor(i);
      ctx.fill();

      // separator
      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx,cy,rOuter,ang,a2);
      ctx.stroke();

      ang = a2;
    }

    // hole
    ctx.beginPath();
    ctx.arc(cx,cy,rInner,0,Math.PI*2);
    ctx.fillStyle = "rgba(255,255,255,.94)";
    ctx.fill();

    // center text (auto size to avoid overlap)
    ctx.fillStyle="#334155";
    ctx.textAlign="center";

    const sumText = String(sum);
    // dynamic font sizes based on hole radius and digits
    const titleSize = Math.max(11, Math.min(13, Math.floor(rInner * 0.18)));
    let numberSize = Math.max(16, Math.min(22, Math.floor(rInner * 0.30)));
    if(sumText.length >= 6) numberSize = Math.max(16, numberSize - 2);
    if(sumText.length >= 7) numberSize = Math.max(15, numberSize - 2);

    ctx.font = `900 ${titleSize}px Sarabun, sans-serif`;
    ctx.fillText("รวมทั้งหมด", cx, cy - Math.max(10, Math.floor(rInner*0.10)));

    ctx.font = `900 ${numberSize}px Sarabun, sans-serif`;
    ctx.fillText(sumText, cx, cy + Math.max(14, Math.floor(rInner*0.16)));

    // Legend: if narrow, move below donut
    let lx, ly;
    if(narrow){
      lx = 18; 
      ly = Math.min(h-120, cy + rOuter + 26);
    }else{
      lx = 18;
      ly = 42;
    }

    ctx.textAlign="left";
    ctx.font="800 12px Sarabun, sans-serif";

    const maxItems = narrow ? 6 : 10;
    for(let i=0;i<labels.length && i<maxItems;i++){
      // bullet
      ctx.fillStyle = pickColor(i);
      roundRect(ctx, lx, ly-10, 12, 12, 4);
      ctx.fill();

      // text
      ctx.fillStyle = "#334155";
      const percent = ((+values[i]||0)/sum*100).toFixed(1);
      const lab = ellipsis(labels[i], narrow ? 22 : 26);
      ctx.fillText(`${lab}`, lx+18, ly);

      ctx.fillStyle = "rgba(15,23,42,.65)";
      ctx.fillText(`${values[i]} (${percent}%)`, lx+18, ly+14);

      ly += 34;
      if(ly > h-18) break;
    }
  }

  // ===== Filters + Rendering =====
  function initChartsFilters(stores){
    const citySel = $("f_city");
    if(!citySel) return;
    citySel.innerHTML = `<option value="">ทุกจังหวัด</option>` + unique(stores.map(s=>s.city)).map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");

    const ratings = stores.map(s=>s.avgRating).filter(Number.isFinite);
    const minR = ratings.length ? Math.min(...ratings) : 0;
    const maxR = ratings.length ? Math.max(...ratings) : 5;

    $("f_min").value = Number.isFinite(minR) ? minR.toFixed(1) : "0";
    $("f_max").value = Number.isFinite(maxR) ? maxR.toFixed(1) : "5";

    $("f_apply")?.addEventListener("click", renderChartsPage);
    $("f_reset")?.addEventListener("click", ()=>{
      $("f_sort").value="desc";
      citySel.value="";
      $("f_min").value = Number.isFinite(minR) ? minR.toFixed(1) : "0";
      $("f_max").value = Number.isFinite(maxR) ? maxR.toFixed(1) : "5";
      renderChartsPage();
    });

    $("btnExport")?.addEventListener("click", ()=>{
      const html = buildReportHTML();
      const w = window.open("", "_blank");
      w.document.open(); w.document.write(html); w.document.close(); w.focus();
    });

    // redraw on resize (important for canvas)
    window.addEventListener("resize", ()=> {
      if(document.body?.dataset?.page === "charts") renderChartsPage();
    });
  }

  function buildFilteredStores(){
    const stores = aggregateStores(RAW);
    const city = ($("f_city")?.value || "").trim();
    const sort = $("f_sort")?.value || "desc";
    const minR = parseFloat($("f_min")?.value);
    const maxR = parseFloat($("f_max")?.value);

    let out = stores.filter(s=>{
      if(city && (s.city||"") !== city) return false;
      if(Number.isFinite(minR) && Number.isFinite(s.avgRating) && s.avgRating < minR) return false;
      if(Number.isFinite(maxR) && Number.isFinite(s.avgRating) && s.avgRating > maxR) return false;
      return true;
    });

    out.sort((a,b)=>{
      const av = Number.isFinite(a.avgRating) ? a.avgRating : -1e9;
      const bv = Number.isFinite(b.avgRating) ? b.avgRating : -1e9;
      return sort === "asc" ? (av - bv) : (bv - av);
    });
    return out;
  }

  function showReview(storeName, stores){
    const s = stores.find(x=>x.name===storeName);
    if(!s) return;
    const has = (s.reviewTexts||[]).length>0;
    if($("review_meta")){
      $("review_meta").textContent = `ร้านที่เลือก: ${s.name} • จังหวัด: ${s.city||"-"} • คะแนนเฉลี่ย: ${Number.isFinite(s.avgRating)? s.avgRating.toFixed(2):"-"}`;
    }
    if($("review_box")){
      $("review_box").value = has
        ? s.reviewTexts.slice(0,30).map(t=>`• ${t}`).join("\n")
        : `ไฟล์นี้ไม่มีคอลัมน์ข้อความรีวิว (ReviewText)\n\nข้อมูลร้าน:\n- ชื่อร้าน: ${s.name}\n- จังหวัด: ${s.city||"-"}\n- ประเภทร้าน: ${s.food||"-"}\n- คะแนนเฉลี่ย: ${Number.isFinite(s.avgRating)? s.avgRating.toFixed(2):"-"}`;
    }
  }

  function renderOverviewPage(){
    const k = computeOverview();
    if($("kpi_stores")) $("kpi_stores").textContent = fmt(k.totalStores);
    if($("kpi_cities")) $("kpi_cities").textContent = fmt(k.totalCities);
    if($("kpi_rows")) $("kpi_rows").textContent = fmt(k.totalRows);
    if($("kpi_avg")) $("kpi_avg").textContent = Number.isFinite(k.avgRating) ? k.avgRating.toFixed(2) : "-";
    if($("kpi_food")) $("kpi_food").textContent = k.topFood;

    const note = $("data_note");
    if(note){
      note.innerHTML = `
        <b>ข้อมูลจากไฟล์:</b> th_restos_reviews.csv<br/>
        <span style="color:rgba(15,23,42,.75)">คอลัมน์หลัก: StoreId, CompleteStoreName, FoodType, AverageRating, Reviewers, City</span>
      `;
    }
  }

  function renderChartsPage(){
    const stores = buildFilteredStores();
    const top5 = stores.slice(0,5);

    // Table
    const tbody = $("top5_body");
    if(tbody){
      tbody.innerHTML = top5.map((s,i)=>`
        <tr>
          <td><b>#${i+1}</b></td>
          <td>${escapeHtml(s.name)}</td>
          <td>${escapeHtml(s.city||"-")}</td>
          <td>${escapeHtml(s.food||"-")}</td>
          <td><b>${Number.isFinite(s.avgRating)? s.avgRating.toFixed(2) : "-"}</b></td>
          <td>${fmt(s.reviewers)}</td>
          <td><button class="btn ghost" data-pick="${escapeHtml(s.name)}">ดูรีวิว</button></td>
        </tr>
      `).join("") || `<tr><td colspan="7" style="color:#64748b;font-weight:900">ไม่พบข้อมูลตามตัวกรอง</td></tr>`;

      tbody.querySelectorAll("button[data-pick]").forEach(btn=>{
        btn.addEventListener("click", ()=> showReview(btn.getAttribute("data-pick"), stores));
      });
    }

    // Charts (canvas)
    drawHBarChart($("chartTop5"), top5.map(s=>s.name), top5.map(s=> Number.isFinite(s.avgRating)? s.avgRating : 0), "คะแนนเฉลี่ย (Top 5)", {max:5, decimals:2});
    // Food doughnut top10
    const foodCount = new Map();
    for(const s of stores){
      const k = s.food || "ไม่ระบุ";
      foodCount.set(k,(foodCount.get(k)||0)+1);
    }
    const foodArr = [...foodCount.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10);
    drawDoughnut($("chartFood"), foodArr.map(x=>x[0]), foodArr.map(x=>x[1]), "");

    const w = topWords(stores, 12);
    if($("word_note")){
      $("word_note").innerHTML = w.hasReviewText
        ? "✅ คำพบบ่อยคำนวณจาก ReviewText"
        : "ℹ️ ไฟล์ไม่มี ReviewText จึงคำนวณจาก “ชื่อร้าน + ประเภทร้าน”";
    }
    drawVBarChart($("chartWords"), w.words, w.counts, "", {decimals:0});

    if(top5[0]) showReview(top5[0].name, stores);
    else {
      if($("review_box")) $("review_box").value = "ไม่พบข้อมูลตามตัวกรอง";
      if($("review_meta")) $("review_meta").textContent = "";
    }
  }

  function buildReportHTML(){
    const stores = buildFilteredStores();
    const top5 = stores.slice(0,5);
    const city = ($("f_city")?.value || "").trim() || "ทุกจังหวัด";
    const sort = ($("f_sort")?.value || "desc") === "asc" ? "น้อย→มาก" : "มาก→น้อย";
    const minR = $("f_min")?.value || "";
    const maxR = $("f_max")?.value || "";
    const dt = new Date().toLocaleString("th-TH");
    const w = topWords(stores, 12);

    const rowsHtml = top5.map((s,i)=>`
      <tr>
        <td style="padding:8px;border:1px solid #e5e7eb"><b>#${i+1}</b></td>
        <td style="padding:8px;border:1px solid #e5e7eb">${escapeHtml(s.name)}</td>
        <td style="padding:8px;border:1px solid #e5e7eb">${escapeHtml(s.city||"-")}</td>
        <td style="padding:8px;border:1px solid #e5e7eb">${escapeHtml(s.food||"-")}</td>
        <td style="padding:8px;border:1px solid #e5e7eb"><b>${Number.isFinite(s.avgRating)? s.avgRating.toFixed(2) : "-"}</b></td>
        <td style="padding:8px;border:1px solid #e5e7eb">${fmt(s.reviewers)}</td>
      </tr>
    `).join("") || `<tr><td colspan="6" style="padding:10px;border:1px solid #e5e7eb;color:#64748b"><b>ไม่พบข้อมูลตามตัวกรอง</b></td></tr>`;

    const wordsHtml = (w.words||[]).map((word,i)=>`
      <tr>
        <td style="padding:8px;border:1px solid #e5e7eb">${i+1}</td>
        <td style="padding:8px;border:1px solid #e5e7eb">${escapeHtml(word)}</td>
        <td style="padding:8px;border:1px solid #e5e7eb"><b>${w.counts[i]}</b></td>
      </tr>
    `).join("") || `<tr><td colspan="3" style="padding:10px;border:1px solid #e5e7eb;color:#64748b"><b>ไม่มีข้อมูลคำ</b></td></tr>`;

    return `<!doctype html>
<html lang="th"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>รายงานสรุปรีวิวร้านอาหาร</title>
<style>
body{font-family:"Sarabun","Noto Sans Thai",Arial,sans-serif;color:#0f172a;margin:0;padding:26px;background:#fff}
h1{margin:0 0 8px;font-size:22px}
.muted{color:#64748b;font-size:12px}
.box{margin-top:14px;padding:12px;border:1px solid #e5e7eb;border-radius:12px}
table{width:100%;border-collapse:collapse;margin-top:8px;font-size:12px}
@media print{ body{padding:16px} .noprint{display:none} }
.btn{display:inline-block;padding:10px 14px;border-radius:12px;background:#2563eb;color:#fff;text-decoration:none;font-weight:800}
</style></head>
<body>
  <div class="noprint" style="display:flex;justify-content:flex-end;margin-bottom:10px">
    <a class="btn" href="#" onclick="window.print();return false;">พิมพ์ / บันทึกเป็น PDF</a>
  </div>
  <h1>รายงานสรุปรีวิวร้านอาหาร (Top 5)</h1>
  <div class="muted">สร้างเมื่อ: ${dt}</div>

  <div class="box">
    <b>เงื่อนไขตัวกรอง</b>
    <ul style="margin:8px 0 0;padding-left:18px;font-size:13px">
      <li>จังหวัด: <b>${escapeHtml(city)}</b></li>
      <li>การจัดเรียงคะแนน: <b>${escapeHtml(sort)}</b></li>
      <li>ช่วงคะแนน: <b>${escapeHtml(minR)} – ${escapeHtml(maxR)}</b></li>
      <li>จำนวนร้านที่เข้าเงื่อนไขทั้งหมด: <b>${stores.length}</b> ร้าน</li>
    </ul>
  </div>

  <div class="box">
    <b>ตาราง Top 5 ร้านตามคะแนนรีวิว</b>
    <table>
      <thead>
        <tr>
          <th style="padding:8px;border:1px solid #e5e7eb;background:#dbeafe">อันดับ</th>
          <th style="padding:8px;border:1px solid #e5e7eb;background:#dbeafe">ชื่อร้าน</th>
          <th style="padding:8px;border:1px solid #e5e7eb;background:#dbeafe">จังหวัด</th>
          <th style="padding:8px;border:1px solid #e5e7eb;background:#dbeafe">ประเภทร้าน</th>
          <th style="padding:8px;border:1px solid #e5e7eb;background:#dbeafe">คะแนนเฉลี่ย</th>
          <th style="padding:8px;border:1px solid #e5e7eb;background:#dbeafe">จำนวนผู้รีวิว</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </div>

  <div class="box">
    <b>คำที่พบบ่อย (Top 12)</b>
    <div class="muted" style="margin-top:6px">${w.hasReviewText ? "คำนวณจาก ReviewText" : "คำนวณจากชื่อร้าน + ประเภทร้าน (ไฟล์ไม่มี ReviewText)"}</div>
    <table>
      <thead>
        <tr>
          <th style="padding:8px;border:1px solid #e5e7eb;background:#ffedd5">อันดับ</th>
          <th style="padding:8px;border:1px solid #e5e7eb;background:#ffedd5">คำ</th>
          <th style="padding:8px;border:1px solid #e5e7eb;background:#ffedd5">ความถี่</th>
        </tr>
      </thead>
      <tbody>${wordsHtml}</tbody>
    </table>
  </div>

  <div style="margin-top:16px" class="muted">
    ผู้จัดทำ: นายวุฒิพงศ์ นามรินทร์ (ทำเว็บไซต์) • นางสาวปรินทร แซ่เง่า (วิเคราะห์ข้อมูล)
  </div>
</body></html>`;
  }

  function bootstrapCurrentPage(){
    const page = document.body?.dataset?.page || "";
    if(page === "overview"){
      renderOverviewPage();
    }else if(page === "charts"){
      const stores = aggregateStores(RAW);
      initChartsFilters(stores);
      renderChartsPage();
    }
  }

  async function start(){
    try{
      await loadData();
      bootstrapCurrentPage();
    }catch(_){
      // file picker UI already shown
    }
  }

  // ===== expose =====
  window.RestoApp = {
    start,
    ensureReady: async ()=>{ await loadData(); return RAW; },
    renderOverviewPage,
    initCharts: async ()=>{ await loadData(); const stores=aggregateStores(RAW); initChartsFilters(stores); renderChartsPage(); },
  };
})();