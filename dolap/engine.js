/* Kombin Dolabı — telefonda çalışan motor (internetsiz, sınırsız)
   1) tanı(): MobileCLIP-S0 görüntü modeli + önceden hesaplanmış etiket vektörleri
   2) kombinle(): renk uyumu, ortam, hava, stil ve trend kurallarıyla puanlayan kombin üretici */
(function(){
"use strict";
const TYPE_TR={tisort:"tişört",gomlek:"gömlek",bluz:"bluz",kazak:"kazak",sweatshirt:"sweatshirt",kot:"kot pantolon",pantolon:"pantolon",sort:"şort",esofman:"eşofman altı",tayt:"tayt",etek:"etek",elbise:"elbise",ceket:"ceket",blazer:"blazer ceket",mont:"mont / kaban",spor:"spor ayakkabı",topuklu:"topuklu ayakkabı",sandalet:"sandalet",babet:"babet",klasik:"klasik ayakkabı",bot:"bot",elcantasi:"el çantası",sirt:"sırt çantası",clutch:"clutch çanta",saat:"saat",gozluk:"güneş gözlüğü",kemer:"kemer",sapka:"şapka",cuzdan:"cüzdan",kravat:"kravat",taki:"takı",atki:"atkı / şal"};
const TYPE_CAT={tisort:"Üst",gomlek:"Üst",bluz:"Üst",kazak:"Üst",sweatshirt:"Üst",kot:"Alt",pantolon:"Alt",sort:"Alt",esofman:"Alt",tayt:"Alt",etek:"Alt",elbise:"Elbise",ceket:"Dış giyim",blazer:"Dış giyim",mont:"Dış giyim",spor:"Ayakkabı",topuklu:"Ayakkabı",sandalet:"Ayakkabı",babet:"Ayakkabı",klasik:"Ayakkabı",bot:"Ayakkabı",elcantasi:"Çanta",sirt:"Çanta",clutch:"Çanta",saat:"Aksesuar",gozluk:"Aksesuar",kemer:"Aksesuar",sapka:"Aksesuar",cuzdan:"Aksesuar",kravat:"Aksesuar",taki:"Aksesuar",atki:"Aksesuar"};
const COLOR_TR={siyah:"siyah",beyaz:"beyaz",gri:"gri",lacivert:"lacivert",mavi:"mavi",kahverengi:"kahverengi",bej:"bej",krem:"krem",kirmizi:"kırmızı",bordo:"bordo",pembe:"pembe",mor:"mor",yesil:"yeşil",haki:"haki",sari:"sarı",turuncu:"turuncu",desenli:"desenli / çok renkli"};
const NEUTRAL=new Set(["siyah","beyaz","gri","lacivert","bej","krem","kahverengi","haki"]);
const SEASONS=["Yazlık","Kışlık","Ara mevsim","Dört mevsim"];

/* ---------- renk adı eşleme (Gemini veya kullanıcı metninden) ---------- */
function colorCode(t){t=String(t||"").toLocaleLowerCase("tr");if(!t)return"";
  const R=[["lacivert","lacivert"],["bordo","bordo"],["navy","lacivert"],["kahve","kahverengi"],["camel","kahverengi"],["taba","kahverengi"],["konyak","kahverengi"],["bej","bej"],["krem","krem"],["ekru","krem"],["kırık beyaz","krem"],["beyaz","beyaz"],["siyah","siyah"],["antrasit","gri"],["gri","gri"],["füme","gri"],["haki","haki"],["zeytin","haki"],["mavi","mavi"],["indigo","lacivert"],["denim","mavi"],["kırmızı","kirmizi"],["pembe","pembe"],["pudra","pembe"],["fuşya","pembe"],["mor","mor"],["lila","mor"],["lavanta","mor"],["yeşil","yesil"],["zümrüt","yesil"],["mint","yesil"],["sarı","sari"],["hardal","sari"],["turuncu","turuncu"],["kiremit","turuncu"],["desen","desenli"],["çok renk","desenli"],["çizgili","desenli"],["ekose","desenli"],["çiçek","desenli"]];
  for(const [k,v] of R)if(t.includes(k))return v;return""}
function typeCode(t,cat){t=String(t||"").toLocaleLowerCase("tr");
  if(TYPE_TR[t])return t;
  for(const [k,v] of Object.entries(TYPE_TR))if(t.includes(v.split(" ")[0]))return k;
  const C={"Üst":"tisort","Alt":"pantolon","Elbise":"elbise","Dış giyim":"ceket","Ayakkabı":"spor","Çanta":"elcantasi","Aksesuar":"taki"};return C[cat]||"tisort"}
function seasonNorm(v){v=String(v||"").toLocaleLowerCase("tr");return v.includes("yaz")?"Yazlık":v.includes("kış")||v.includes("kis")?"Kışlık":v.includes("ara")?"Ara mevsim":v.includes("dört")||v.includes("dort")||v.includes("4")?"Dört mevsim":""}

/* ---------- 1) Tanıyıcı ---------- */
let sessP=null,protos=null;
async function load(){
  if(sessP)return sessP;
  sessP=(async()=>{
    if(!window.ort)await new Promise((res,rej)=>{const s=document.createElement("script");s.src="ort/ort.wasm.min.js";s.onload=res;s.onerror=()=>rej(new Error("ort"));document.head.appendChild(s)});
    /* .mjs ve .wasm dosyalarını kendimiz okuyoruz: Android WebView bunları yanlış MIME türüyle sunabilir */
    const [js,bin]=await Promise.all([fetch("ort/ort-wasm-simd-threaded.mjs").then(r=>{if(!r.ok)throw new Error("ort mjs");return r.text()}),fetch("ort/ort-wasm-simd-threaded.wasm").then(r=>{if(!r.ok)throw new Error("ort wasm");return r.arrayBuffer()})]);
    ort.env.wasm.wasmPaths={mjs:URL.createObjectURL(new Blob([js],{type:"text/javascript"})),wasm:new URL("ort/ort-wasm-simd-threaded.wasm",location.href).href};
    ort.env.wasm.wasmBinary=bin;ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
    const [s,p]=await Promise.all([ort.InferenceSession.create("model/vision.onnx",{executionProviders:["wasm"],graphOptimizationLevel:"all"}),fetch("model/protos.json").then(r=>r.json())]);
    protos=p;return s})();
  sessP.catch(()=>{sessP=null});return sessP}
function imgLoad(src){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src})}
const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
function soft(e,P){const sc=Object.entries(P).map(([k,p])=>[k,Math.exp(100*dot(e,p))]);const Z=sc.reduce((a,b)=>a+b[1],0)||1;return sc.map(([k,v])=>[k,v/Z]).sort((a,b)=>b[1]-a[1])}
/* piksellerden baskın renk (arka planı kenardan tahmin edip dışlar) */
const NAMED={siyah:[20,20,22],beyaz:[245,245,242],gri:[128,128,130],lacivert:[30,40,80],mavi:[60,110,190],kahverengi:[110,70,40],bej:[215,195,160],krem:[240,232,210],kirmizi:[200,30,35],bordo:[110,20,35],pembe:[235,150,180],mor:[110,60,140],yesil:[40,130,70],haki:[110,110,60],sari:[235,205,50],turuncu:[235,120,40]};
const lin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};
function lab(r,g,b){r=lin(r);g=lin(g);b=lin(b);let x=(r*.4124+g*.3576+b*.1805)/.95047,y=r*.2126+g*.7152+b*.0722,z=(r*.0193+g*.1192+b*.9505)/1.08883;const f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;x=f(x);y=f(y);z=f(z);return[116*y-16,500*(x-y),200*(y-z)]}
const NL=Object.entries(NAMED).map(([k,v])=>[k,lab(...v)]);
const d2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
function pixelColors(data,w,h){const px=(x,y)=>{const i=(y*w+x)*4;return lab(data[i],data[i+1],data[i+2])};
  const border=[];for(let x=0;x<w;x+=Math.max(1,w>>5))border.push(px(x,0),px(x,h-1));for(let y=0;y<h;y+=Math.max(1,h>>5))border.push(px(0,y),px(w-1,y));
  const votes={},step=Math.max(1,Math.floor(Math.min(w,h)/60)),lim=border.length*.15;
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){const L=px(x,y);let near=0;for(const b of border)if(d2(L,b)<60&&++near>lim)break;if(near>lim)continue;
    const wt=1.5-Math.min(1,Math.hypot(x/w-.5,y/h-.5)*1.6);let best,bd=1e9;for(const [k,v] of NL){const d=d2(L,v);if(d<bd){bd=d;best=k}}votes[best]=(votes[best]||0)+wt}
  const tot=Object.values(votes).reduce((a,b)=>a+b,0)||1;const o={};for(const k in votes)o[k]=votes[k]/tot;return o}
