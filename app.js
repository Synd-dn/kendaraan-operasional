// Tampilan dan rumus. Data dibaca lewat bukaData() di data.js.
{
const $=i=>document.getElementById(i),N=(x,d=0)=>x.toLocaleString('id-ID',{maximumFractionDigits:d}),R=x=>x<100?Math.floor(x+1e-6):Math.floor(x/10)*10;
const C=[['Plastik / baju','#e5323e',[[20,15,2,.1],[25,20,2,.2],[25,20,3,.2],[30,25,6,.6]],2],['Kardus kecil','#f2b13c',[[15,10,8,.3],[20,15,10,.5],[25,15,10,.7]],2],['Kardus sedang','#6b7a8c',[[30,20,15,1.5],[35,25,20,2.5]],0],['Kardus besar','#8f6244',[[40,30,25,5],[50,40,30,8],[60,40,40,12]],0]];
const M=['Full plastik','Full kardus kecil','Full kardus sedang','Full kardus besar','Campur'],D=['Panjang (cm)','Lebar (cm)','Tinggi (cm)'];
const K=[['L','Panjang muatan (cm)',.5],['W','Lebar muatan (cm)',.5],['T','Tinggi muatan (cm)',.5],['F','Ruang terisi (%)',1],['G','Berat total maksimal (kg)',10],['B','Berat kosong (kg)',10],['X','Berat box (kg)',10],['S','Berat supir (kg)',1]];
const ln=(u,t)=>`<a href="${u}">${t}</a>`,nmr='https://www.capellaisuzu.co.id/elf-nmr',kar='https://www.kargo.tech/post/kenali-berbagai-jenis-volume-dan-kapasitas-muatan-truk-1';
const box=(a,b,d,e)=>[['Ukuran box ('+ln(kar,'Kargo Tech')+')',a],['Kapasitas yang disebut Kargo Tech',b],['Berat box, perkiraan',d],['Supir, perkiraan','65 kg'],['Ruang terisi, perkiraan','80%'],['Porsi, ukuran, dan berat paket','Perkiraan']];
const V=[
{n:'Gran Max',t:'Gran Max Blind Van',c:[204.5,158.5,118.5,80,2000,1280,0,65],
 a:[['Panjang × lebar × tinggi','4.045 × 1.665 × 1.900 mm'],['Jarak sumbu roda','2.650 mm'],['Jarak pijak depan / belakang','1.460 / 1.440 mm'],['Jarak ke tanah','165 mm'],['Berat total (GVW)','2.000 kg'],['Kursi','2 orang']],h:'Resmi dari website Daihatsu',
 p:'Sumber: '+ln('https://daihatsu.co.id/en/tips-and-event/tips-sahabat/detail-content/harga-gran-max-blind-van/','Daihatsu Indonesia')+'. Berat total sudah termasuk mobil, supir, dan muatan.',
 b:[['Ruang kargo ('+ln('https://www.autofun.co.id/berita/6-hal-menarik-daihatsu-gran-max-blind-van-disukai-perusahaan-kargo-72920','Autofun')+')','2.045 × 1.585 × 1.185 mm'],['Daya angkut ('+ln('https://www.gridoto.com/read/224301046/empat-alasan-pedagang-kuliner-wajib-punya-daihatsu-gran-max-blind-van?page=all','GridOto')+')','720 kg'],['Berat kosong, hitungan 2.000 − 720','1.280 kg'],['Supir, perkiraan','65 kg'],['Ruang terisi, perkiraan','80%'],['Porsi, ukuran, dan berat paket','Perkiraan']],q:''},
{n:'CDE engkel',t:'Truk CDE box, 4 ban',c:[300,160,160,80,5100,1864,500,65],d:[4700,1835,2490,3095],
 a:[['Panjang × lebar × tinggi','4.700 × 1.835 × 2.205 mm'],['Jarak sumbu roda','2.490 mm'],['Berat kosong tanpa box','1.864 kg'],['Berat total (GVW)','5.100 kg']],h:'Acuan: Isuzu Elf NLR',
 p:'Sumber: '+ln('https://www.dealerisuzu-jakarta.id/elf/elf-nlr','dealer Isuzu Jakarta')+'. Ukuran sasis dan kabin, belum termasuk box. Merek lain bisa beda.',b:box('300 × 160 × 160 cm','1,5 ton','500 kg'),q:'Sumber lain menyebut kapasitas CDE sampai 2,5 ton. Pakai angka di buku KIR.'},
{n:'CDD',t:'Truk CDD box, 6 ban',c:[450,200,200,80,8250,2542,800,65],d:[6435,1920,3360,4830],w:1,
 a:[['Panjang × lebar','6.435 × 1.920 mm'],['Jarak sumbu roda','3.360 mm'],['Belakang kabin ke ujung sasis','4.830 mm'],['Jarak ke tanah','220 mm'],['Berat kosong tanpa box','2.542 kg'],['Berat total (GVW)','8.250 kg']],h:'Acuan: Isuzu Elf NMR',
 p:'Sumber: '+ln(nmr,'Capella Isuzu')+'. Ukuran sasis dan kabin, belum termasuk box. Merek lain bisa beda.',b:box('450 × 200 × 200 cm','5 ton','800 kg'),q:'Volume box dari ukuran ini 18 m³, sedangkan sumbernya menulis 24 m³. Simulasi memakai hitungan dari ukurannya.'},
{n:'CDD Long',t:'Truk CDD Long box, 6 ban',c:[550,220,220,80,8250,2612,1000,65],d:[7545,1920,4175,5930],w:1,
 a:[['Panjang × lebar','7.545 × 1.920 mm'],['Jarak sumbu roda','4.175 mm'],['Belakang kabin ke ujung sasis','5.930 mm'],['Jarak ke tanah','220 mm'],['Berat kosong tanpa box','2.612 kg'],['Berat total (GVW)','8.250 kg']],h:'Acuan: Isuzu Elf NMR L',
 p:'Sumber: '+ln(nmr,'Capella Isuzu')+'. Ukuran sasis dan kabin, belum termasuk box. Merek lain bisa beda.',b:box('550 × 220 × 220 cm','6 ton','1.000 kg'),q:'Volume box dari ukuran ini 26,6 m³, sedangkan sumbernya menulis 43 m³. Muatan 6 ton juga melewati GVW truk acuan ini.'}];
const TG=()=>new Date().toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'long',year:'numeric'});
const PL=/^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/;let v=0,lt=1,car=[],sel='',want='',REC={},dr={},man={plat:'',cat:''},ready=false,store=null,busy=false,arm=false;
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),UK=['panjang_cm','lebar_cm','tinggi_cm','ruang_terisi_persen','berat_total_kg','berat_kosong_kg','berat_box_kg','berat_supir_kg'];
const FB=[[['Pertalite','Pertamax'],10],[['Biosolar','Dexlite'],7],[['Biosolar','Dexlite'],6],[['Biosolar','Dexlite'],5.5],[['Pertalite','Pertamax'],40]],HP={Pertalite:10000,Pertamax:15950,Biosolar:6800,Dexlite:23700};
let fu={},hp={},mo=false,ms='',MOT={},marm=false;const bz=()=>location.hash==='#bensin',MM=()=>mo&&bz(),fkey=()=>mo?ms||'#m':sel||'#'+v,fx=()=>(mo?MOT[ms]:REC[sel])?.x||{},price=j=>hp[j]??String(HP[j]);
const fload=()=>{const [t,l]=FB[mo?4:v],x=fx(),o=fu[fkey()]||{};let j=o.j||x.bbm;if(!t.includes(j))j=t[0];$('fj').innerHTML=t.map(a=>`<option>${a}</option>`).join('');$('fj').value=j;$('ka').value=o.a||'';$('kb').value=o.b||'';$('fl').value=o.l??x.kml??l;$('fh').value=price(j);['ya','yb','yl'].forEach(i=>$(i).value=o[i]||'');$('mp').value=o.mp??MOT[ms]?.plat??'';$('mn').value=o.mn??MOT[ms]?.cat??''};
const fkeep=()=>{const o={j:$('fj').value};[['a','ka'],['b','kb'],['l','fl'],['ya','ya'],['yb','yb'],['yl','yl'],...(mo?[['mp','mp'],['mn','mn']]:[])].forEach(([n,i])=>o[n]=$(i).value);fu[fkey()]=o};
$('tp').innerHTML=V.map((a,i)=>`<option value="${i}">${a.n}</option>`).join('');
$('veh').innerHTML='<button type="button" id="v0">Gran Max</button><button type="button" id="v1">Truk</button><button type="button" id="v2">Motor</button>';
$('tt').innerHTML=[1,2,3].map(i=>`<button type="button" id="t${i}">${V[i].n}</button>`).join('');
$('cmp').innerHTML=V.map((a,i)=>`<button type="button" id="q${i}"><span>${a.n}<small></small></span><i id="qi${i}"></i><b id="qb${i}"></b></button>`).join('');
$('pre').innerHTML=M.map((m,i)=>`<button type="button" id="m${i}">${m}</button>`).join('');
$('car').innerHTML=K.map(a=>`<div id="f${a[0]}"><label for="${a[0]}">${a[1]}</label><input autocomplete="off" type="number" inputmode="decimal" id="${a[0]}" step="${a[2]}" aria-describedby="er2"></div>`).join('')+'<p id="er2" class="err" aria-live="polite" style="grid-column:1/-1"></p>';
let op=-1,full100=false;$('cat').innerHTML=C.map((c,i)=>`<div class="k" id="k${i}" style="--c:${c[1]}"><div class="kr" id="r${i}"><div><label for="p${i}" style="margin:0;color:inherit;font-size:16px;font-weight:700">${c[0]}</label><small id="i${i}"></small></div><input autocomplete="off" type="range" id="p${i}" min="0" max="100"><output id="o${i}" for="p${i}"></output><button type="button" id="u${i}" aria-controls="e${i}">Ubah ukuran</button></div>
<div class="kd" id="e${i}"><div class="g"><div><label for="s${i}">Ukuran (cm)</label><select autocomplete="off" id="s${i}">${c[2].map((q,j)=>`<option value="${j}">${q[0]} × ${q[1]} × ${q[2]}</option>`).join('')}<option value="x">Isi sendiri</option></select></div><div><label for="d${i}3">Berat per paket (kg)</label><input autocomplete="off" type="number" inputmode="decimal" step="0.05" id="d${i}3" aria-describedby="er"></div></div>
<div class="g" id="x${i}" style="margin-top:12px">${D.map((t,j)=>`<div><label for="d${i}${j}">${t}</label><input autocomplete="off" type="number" inputmode="decimal" step="0.5" id="d${i}${j}" aria-describedby="er"></div>`).join('')}</div></div></div>`).join('');
const ids=['h',...C.flatMap((c,i)=>['p'+i,'s'+i,'d'+i+0,'d'+i+1,'d'+i+2,'d'+i+3])];
const key=r=>r&&JSON.stringify([r.v,r.plat,r.cat,r.c.map(Number)]);
const load=()=>{const r=sel&&(dr[sel]||REC[sel]);if(r)v=r.v;if(v)lt=v;K.forEach((a,j)=>$(a[0]).value=(r?r.c:car[v])[j]);const m=r||man;$('plat').value=m.plat;$('note').value=m.cat;fload()};
const now=()=>({v,plat:$('plat').value,cat:$('note').value,c:K.map(a=>$(a[0]).value)});
const save=()=>{const r=now();if(sel){if(key(r)===key(REC[sel]))delete dr[sel];else dr[sel]=r}else{car[v]=r.c;man={plat:r.plat,cat:r.cat}}};
const def=()=>{const o={k:0,v:0,h:'100',car:V.map(a=>a.c.map(String))};C.forEach((c,i)=>{o['p'+i]=[60,20,15,5][i]+'';o['s'+i]=c[3]+'';c[2][c[3]].forEach((y,j)=>o['d'+i+j]=y+'')});return o};
let k=0;const KEY='granmax-kapasitas-v1';
const get=()=>{save();const o={k,v,car,man,dr,fu,hp,mo,ms,sel:sel||want};ids.forEach(i=>o[i]=$(i).value);return o};
const set=o=>{k=o.k|0;if(k<0||k>4)k=0;v=o.v|0;if(!V[v])v=0;if(v)lt=v;
 const dc=V.map(a=>a.c.map(String));car=Array.isArray(o.car)?dc.map((a,i)=>a.map((x,j)=>typeof o.car[i]?.[j]==='string'?o.car[i][j]:x)):dc;
 if(!o.car)['L','W','T','F','G','B','','S'].forEach((n,j)=>{if(n&&typeof o[n]==='string')car[0][j]=o[n]});
 sel='';want=typeof o.sel==='string'?o.sel:'';dr={};
 if(o.dr&&typeof o.dr==='object')for(const i in o.dr){const r=o.dr[i];if(r&&V[r.v]&&Array.isArray(r.c)&&r.c.length===8)dr[i]={v:r.v,plat:String(r.plat),cat:String(r.cat),c:r.c.map(String)}}
 fu={};hp={};mo=!!o.mo;ms=typeof o.ms==='string'?o.ms:'';if(o.fu&&typeof o.fu==='object')for(const i in o.fu){const x=o.fu[i];if(x&&typeof x==='object')fu[i]={a:String(x.a??''),b:String(x.b??''),l:String(x.l??''),j:String(x.j??''),ya:String(x.ya??''),yb:String(x.yb??''),yl:String(x.yl??''),...(typeof x.mp==='string'?{mp:x.mp,mn:String(x.mn??'')}:{})}}
 if(o.hp&&typeof o.hp==='object')for(const j in HP)if(typeof o.hp[j]==='string')hp[j]=o.hp[j];
 man={plat:String(o.man?.plat||''),cat:String(o.man?.cat||'')};
 ids.forEach(i=>{if(typeof o[i]==='string')$(i).value=o[i]});let left=100;C.forEach((c,i)=>{const x=Math.min(left,+$('p'+i).value);$('p'+i).value=x;left-=x});load()};