const SEASON_DEF={sort:"Yazlık",sandalet:"Yazlık",tisort:"Yazlık",kazak:"Kışlık",mont:"Kışlık",bot:"Kışlık",atki:"Kışlık",ceket:"Ara mevsim",sweatshirt:"Ara mevsim",blazer:"Dört mevsim"};
const SEASON_FLEX=new Set(["elbise","etek","bluz","gomlek","ceket","sweatshirt","pantolon","sapka"]);
async function tani(src){
  const s=await load(),im=await imgLoad(src);
  const S=256,k=S/Math.min(im.width,im.height),w=Math.round(im.width*k),h=Math.round(im.height*k);
  const c=document.createElement("canvas");c.width=S;c.height=S;const g=c.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";
  g.drawImage(im,(S-w)/2,(S-h)/2,w,h);const d=g.getImageData(0,0,S,S).data;
  const f=new Float32Array(3*S*S);for(let i=0;i<S*S;i++){f[i]=d[i*4]/255;f[S*S+i]=d[i*4+1]/255;f[2*S*S+i]=d[i*4+2]/255}
  const out=await s.run({pixel_values:new ort.Tensor("float32",f,[1,3,S,S])});
  let e=Array.from(out.image_embeds.data);const n=Math.hypot(...e);e=e.map(x=>x/n);
  const ty=soft(e,protos.types),type=ty[0][0];
  /* renk: model olasılığı + piksel oyları (tam görüntüden) */
  const c2=document.createElement("canvas"),W=Math.min(160,im.width),H=Math.round(im.height*W/im.width);c2.width=W;c2.height=H;const g2=c2.getContext("2d",{willReadFrequently:true});g2.drawImage(im,0,0,W,H);
  const pc=pixelColors(g2.getImageData(0,0,W,H).data,W,H);
  const col=soft(e,protos.colors).map(([k,v])=>[k,v+.35*(pc[k]||0)]).sort((a,b)=>b[1]-a[1]);
  let color=col[0][0];if(col[1]&&col[1][1]>col[0][1]*.8&&!NEUTRAL.has(col[0][0])&&!NEUTRAL.has(col[1][0]))color="desenli";
  let season=SEASON_DEF[type]||"Dört mevsim";
  if(SEASON_FLEX.has(type)){const ss=soft(e,protos.season);if(ss[0][1]>.6)season=ss[0][0]}
  const style=soft(e,protos.style)[0][0];
  return{type,cat:TYPE_CAT[type],color,season,style,desc:`${COLOR_TR[color]} ${TYPE_TR[type]}`,conf:+ty[0][1].toFixed(2)}}

/* ---------- 2) Kombin motoru ---------- */
const OCC={
 "Günlük":{tisort:2,sweatshirt:2,kot:3,spor:3,ceket:1,gomlek:1,etek:1,elbise:1,sirt:1,sapka:1,gozluk:1,topuklu:-2,clutch:-3,kravat:-3,blazer:0,esofman:0,klasik:-1},
 "İş / ofis":{gomlek:3,bluz:2,kazak:1,pantolon:3,etek:2,elbise:1,blazer:3,klasik:3,babet:2,topuklu:1,elcantasi:2,saat:2,kemer:1,kot:0,spor:-1,sweatshirt:-2,esofman:-4,sort:-4,tayt:-3,sandalet:-2,sirt:-1,clutch:-2,sapka:-2,tisort:-1},
 "Akşam yemeği":{elbise:3,gomlek:2,bluz:2,blazer:2,etek:2,pantolon:2,topuklu:3,klasik:2,clutch:3,taki:2,kot:1,esofman:-4,sort:-3,sweatshirt:-3,spor:-1,sirt:-3,sapka:-2,tayt:-3},
 "Randevu":{elbise:3,bluz:2,gomlek:2,etek:2,kot:2,ceket:1,topuklu:2,babet:2,spor:1,clutch:2,taki:2,esofman:-4,sweatshirt:-2,sirt:-2,tayt:-2},
 "Davet / düğün":{elbise:4,blazer:3,gomlek:2,pantolon:2,etek:2,topuklu:3,klasik:3,clutch:3,taki:3,kravat:2,kot:-3,tisort:-3,sweatshirt:-4,esofman:-5,sort:-4,spor:-3,sirt:-4,sapka:-3,tayt:-4,bot:-1},
 "Spor / aktif":{tisort:3,sweatshirt:3,esofman:3,tayt:3,sort:2,spor:4,sirt:2,sapka:2,gomlek:-3,blazer:-4,elbise:-4,etek:-3,topuklu:-5,klasik:-4,clutch:-5,babet:-3,kravat:-5,taki:-3},
 "Seyahat":{tisort:2,sweatshirt:3,kazak:2,kot:2,pantolon:1,esofman:1,spor:3,ceket:2,sirt:3,sapka:1,gozluk:1,topuklu:-4,clutch:-4,kravat:-4,elbise:0},
 "Hafta sonu brunch":{elbise:2,bluz:2,gomlek:2,tisort:1,kot:2,etek:2,spor:2,babet:2,sandalet:1,elcantasi:2,gozluk:2,blazer:1,esofman:-2,clutch:-1,kravat:-3}};