const num=i=>$(i).value===''?NaN:+$(i).value;
function cells(x0,y0,w,t,h,pv,v){let cols;
 cols=Math.max(6,Math.round(w/11));const rows=Math.max(6,Math.round(t/8.3)),cw=w/cols,ch=t/rows,m=Math.round(cols*rows*h);let s='';
 for(let i=0;i<m;i++){const u=(i*.618034+.01)%1;let a=0,j=0;for(;j<3;j++){a+=pv[j]/v;if(u<a)break}while(!pv[j])j=(j+3)%4;
 s+=`<rect x="${x0+(i%cols)*cw+.5}" y="${y0+t-ch*(Math.floor(i/cols)+1)+.5}" width="${Math.max(0,cw-1)}" height="${Math.max(0,ch-1)}" fill="${C[j][1]}"/>`}return s}
const dm=(x1,x2,y,t)=>`<line class="d" x1="${x1}" x2="${x2}" y1="${y}" y2="${y}" marker-start="url(#t)" marker-end="url(#t)"/><text x="${(x1+x2)/2}" y="${y+15}" text-anchor="middle">${t}</text>`;
const wh=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#222" stroke="#777"/><circle cx="${x}" cy="${y}" r="${r*.45}" fill="#bbb"/>`;
const br=(x,y,w,t)=>`<rect x="${x}" y="${y}" width="${w}" height="${t}" fill="var(--con)" stroke="var(--ink)" stroke-width=".7"/>`;
const tyre=(x,w,h)=>`<rect x="${x}" y="${180-h}" width="${w}" height="${h}" rx="2" fill="#222" stroke="#777"/>`;
const DF='<defs><marker id="t" viewBox="0 0 2 8" refX="1" refY="4" markerWidth="2" markerHeight="8" orient="auto"><path d="M1 0V8" stroke="var(--line)" stroke-width="1.5"/></marker></defs>',gl=(a,b)=>`<line x1="${a}" x2="${b}" y1="180" y2="180" stroke="var(--ink)"/>`;
function pic(L,W,T,h,pv,vo){
 const z=V[v],cap=(v?'Box ':'Kargo ')+N(L*10)+' × '+N(W*10)+' × '+N(T*10)+' mm = '+N(L*W*T/1e6,2)+' m³';
 const top=(x,w)=>`<text x="40" y="22">${cap}</text><line class="d" x1="${x}" x2="${x+w}" y1="34" y2="34" marker-start="url(#t)" marker-end="url(#t)"/>`;
 let a,b;
 if(!v){const cw=Math.min(152,L*.7),ct=Math.min(88,T*.7),bw=Math.min(114,W*.7),y=140-ct;
  a=top(47,cw)+'<path d="M40 53Q40 47 46 47H224Q242 47 252 62L286 108Q320 114 323 132V168H40Z" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/><path d="M204 60H226Q236 60 242 68L268 106H204Z" fill="var(--con)" stroke="var(--ink)" stroke-width=".7"/>'+br(47,y,cw,ct)+cells(47,y,cw,ct,h,pv,vo)+'<text x="236" y="134" text-anchor="middle">Supir</text>'+wh(85,160,20)+wh(270.5,160,20)+gl(24,332)+'<line x1="178" y1="168" x2="178" y2="180" stroke="var(--red)" stroke-width="2"/><text x="178" y="195" text-anchor="middle">Ke tanah 165</text><line class="d" x1="340" y1="47" x2="340" y2="180" marker-start="url(#t)" marker-end="url(#t)"/><text x="345" y="118">1.900</text>'+dm(85,270.5,206,'Sumbu roda 2.650')+dm(40,323,234,'Panjang 4.045 mm');
  b=tyre(33,13,35)+tyre(134,13,35)+'<rect x="31.5" y="47" width="117" height="121" rx="6" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/>'+br(90-bw/2,y,bw,ct)+cells(90-bw/2,y,bw,ct,h,pv,vo)+gl(12,168)+dm(39.5,140.5,206,'Pijak roda 1.440')+dm(31.5,148.5,234,'Lebar 1.665 mm');
 }else{const [OL,OW,WB,CE]=z.d,cab=OL-CE,len=Math.max(OL,cab+L*10+40),m=Math.min(283/len,136/(950+T*10),130/Math.max(OW,W*10)),x0=40+(283-len*m)/2,xr=x0+len*m,xc=xr-cab*m,fl=180-950*m,cw=L*10*m,ct=T*10*m,bx=xc-20*m-cw,r=380*m,fx=xr-1080*m,rx=fx-WB*m,ch=180-2205*m,cb=180-430*m,bw=W*10*m,ow=OW*m;
  const cx=xc+6*m;
  a=top(bx,cw)+`<rect x="${x0}" y="${fl+30*m}" width="${xc-x0+20*m}" height="${210*m}" fill="var(--ink)"/><path d="M${cx} ${cb}V${ch+60*m}Q${cx} ${ch} ${cx+60*m} ${ch}H${xr-330*m}Q${xr-230*m} ${ch} ${xr-190*m} ${ch+110*m}L${xr-20*m} ${ch+900*m}Q${xr} ${ch+960*m} ${xr} ${ch+1050*m}V${cb}Z" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/><path d="M${cx+650*m} ${ch+190*m}H${xr-300*m}L${xr-140*m} ${ch+850*m}H${cx+650*m}Z" fill="var(--con)" stroke="var(--ink)" stroke-width=".7"/>`+br(bx,fl-ct,cw,ct)+cells(bx,fl-ct,cw,ct,h,pv,vo)+`<rect x="${bx}" y="${fl-ct}" width="${cw}" height="${ct}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`+wh(rx,180-r,r)+wh(fx,180-r,r)+gl(24,340)+dm(rx,fx,196,'Sumbu roda '+N(WB))+dm(x0,xr,230,'Panjang sasis '+N(OL)+' mm');
  const tw=200*m,q=ow/2-60*m;
  b=(z.w?[-q,-q+tw+2,q-2*tw-2,q-tw]:[-q,q-tw]).map(x=>tyre(90+x,tw,2*r)).join('')+`<rect x="${90-ow/2+60*m}" y="${fl+30*m}" width="${ow-120*m}" height="${170*m}" fill="var(--ink)"/>`+br(90-bw/2,fl-ct,bw,ct)+cells(90-bw/2,fl-ct,bw,ct,h,pv,vo)+`<rect x="${90-bw/2}" y="${fl-ct}" width="${bw}" height="${ct}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`+gl(12,168)+dm(90-bw/2,90+bw/2,196,'Lebar box '+N(W*10))+dm(90-ow/2,90+ow/2,230,'Lebar kabin '+N(OW));
 }
 $('sv').innerHTML=DF+a;$('rv').innerHTML='<text x="90" y="22" text-anchor="middle">Belakang</text>'+b;
 $('sv').setAttribute('aria-label',z.t+' tampak samping. '+cap);$('rv').setAttribute('aria-label',z.t+' tampak belakang');
}
function info(){const z=V[v],tr=a=>a.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
 const m_=MM();$('v0').setAttribute('aria-pressed',!v&&!sel&&!m_);$('v1').setAttribute('aria-pressed',!!v&&!sel&&!m_);$('v2').setAttribute('aria-pressed',m_&&!ms);$('v2').hidden=!bz();$('veh').classList.toggle('tri',bz());$('uh').textContent=bz()?'Jenis kendaraan':'Ukuran umum';$('ml').hidden=!bz();$('tt').hidden=!v||!!sel||m_;document.querySelectorAll('#ml button').forEach(b=>b.setAttribute('aria-pressed',m_&&b.dataset.i===ms));[1,2,3].forEach(i=>$('t'+i).setAttribute('aria-pressed',i===v));
 $('fX').style.display=$('kir').style.display=v?'':'none';document.querySelector('label[for=B]').textContent=v?'Berat kosong tanpa box (kg)':'Berat kosong mobil (kg)';
 const nm=sel?REC[sel].plat:'',dt=!!(sel&&dr[sel]);$('ch').textContent=sel?'Data '+nm:'Data '+z.t.replace('Truk','truk');$('cur').textContent=sel?nm+', '+z.n:z.t+', ukuran umum';$('tp').value=v;
 $('sv1').textContent=sel?'Simpan perubahan':'Simpan kendaraan';$('sv1').hidden=!!sel&&!dt;$('rs').textContent=sel?'Batalkan perubahan':'Kembalikan ke awal';$('rs').hidden=!!sel&&!dt;$('del').hidden=!sel;
 if(!arm)$('del').textContent='Hapus kendaraan';
 document.querySelectorAll('#sl button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.i===sel&&!m_);b.querySelector('em').textContent=dr[b.dataset.i]?' (belum disimpan)':''});$('h1s').textContent=z.h;$('ta').innerHTML=tr(z.a);$('n1').innerHTML=z.p;$('tb').innerHTML=tr(z.b);$('n2').textContent=z.q}
function kml(){
 const a=num('ya'),b=num('yb'),l=num('yl'),none=[a,b,l].some(isNaN);let e='';
 if(a<0||b<0)e='Km tidak boleh minus.';else if(!isNaN(a)&&!isNaN(b)&&b<=a)e='Km kedua harus lebih besar dari km pertama.';else if(l<=0)e='Liter harus lebih dari 0.';
 const r=none||e?0:(b-a)/l;if(r&&(mo?r>90||r<10:r>25||r<2))e='Hasilnya tidak wajar. Cek lagi km dan liternya.';$('ye').textContent=e;
 $('yx').textContent=r?'('+N(b,1)+' − '+N(a,1)+') ÷ '+N(l,2)+' = '+N(b-a,1)+' km ÷ '+N(l,2)+' liter':'Rumus: (km ke-2 − km ke-1) ÷ liter. Contoh: (45.300 − 45.000) ÷ 30 = 10 km per liter.';
 $('yh').textContent=r?N(r,1)+' km per liter':'';$('yp').hidden=!r||!!e;return e?0:r}
function fuel(){kml();
 const a=num('ka'),b=num('kb'),l=num('fl'),h=num('fh'),d=b-a,j=$('fj').value,x=fx(),nm=mo?(MOT[ms]?MOT[ms].plat+', motor':'Motor'):sel?REC[sel].plat+', '+V[v].n:V[v].t+', ukuran umum';
 let e='',w='';if(!(l>0))e='Km per liter harus lebih dari 0.';else if(!(h>0))e='Harga per liter harus lebih dari 0.';else if(a<0||b<0)e='Km tidak boleh minus.';else if(isNaN(a)||isNaN(b))w='Isi km awal dan km akhir.';else if(d<=0)e='Km akhir harus lebih besar dari km awal.';else if(d>500)w='Jaraknya lebih dari 500 km sehari. Cek lagi angka km-nya.';
 $('fe').textContent=e||w;$('fe').style.color=e||d>500?'':'var(--mut)';$('ft').textContent=nm;
 const ok=!e&&d>0,q=d/l;$('fr').textContent=ok?'Rp'+N(Math.round(q*h)):'–';$('fd').textContent=ok?N(d,1)+' km':'–';$('fq2').textContent=ok?N(q,1)+' liter':'–';$('fk').textContent=l>0&&h>0?'Rp'+N(Math.round(h/l)):'–';
 $('fx').textContent=ok?N(d,1)+' km ÷ '+N(l,2)+' km per liter = '+N(q,2)+' liter × Rp'+N(h)+' = Rp'+N(Math.round(q*h)):'';$('fp').hidden=!ok;$('mf').hidden=!mo;$('md').hidden=!mo||!MOT[ms];$('md').textContent=marm&&MOT[ms]?'Ya, hapus '+MOT[ms].plat:'Hapus motor';const ch=x.kml!==l||x.bbm!==j,mc=mo&&(!MOT[ms]||ch||$('mp').value!==MOT[ms].plat||$('mn').value!==MOT[ms].cat);$('fs').hidden=!(l>0&&(mo?mc:sel&&ch));$('fs').textContent=mo?(MOT[ms]?'Simpan perubahan':'Simpan motor'):sel?'Simpan km per liter dan BBM '+REC[sel].plat:'';
 return ok?'*Estimasi bensin harian*\n'+TG()+'\n\n*Kendaraan:* '+nm+'\n*Km:* '+N(a,1)+' sampai '+N(b,1)+' = '+N(d,1)+' km\n*Pemakaian:* '+N(d,1)+' ÷ '+N(l,1)+' km/liter = '+N(q,1)+' liter '+j+'\n*Harga:* Rp'+N(h)+' per liter\n\n*Estimasi biaya: Rp'+N(Math.round(q*h))+'*':''}
// Kapasitas baku untuk menu Trip dan Database: ukuran mobil yang tersimpan dengan paket plastik standar.
// Sengaja tidak memakai isi muatan di simulasi, supaya penilaian trip tidak berubah saat orang mencoba-coba simulasi.
function baku(){const [a,b,c,d]=C[0][2][C[0][3]],f=x=>{const [l,w,t,r,g,k,o,u]=x.map(Number),y=Math.min(l*w*t*r/100/(a*b*c),(g-k-o-u)/d);return y>0?R(y):0};
 window.KAPASITAS={umum:V.map((z,i)=>({jenis:z.n,maks:f(car[i])})),plat:Object.fromEntries(Object.keys(REC).map(i=>[i,{jenis:V[REC[i].v].n,maks:f(REC[i].c)}])),isi:'plastik '+[a,b,c].map(x=>N(x,1)).join('×')+' cm, '+N(d,2)+' kg'};dispatchEvent(new Event('kapasitas'))}
function draw(){save();info();fuel();baku();
 const mix=k===4;
 M.forEach((m,i)=>$('m'+i).setAttribute('aria-pressed',i===k));
 C.forEach((c,i)=>{$('k'+i).hidden=!mix&&i!==k;$('r'+i).style.display=mix?'':'none';$('e'+i).hidden=mix&&op!==i;$('u'+i).textContent=op===i?'Tutup':'Ubah ukuran';$('u'+i).setAttribute('aria-expanded',op===i);$('x'+i).style.display=$('s'+i).value==='x'?'':'none'});
 const [L,W,T,F,G,B,X,S]=K.map(a=>num(a[0])),h=+$('h').value/100;
 const p=C.map((c,i)=>mix?+$('p'+i).value:i===k?100:0),sum=p.reduce((a,b)=>a+b,0),q=C.map((c,i)=>[0,1,2,3].map(j=>num('d'+i+j)));
 $('cat').className=mix?'':'one';q.forEach((a,i)=>$('i'+i).textContent=a.some(x=>!(x>0))?'Data belum lengkap':a.slice(0,3).map(x=>N(x,1)).join(' × ')+' cm, '+N(a[3],2)+' kg');
 p.forEach((x,i)=>$('o'+i).textContent=x+'%');$('ho').textContent=Math.round(h*100)+'%';
 $('tot').textContent=!mix?'':full100?'Total 100%. Sudah penuh, turunkan jenis lain dulu kalau mau menambah.':sum===100?'Total 100%.':'Total '+sum+'%, sisa '+(100-sum)+'% belum diisi. Hasil dihitung dari perbandingan porsi yang ada.';$('tot').style.color=mix&&(full100||sum!==100)?'var(--red)':'';
 let e1='',e2='';
 if([L,W,T,F,G,B].some(x=>!(x>0))||!(S>=0)||!(X>=0))e2='Data kendaraan harus diisi angka lebih dari 0.';else if(F>100)e2='Ruang terisi maksimal 100%.';else if(G-B-X-S<=0)e2='Berat kosong, box, dan supir melebihi berat total maksimal.';
 if(!sum)e1='Isi porsi minimal satu jenis paket.';else if(q.some((a,i)=>p[i]>0&&a.some(x=>!(x>0))))e1='Ukuran dan berat paket harus lebih dari 0.';
 $('er').textContent=e1;$('er2').textContent=e2;
 if(e1||e2){['now','max','vt','wt'].forEach(i=>$(i).textContent='–');$('vb').style.width=$('wb').style.width='0';$('st').textContent='Ada data yang perlu diperbaiki.';$('sv').innerHTML=$('rv').innerHTML='';$('rp').textContent='Perbaiki dulu data yang ditandai, lalu ringkasan muncul lagi.';$('cp').hidden=true;V.forEach((a,i)=>{$('q'+i).setAttribute('aria-pressed',!sel&&i===v);$('qi'+i).style.width='0';$('qb'+i).textContent='–'});$('pay').textContent='';return}
 const pv=q.map((a,i)=>p[i]?p[i]/sum*a[0]*a[1]*a[2]:0),vo=pv.reduce((a,b)=>a+b,0),w=q.reduce((t,a,i)=>t+(p[i]?p[i]/sum*a[3]:0),0);
 const full=L*W*T*F/100,lim=G-B-X-S,n=full*h/vo,kg=n*w,a=full/vo,b=lim/w,over=kg>lim+.01;
 $('pay').textContent='Daya angkut paket: '+N(G)+' − '+N(B)+(v?' − '+N(X):'')+' − '+N(S)+' = '+N(lim)+' kg';
 $('now').textContent='±'+N(R(n));$('max').textContent='±'+N(R(Math.min(a,b)));
 $('vt').textContent=N(full*h/1e6,2)+' dari '+N(full/1e6,2)+' m³';$('vb').style.width=h*100+'%';
 $('wt').textContent=N(kg)+' dari '+N(lim)+' kg';$('wb').style.width=Math.min(100,kg/lim*100)+'%';$('wb').style.background=over?'var(--red)':'';
 $('st').style.color=over?'var(--red)':'';$('st').textContent=over?'Kelebihan '+N(Math.ceil(kg-lim))+' kg. Kurangi muatan.':a<=b?'Penuh karena ruang, berat masih di bawah batas.':'Mentok di berat, ruang masih sisa.';
 pic(L,W,T,h,pv,vo);
 const cap=c=>{const [l,w1,t,f,g,b1,x,d]=c.map(Number),r=l*w1*t*f/100/vo,m=(g-b1-x-d)/w,y=Math.min(r,m);return{x:y>0?y:0,t:N(l*w1*t/1e6,1)+' m³, '+N(g-b1-x-d)+' kg',l:r<=m?'ruang':'berat'}};
 const mx=car.map(cap),sb=[...document.querySelectorAll('#cs button')],sx=sb.map(e=>cap(e.dataset.i===sel?now().c:REC[e.dataset.i].c)),tm=Math.max(...[...mx,...sx].map(o=>o.x));
 const put=(e,o,on)=>{e.setAttribute('aria-pressed',on);e.querySelector('small').textContent=o.t;e.children[1].style.width=(tm?o.x/tm*100:0)+'%';e.children[2].textContent=o.x?N(R(o.x)):'–'};
 mx.forEach((o,i)=>put($('q'+i),o,!sel&&i===v));sx.forEach((o,i)=>put(sb[i],o,sb[i].dataset.i===sel));
 const M1=Math.min(a,b),isi=mix?'Campur\n'+C.map((c,i)=>p[i]?'- '+c[0]+' '+N(p[i]/sum*100)+'%, '+q[i].slice(0,3).map(x=>N(x,1)).join('×')+' cm, '+N(q[i][3],2)+' kg':'').filter(Boolean).join('\n'):M[k]+', '+q[k].slice(0,3).map(x=>N(x,1)).join('×')+' cm, '+N(q[k][3],2)+' kg';
 const rows=sb.length?sb.map((e,i)=>'- '+REC[e.dataset.i].plat+' ('+V[REC[e.dataset.i].v].n+'): ±'+N(R(sx[i].x))+' paket'):V.map((z,i)=>'- '+z.n+': ±'+N(R(mx[i].x))+' paket');
 $('rp').textContent='*Estimasi kapasitas kendaraan*\n'+TG()+'\n\n*Kendaraan:* '+(sel?REC[sel].plat+', '+V[v].n:V[v].t+' (ukuran umum)')+'\n*Ruang muat:* '+[L,W,T].map(x=>N(x,1)).join(' × ')+' cm = '+N(L*W*T/1e6,2)+' m³, terisi '+N(F)+'%\n*Isi muatan:* '+isi+'\n\n*Maksimal 1 trip: ±'+N(R(M1))+' paket*\nBerat muatan: '+N(M1*w)+' dari '+N(lim)+' kg\nPembatas: '+(a<=b?'ruang':'berat')+'\n\n*Perbandingan dengan isi yang sama*\n'+rows.join('\n')+'\n\nCatatan: angka ini estimasi. Ukuran dan berat paket perlu dicocokkan dengan data trip penuh.';
 $('cp').hidden=false;
}
const go=()=>{draw();$('cm').textContent='';try{localStorage.setItem(KEY,JSON.stringify(get()))}catch(e){}};
M.forEach((m,i)=>$('m'+i).onclick=()=>{k=i;go()});
C.forEach((c,i)=>$('u'+i).onclick=()=>{op=op===i?-1:i;draw()});
C.forEach((c,i)=>$('s'+i).addEventListener('change',()=>{const x=$('s'+i).value;if(x!=='x')c[2][x].forEach((y,j)=>$('d'+i+j).value=y);go()}));
['ka','kb','fl','fh','ya','yb','yl','mp','mn'].forEach(i=>$(i).addEventListener('input',()=>{$('fn').textContent=$('fm').textContent='';const j=$('fj').value;if(i==='fh')hp[j]=$('fh').value;else fkeep();go()}));
$('fj').onchange=()=>{const j=$('fj').value;$('fh').value=price(j);fkeep();go()};
$('yg').onclick=()=>{$('yk').scrollIntoView();$('ya').focus({preventScroll:true})};
$('yp').onclick=()=>{const l=kml();if(!l)return;$('fl').value=l.toFixed(1);fkeep();go();$('fm').textContent='Km per liter diisi '+N(+l.toFixed(1),1)+' dari hasil hitungan.';$('fl').scrollIntoView({block:'center'});$('fl').focus({preventScroll:true})};
$('fp').onclick=async()=>{const t=fuel();if(!t)return;try{await navigator.clipboard.writeText(t);$('fn').textContent='Hasil tersalin. Tinggal tempel di WhatsApp.'}catch(e){$('fn').style.whiteSpace='pre-wrap';$('fn').textContent=t;getSelection().selectAllChildren($('fn'))}};
const msave=async()=>{
 if(busy)return;const say=t=>$('fm').textContent=t,m=$('mp').value.toUpperCase().replace(/[^A-Z0-9]/g,'').match(PL);
 if(!m){say('Isi plat nomor dengan benar, contoh: D 1234 ABC.');$('mp').focus();return}
 if(!store||!ready){say('Penyimpanan belum tersambung, jadi data belum disimpan.');return}
 const old=ms,ok=fkey(),id=m[0],r={plat:m.slice(1).filter(Boolean).join(' '),cat:$('mn').value.trim(),x:{kml:num('fl'),bbm:$('fj').value}};
 if(REC[id]||(id!==old&&MOT[id])){say('Plat '+r.plat+' sudah tersimpan.');return}
 busy=true;say('Menyimpan…');
 try{await store.doc(id).set({plat:r.plat,jenis:'Motor',catatan:r.cat,km_per_liter:r.x.kml,bbm:r.x.bbm,diubah:new Date().toISOString()});
  let left=false;MOT[id]=r;
  const o=fu[ok]||{};if(ok!==id)delete fu[ok];fu[id]={...o,l:String(r.x.kml),j:r.x.bbm,mp:r.plat,mn:r.cat};
  if(mo&&ms===old){ms=id;fload()}
  if(old&&old!==id){try{await store.doc(old).delete();delete MOT[old]}catch(e){left=true}}
  list();go();say(left?'Tersimpan, tapi plat lama belum terhapus.':r.plat+' tersimpan.')
 }catch(e){say(why(e))}busy=false};
$('md').onclick=async()=>{if(busy||!MOT[ms])return;if(!marm){marm=true;fuel();return}const id=ms,p=MOT[id].plat;busy=true;marm=false;try{await store.doc(id).delete();delete MOT[id];delete fu[id];if(ms===id){ms='';fload()}list();go();$('fm').textContent=p+' dihapus.'}catch(e){$('fm').textContent=why(e);fuel()}busy=false};
const mopen=i=>{save();mo=true;ms=i;marm=false;$('fm').textContent=$('fn').textContent='';fload();go()};
$('v2').onclick=()=>mopen('');
$('fs').onclick=async()=>{if(mo)return msave();if(busy||!sel)return;if(!store||!ready){$('fm').textContent='Penyimpanan belum tersambung, jadi data belum disimpan.';return}const id=sel,x={kml:num('fl'),bbm:$('fj').value};busy=true;$('fm').textContent='Menyimpan…';try{await store.doc(id).update({km_per_liter:x.kml,bbm:x.bbm});if(REC[id])REC[id].x=x;go();$('fm').textContent='Km per liter dan jenis BBM tersimpan.'}catch(e){$('fm').textContent=why(e)}busy=false};
const tab=()=>{const b=location.hash==='#bensin';const t=location.hash==='#trip';$('mb').hidden=!b;$('mt').hidden=!t;const d=location.hash==='#database';$('mdb').hidden=!d;$('mk').hidden=b||t||d;$('kv').hidden=t||d;[['nk',!b&&!t&&!d],['nb',b],['nt',t],['nd',d]].forEach(([i,on])=>on?$(i).setAttribute('aria-current','page'):$(i).removeAttribute('aria-current'))};
addEventListener('hashchange',()=>{tab();list();draw()});tab();
// Pilihan menu saat link dibuka. Kalau alamatnya sudah menunjuk satu menu (misalnya #trip), langsung ke sana.
if(!location.hash){$('awal').showModal();$('awal').focus()}
$('awal').onclick=e=>{if(e.target.closest('a'))$('awal').close()};
const pick=i=>{save();mo=false;marm=false;$('fm').textContent=$('fn').textContent='';sel=want='';arm=false;$('sm').textContent='';v=i;if(i)lt=i;load();go()};
$('v0').onclick=()=>pick(0);$('v1').onclick=()=>pick(lt);[1,2,3].forEach(i=>$('t'+i).onclick=()=>pick(i));V.forEach((a,i)=>$('q'+i).onclick=()=>pick(i));
C.forEach((c,i)=>{$('p'+i).addEventListener('input',()=>{const m=100-C.reduce((t,x,j)=>t+(j===i?0:+$('p'+j).value),0);full100=+$('p'+i).value>m;if(full100)$('p'+i).value=m});$('p'+i).addEventListener('change',()=>{if(full100)setTimeout(()=>{full100=false;draw()},2500)})});
[...ids,...K.map(a=>a[0])].filter(i=>i[0]!=='s').forEach(i=>$(i).addEventListener('input',go));
$('rs').onclick=()=>{if(sel)delete dr[sel];else{car[v]=V[v].c.map(String);man={plat:'',cat:''}}$('sm').textContent='';load();go()};
const say=(t,bad)=>{$('sm').textContent=t;$('sm').style.color=bad?'var(--red)':''};
const open=i=>{save();mo=false;marm=false;$('fm').textContent=$('fn').textContent='';sel=i;want='';arm=false;say('');load();go()};
const filt=()=>{const q=$('fq').value.toUpperCase().replace(/\s/g,'');document.querySelectorAll(':is(#sl,#ml) button').forEach(b=>b.hidden=!!q&&!b.dataset.q.includes(q))};
function list(){
 const a=Object.keys(REC).sort((x,y)=>x.localeCompare(y,'id',{numeric:true}));
 $('sl').innerHTML=a.map(i=>{const r=REC[i];return`<button type="button" data-i="${esc(i)}" data-q="${esc((i+r.cat+(r.t?.supir||'')+(r.t?.gudang||'')).toUpperCase().replace(/\s/g,''))}"><b>${esc(r.plat)}</b><span>${V[r.v].n}</span><small><span class="uk">${r.c.slice(0,3).map(x=>N(+x,1)).join(' × ')} cm, ${N(r.c[0]*r.c[1]*r.c[2]/1e6,1)} m³, maks. ${N(r.c[4]-r.c[5]-r.c[6]-r.c[7])} kg</span>${r.t?.supir?'<span class="nm"><br>'+esc([r.t.gudang,r.t.supir].filter(Boolean).join(', '))+'</span>':''}${r.cat?'<br>'+esc(r.cat):''}<em></em></small></button>`}).join('');
 $('cs').innerHTML=a.map(i=>`<button type="button" data-i="${esc(i)}"><span>${esc(REC[i].plat)}<small></small></span><i></i><b></b></button>`).join('');
 document.querySelectorAll('#sl button,#cs button').forEach(b=>b.onclick=()=>open(b.dataset.i));
 window.PLAT_TERSIMPAN=a.map(i=>REC[i].plat);window.MOBIL=[...a.map(i=>({plat:REC[i].plat,jenis:V[REC[i].v].n,...REC[i].t})),...Object.values(TMT).map(x=>({plat:x.plat,jenis:'Tanpa mobil',tanpaMobil:true,...x.t}))];dispatchEvent(new Event('plat'));
 const ma=Object.keys(MOT).sort((x,y)=>x.localeCompare(y,'id',{numeric:true})),tot=a.length+(bz()?ma.length:0);
 $('ml').innerHTML=ma.map(i=>{const r=MOT[i];return`<button type="button" data-i="${esc(i)}" data-q="${esc((i+r.cat).toUpperCase().replace(/\s/g,''))}"><b>${esc(r.plat)}</b><span>Motor</span><small>${r.x.kml?N(r.x.kml,1)+' km per liter, '+esc(r.x.bbm||''):'Km per liter belum diisi'}${r.cat?'<br>'+esc(r.cat):''}</small></button>`}).join('');
 document.querySelectorAll('#ml button').forEach(b=>b.onclick=()=>mopen(b.dataset.i));
 $('fw').hidden=tot<6;if(tot<6)$('fq').value='';filt();
 $('pk3').hidden=!(window.SRV&&window.terkunci?.());if(ready)$('se').textContent=!$('pk3').hidden?'Plat yang tersimpan tampil setelah PIN dimasukkan.':tot?'':bz()?'Belum ada plat tersimpan. Mobil dan truk disimpan dari menu Kapasitas.':'Belum ada plat tersimpan.';
}
$('fq').oninput=filt;
$('cp').onclick=async()=>{try{await navigator.clipboard.writeText($('rp').textContent);$('cm').textContent='Ringkasan tersalin. Tinggal tempel di WhatsApp.'}catch(e){$('rd').open=true;getSelection().selectAllChildren($('rp'));$('cm').textContent='Belum bisa menyalin otomatis. Teksnya sudah ditandai, salin manual.'}};
$('tp').onchange=()=>{const n=+$('tp').value;if(sel){v=n;if(n)lt=n;go()}else pick(n)};
['plat','note'].forEach(i=>$(i).addEventListener('input',()=>{say('');go()}));
const why=e=>e?.pesan?e.pesan:e?.code==='invalid_argument'?'Kamu tidak punya akses untuk mengubah data ini.':e?.code==='quota_exceeded'?'Penyimpanan penuh. Hapus kendaraan yang tidak dipakai.':'Gagal terhubung ke penyimpanan. Coba lagi.';
// Supir, gudang, dan motor disimpan di data kendaraan yang sama. Diatur dari menu Database.
const tim=t=>t?.supir||t?.motor?.length||t?.resign?.length?{supir:t.supir,akun_supir:t.akun,gudang:t.gudang,motor:t.motor,resign:t.resign||[],kapasitas_rit:t.kap,kapasitas_manual:!!t.manual}:{};
const idp=p=>p.replace(/ /g,''),cekdb=()=>{if(window.terkunci?.())throw{pesan:'Masukkan PIN dulu.'};if(!store||!ready)throw{pesan:'Penyimpanan belum tersambung. Coba lagi sebentar.'}};
let TMT={}; // team motor tanpa mobil, misalnya SOG38. Satu per gudang, tidak muncul di Kapasitas dan Bensin.
window.simpanMobil=async(lama,d)=>{cekdb();
 if(d.tanpaMobil){const id=idp(d.plat),t={supir:'',akun:'',gudang:d.gudang,motor:d.motor,resign:d.resign,kap:0,manual:false};await store.doc(id).set({plat:d.plat,jenis:'Tim motor',gudang:t.gudang,motor:t.motor,resign:t.resign||[],diubah:new Date().toISOString()});TMT[id]={plat:d.plat,t};list();return}
 const id=idp(d.plat),old=lama?idp(lama):'',t={supir:d.supir,akun:d.akun,gudang:d.gudang,motor:d.motor,resign:d.resign,kap:d.kap,manual:d.manual},w=new Date().toISOString();
 if(MOT[id])throw{pesan:'Plat '+d.plat+' sudah dipakai motor.'};
 if(REC[id]){await store.doc(id).update({...tim(t),diubah:w});if(REC[id])REC[id].t=t}
 else{const o=REC[old],j=o?o.v:Math.max(0,V.findIndex(a=>a.n===d.jenis)),c=(o?o.c:car[j]).map(String),x=o?.x||{};
  await store.doc(id).set({plat:d.plat,jenis:V[j].n,catatan:o?.cat||'',ukuran:Object.fromEntries(UK.map((u,i)=>[u,+c[i]])),diubah:w,...tim(t),...(x.kml?{km_per_liter:x.kml,bbm:x.bbm}:{})});REC[id]={v:j,plat:d.plat,cat:o?.cat||'',c,x,t}}
 if(old&&old!==id&&REC[old]){await store.doc(old).delete();delete REC[old];if(sel===old){sel='';load()}await window.gantiPlat?.(lama,d.plat)}
 list();draw()};
window.hapusMobil=async p=>{cekdb();const id=idp(p);await store.doc(id).delete();delete REC[id];delete TMT[id];delete dr[id];if(sel===id){sel='';load()}list();draw()};
$('sv1').onclick=async()=>{
 if(busy)return;const m=$('plat').value.toUpperCase().replace(/[^A-Z0-9]/g,'').match(PL);
 if(!m){say('Isi plat nomor dengan benar, contoh: D 1234 AB.',1);$('plat').focus();return}
 if($('er2').textContent){say($('er2').textContent,1);return}
 if(!store||!ready){say('Penyimpanan belum tersambung, jadi data belum disimpan.',1);return}
 const old=sel,id=m[0],r={...now(),plat:m.slice(1).filter(Boolean).join(' '),cat:$('note').value.trim()};
 if(MOT[id]||(id!==old&&REC[id])){say('Plat '+r.plat+' sudah tersimpan. Pilih dari daftar untuk mengubahnya.',1);return}
 busy=true;say('Menyimpan…');
 try{
  await store.doc(id).set({plat:r.plat,jenis:V[r.v].n,catatan:r.cat,ukuran:Object.fromEntries(UK.map((u,j)=>[u,+r.c[j]])),diubah:new Date().toISOString(),...tim(REC[old]?.t),...(REC[old]?.x?.kml?{km_per_liter:REC[old].x.kml,bbm:REC[old].x.bbm}:{})});
  r.x=REC[old]?.x||{};r.t=REC[old]?.t;if(old!==id&&fu[old||'#'+r.v]){fu[id]=fu[old||'#'+r.v];delete fu[old||'#'+r.v]}REC[id]=r;let left=false;
  delete dr[old||id];if(sel===old){sel=id;want='';if(!old){man={plat:'',cat:''};car[r.v]=V[r.v].c.map(String)}load()}
  if(old&&old!==id){try{const pl=REC[old]?.plat;await store.doc(old).delete();delete REC[old];if(pl)await window.gantiPlat?.(pl,r.plat)}catch(e){left=true}}
  list();go();say(left?'Tersimpan, tapi plat lama belum terhapus. Hapus dari daftar.':r.plat+' tersimpan.',left);
 }catch(e){say(why(e),1)}busy=false};
$('del').onclick=async()=>{
 if(busy||!sel)return;if(!arm){arm=true;$('del').textContent='Ya, hapus '+REC[sel].plat;if(REC[sel].t?.supir||REC[sel].t?.motor?.length)say('Data supir dan tim mobil ini di Database ikut terhapus.',1);return}
 const id=sel,p=REC[id].plat;busy=true;arm=false;
 try{await store.doc(id).delete();delete REC[id];delete dr[id];if(sel===id){sel='';load()}list();go();say(p+' dihapus.')}catch(e){say(why(e),1);info()}busy=false};
// Dipakai cadangan data.
window.pulihkanKendaraan=async o=>{const a=Object.entries(o||{});if(!a.length)return;cekdb();if(window.SRV)return window.SRV.ubah(a.map(([id,data])=>({id,data})));for(const[i,x]of a)await store.doc(i).set(x)};
const bacaTim=x=>({supir:String(x.supir||''),akun:String(x.akun_supir||''),gudang:String(x.gudang||''),motor:Array.isArray(x.motor)?x.motor.map(m=>({nama:String(m?.nama??m??''),akun:String(m?.akun||'')})).filter(m=>m.nama):[],resign:Array.isArray(x.resign)?x.resign.filter(m=>m?.nama).map(m=>({nama:String(m.nama),akun:String(m.akun||''),peran:m.peran==='supir'?'supir':'motor',tanggal:String(m.tanggal||'')})):[],kap:+x.kapasitas_rit||0,manual:x.kapasitas_manual===true});
async function link(){
 const off=t=>{$('se').textContent=t};
 const tm=setTimeout(()=>off('Data tersimpan belum bisa dimuat. Periksa koneksi.'),10000);
 let db=null;try{db=await window.bukaData()}catch(e){}
 if(!db){clearTimeout(tm);off('Penyimpanan perangkat tidak bisa dipakai. Matikan mode penyamaran, lalu buka lagi.');return}
 store=db.collection('kendaraan');
 store.onSnapshot(q=>{
  if(!q.metadata.fromCache){ready=true;clearTimeout(tm);$('se').textContent=''}
  const n={},nm={};q.docs.forEach(d=>{const x=d.data()||{};if(x.jenis==='Motor')nm[d.id]={plat:String(x.plat||d.id),cat:String(x.catatan||''),x:{kml:+x.km_per_liter||undefined,bbm:typeof x.bbm==='string'?x.bbm:undefined}}});window.KENDARAAN=Object.fromEntries(q.docs.map(d=>[d.id,d.data()]));MOT=nm;TMT=Object.fromEntries(q.docs.filter(d=>d.data()?.jenis==='Tim motor').map(d=>[d.id,{plat:String(d.data().plat||d.id),t:bacaTim(d.data())}]));q.docs.forEach(d=>{const x=d.data()||{},t=V.findIndex(a=>a.n===x.jenis),c=UK.map(u=>String(x.ukuran?.[u]??''));if(t>=0)n[d.id]={v:t,plat:String(x.plat||d.id),cat:String(x.catatan||''),c,t:bacaTim(x),x:{kml:+x.km_per_liter||undefined,bbm:typeof x.bbm==='string'?x.bbm:undefined}}});
  const was=key(REC[sel]),ed=!!dr[sel];REC=n;
  if(want&&REC[want]){save();sel=want;want='';load()}
  else if(sel&&!REC[sel]){sel='';arm=false;load()}
  else if(sel&&!ed&&was!==key(REC[sel]))load();
  else if(sel&&!fu[sel])fload();
  if(ms&&!MOT[ms]&&ready){ms='';fload()}else if(mo&&ms&&!fu[ms])fload();
  list();draw()},e=>{ready=false;clearTimeout(tm);off('Sambungan ke data tersimpan terputus. Muat ulang halaman.')});
}
const start=()=>{set(def());let o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(o)set(o);draw();link()};
set(def());draw();start();
}