const OCC_NOUN={"Günlük":"günlük stil","İş / ofis":"ofis şıklığı","Akşam yemeği":"akşam şıklığı","Randevu":"randevu kombini","Davet / düğün":"davet kombini","Spor / aktif":"aktif gün","Seyahat":"yol kombini","Hafta sonu brunch":"brunch stili"};
function wxKey(w){w=String(w);return w.includes("Sıcak")?"sicak":w.includes("Ilık")?"ilik":w.includes("Serin")?"serin":w.includes("Soğuk")?"soguk":w.includes("Yağmur")?"yagmur":"ilik"}
const WX={sicak:{"Yazlık":1,"Dört mevsim":0,"Ara mevsim":-2,"Kışlık":-9},ilik:{"Yazlık":0,"Dört mevsim":0,"Ara mevsim":.5,"Kışlık":-3},serin:{"Yazlık":-3,"Dört mevsim":0,"Ara mevsim":1,"Kışlık":.5},soguk:{"Yazlık":-9,"Dört mevsim":0,"Ara mevsim":-.5,"Kışlık":1.5},yagmur:{"Yazlık":-4,"Dört mevsim":0,"Ara mevsim":1,"Kışlık":.5}};
const WX_TYPE={sicak:{sort:1,sandalet:1.5,kazak:-9,mont:-9,bot:-4,atki:-9,sweatshirt:-3,esofman:-1},soguk:{sort:-9,sandalet:-9,mont:2,bot:2,atki:1.5,kazak:1.5,tisort:-1},yagmur:{sandalet:-6,babet:-2,topuklu:-2,bot:2,mont:1.5,ceket:1,sort:-4},serin:{sandalet:-4,sort:-4,kazak:1,ceket:1,sweatshirt:1,bot:1},ilik:{mont:-3,atki:-2}};
const STYLE_PREF={"Minimal":["minimal"],"Şık / klasik":["klasik","şık"],"Sokak stili":["sokak","sportif"],"Bohem":["bohem","romantik"],"Sportif":["sportif","sokak"],"Romantik":["romantik","bohem"]};
const GOOD=[["pembe","bordo"],["pembe","kirmizi"],["mavi","turuncu"],["haki","turuncu"],["mor","yesil"],["sari","mor"],["bordo","yesil"],["mavi","sari"],["kirmizi","bordo"],["turuncu","pembe"]];
/* 2026-27 kış trendleri: sıcak kahveler siyahın yerini alıyor, değerli taş tonları aksan, spor ve şık parçaların karışımı */
const TREND_COL=new Set(["kahverengi","bordo","krem","bej","yesil","mor","haki"]);
const accentOf=i=>{if(i.type==="kot"&&(i.color==="mavi"||i.color==="lacivert"))return null;return NEUTRAL.has(i.color)?null:i.color||null};
function scoreLook(L,ctx){let s=0;const notes=[];
  for(const i of L){s+=(OCC[ctx.occ]||{})[i.type]||0;s+=(WX[ctx.wx][i.season||"Dört mevsim"]??0);s+=(WX_TYPE[ctx.wx]||{})[i.type]||0;
    const sp=STYLE_PREF[ctx.sty];if(sp&&sp.includes(i.style))s+=1;}
  const acc=L.map(accentOf).filter(Boolean),uniq=[...new Set(acc)];
  if(uniq.length===0){s+=ctx.sty==="Cesur / renkli"?-1:1;notes.push("neutral")}
  else if(uniq.length===1){s+=2;notes.push("oneaccent:"+uniq[0])}
  else if(uniq.length===2){const ok=GOOD.some(([a,b])=>(a===uniq[0]&&b===uniq[1])||(a===uniq[1]&&b===uniq[0]));s+=ok?1.5:(ctx.sty==="Cesur / renkli"?0:-2.5);notes.push(ok?"pair:"+uniq.join(","):"clash")}
  else s-=ctx.sty==="Cesur / renkli"?1:4;
  if(acc.includes("desenli")&&acc.filter(x=>x==="desenli").length>1)s-=3;
  const cols=L.filter(i=>TYPE_CAT[i.type]!=="Aksesuar").map(i=>i.color);
  if(cols.length>=3&&new Set(cols).size===1&&cols[0]!=="siyah")s+=1,notes.push("tonal");
  const tr=L.filter(i=>TREND_COL.has(i.color)).length;s+=Math.min(1.5,tr*.5);if(tr)notes.push("trendcol");
  const sporty=L.some(i=>i.type==="spor"),dressy=L.some(i=>["blazer","elbise","etek","gomlek"].includes(i.type));
  if(sporty&&dressy&&["Günlük","Hafta sonu brunch","Randevu","Seyahat"].includes(ctx.occ)){s+=1;notes.push("mix")}
  return{s,notes}}
function pickBest(pool,base,ctx,jit){let best=null,bs=-1e9;for(const i of pool){const r=scoreLook([...base,i],ctx).s+Math.random()*jit;if(r>bs){bs=r;best=i}}return best}
function kombinle(items,ctx0,n=3){
  const ctx={occ:ctx0.occ,wx:wxKey(ctx0.wx),sty:ctx0.sty};
  const by=c=>items.filter(i=>(i.cat||TYPE_CAT[i.type])===c);
  const fits=i=>((OCC[ctx.occ]||{})[i.type]||0)>-4&&(WX[ctx.wx][i.season||"Dört mevsim"]??0)>-9&&(((WX_TYPE[ctx.wx]||{})[i.type]||0)>-9);
  const tops=by("Üst").filter(fits),bots=by("Alt").filter(fits),dresses=by("Elbise").filter(fits);
  const shoes=by("Ayakkabı").filter(fits),outer=by("Dış giyim").filter(fits),bags=by("Çanta").filter(fits),acc=by("Aksesuar").filter(fits);
  const bases=[];for(const t of tops)for(const b of bots)bases.push([t,b]);for(const d of dresses)bases.push([d]);
  const jit=.9,needOuter=["soguk","yagmur","serin"].includes(ctx.wx),cands=[];
  for(const base of bases){let L=[...base];
    if(shoes.length){const sh=pickBest(shoes,L,ctx,jit);if(sh)L.push(sh)}
    if(outer.length){const o=pickBest(outer,L,ctx,jit);const gain=scoreLook([...L,o],ctx).s-scoreLook(L,ctx).s;if(needOuter||gain>1.5)L.push(o)}
    if(bags.length&&ctx.occ!=="Spor / aktif"){const b=pickBest(bags,L,ctx,jit);if(scoreLook([...L,b],ctx).s-scoreLook(L,ctx).s>-0.5)L.push(b)}
    if(acc.length){const a=pickBest(acc,L,ctx,jit);if(scoreLook([...L,a],ctx).s-scoreLook(L,ctx).s>0.5)L.push(a)}
    const r=scoreLook(L,ctx);cands.push({L,s:r.s+Math.random()*jit*1.5,notes:r.notes})}
  cands.sort((a,b)=>b.s-a.s);
  const used=new Set(),out=[];
  for(const c of cands){const core=c.L.filter(i=>["Üst","Alt","Elbise"].includes(i.cat||TYPE_CAT[i.type]));if(core.some(i=>used.has(i.id)))continue;core.forEach(i=>used.add(i.id));out.push(c);if(out.length>=n)break}
  if(out.length<n)for(const c of cands){if(out.includes(c))continue;const sig=c.L.map(i=>i.id).sort().join();if(out.some(o=>o.L.map(i=>i.id).sort().join()===sig))continue;out.push(c);if(out.length>=n)break}
  return out.map(c=>describe(c,ctx,ctx0))}
const cap=s=>s.charAt(0).toLocaleUpperCase("tr")+s.slice(1);
const ct=c=>COLOR_TR[c]||c;
function describe(c,ctx,ctx0){const L=c.L,core=L.filter(i=>["Üst","Alt","Elbise"].includes(i.cat||TYPE_CAT[i.type]));
  const cols=[...new Set(core.map(i=>i.color).filter(Boolean))].slice(0,2);
  const title=cap((cols.length?cols.map(ct).join(" & ")+" ":"")+OCC_NOUN[ctx0.occ]||"kombin");
  const nm=i=>`${ct(i.color)} ${TYPE_TR[i.type]}`.trim();
  const why=[];const acc=c.notes.find(n=>n.startsWith("oneaccent:")),pair=c.notes.find(n=>n.startsWith("pair:"));
  if(core.length===2)why.push(`${cap(nm(core[0]))} ile ${nm(core[1])} ${acc?"nötr bir zemin üzerinde "+ct(acc.split(":")[1])+" ile tek bir renk vurgusu yapıyor":pair?ct(pair.split(":")[1].split(",")[0])+" ve "+ct(pair.split(":")[1].split(",")[1])+" birbirini tamamlayan bir ikili":"dengeli, nötr bir temel oluşturuyor"}.`);
  else if(core.length===1)why.push(`${cap(nm(core[0]))} tek parçada bütün bir görünüm sağlıyor${acc?", "+ct(acc.split(":")[1])+" tonu kombinin odak noktası":""}.`);
  const ext=L.filter(i=>!core.includes(i));if(ext.length)why.push(`${cap(ext.map(nm).join(", "))} ${ctx0.occ.toLocaleLowerCase("tr")} için doğru tamamlayıcı.`);
  if(c.notes.includes("tonal"))why.push("Aynı renk ailesinde kalmak boyu uzun ve derli toplu gösteriyor.");
  if(c.notes.includes("mix"))why.push("Spor ayakkabıyla şık parçaları buluşturmak bu sezonun en güçlü trendlerinden.");
  else if(c.notes.includes("trendcol"))why.push("Kahve, krem ve değerli taş tonları (bordo, zümrüt, mor) bu sezon öne çıkıyor.");
  const has=t=>L.some(i=>i.type===t);
  const TIPS=[[()=>has("gomlek")&&(has("pantolon")||has("kot")),"Gömleğin yalnızca önünü bele sok (yarım tuck); bel çizgisi belirginleşir, rahat görünür."],[()=>has("kot")&&(has("spor")||has("babet")||has("klasik")),"Kot paçasını bir kez kıvırıp bileği göster; ayakkabı öne çıkar."],[()=>has("blazer"),"Blazerın kollarını hafifçe sıva ya da omzuna al; resmiyeti azaltır."],[()=>has("elbise")&&has("spor"),"Elbiseye spor ayakkabı eklerken çorabı görünmez seç, çizgi temiz kalsın."],[()=>has("elbise")&&has("mont"),"Elbisenin üstüne montu açık giy; elbisenin rengi ve hareketi görünsün."],[()=>has("kazak")&&(has("etek")||has("pantolon")),"Kalın kazağı önden hafifçe içeri sok ya da kemerle; siluet kaybolmasın."],[()=>has("sweatshirt"),"Sweatshirtın altından gömlek yakası çıkarmak sade kombini hemen zenginleştirir."],[()=>has("etek")&&has("bot"),"Etek ve bot arasında az bir ten ya da opak çorap bırak; oran dengelenir."],[()=>has("tisort"),"Tişörtün kollarını bir kez kıvır; daha bakımlı görünür."],[()=>true,"Aksesuarları tek bir metal tonunda (altın ya da gümüş) tut; görünüm bütünleşir."]];
  const tip=TIPS.find(([f])=>f())[1];
  let add="";const cats=new Set(L.map(i=>i.cat||TYPE_CAT[i.type]));
  if(!cats.has("Ayakkabı"))add=ctx.occ==="İş / ofis"||ctx.occ==="Davet / düğün"?"Nötr tonda klasik bir ayakkabı ya da stiletto":"Beyaz deri spor ayakkabı; neredeyse her kombine uyar";
  else if(["soguk","yagmur"].includes(ctx.wx)&&!cats.has("Dış giyim"))add="Camel ya da koyu kahve uzun bir kaban";
  else if(!c.notes.some(n=>n.startsWith("oneaccent")||n.startsWith("pair"))&&ctx0.sty!=="Minimal")add="Renk katmak için bordo ya da zümrüt yeşili bir çanta veya atkı";
  else if(!cats.has("Çanta")&&ctx.occ!=="Spor / aktif")add="Orta boy, yapılı bir kahverengi deri çanta";
  return{title,items:L.map(i=>i.id),why:why.join(" "),tip,add}}

window.Motor={tani,load,kombinle,TYPE_TR,TYPE_CAT,COLOR_TR,SEASONS,colorCode,typeCode,seasonNorm};
})();
