'use strict';
/* ---------- Tiện ích ---------- */
const $=s=>document.querySelector(s),V=$('#v');
function h(tag,props,...kids){const[t,...cl]=tag.split('.'),e=document.createElement(t||'div');if(cl.length)e.className=cl.join(' ');
 for(const k in props||{}){const v=props[k];if(v==null||v===false)continue;if(k.startsWith('on'))e[k]=v;else if(k in e&&k!=='list')e[k]=v;else e.setAttribute(k,v)}
 e.append(...kids.flat(9).filter(x=>x!=null&&x!==false));return e}
const btn=(t,f,c='',p={})=>h('button.b'+(c?'.'+c:''),{type:'button',onclick:f,...p},t);
const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const vn=d=>d.split('-').reverse().join('/');
const diff=d=>Math.round((new Date(d+'T00:00')-new Date(day()+'T00:00'))/864e5);
const pct=(n,t)=>t?Math.round(100*n/t):0;
const mmss=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const words=t=>(t.trim().match(/\S+/g)||[]).length;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function ask(title,text,yes,f){const d=$('#dlg');d.textContent='';d.append(h('div.stack',{},h('h2',{},title),h('p',{},text),h('div.row',{},btn(yes,()=>{d.close();f()},'p'),btn('Quay lại',()=>d.close()))));d.showModal()}
async function copy(t,out){try{await navigator.clipboard.writeText(t)}catch(e){const a=h('textarea',{value:t});document.body.append(a);a.select();document.execCommand('copy');a.remove()}out.textContent='Đã sao chép.'}
function saveFile(name,blob){const a=h('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove()}

/* ---------- Dữ liệu học, lưu trong trình duyệt ---------- */
const KEY='de-a2';let DEV='';
try{DEV=localStorage.getItem(KEY+'-dev')||'';if(!DEV){DEV=Math.random().toString(36).slice(2,8);localStorage.setItem(KEY+'-dev',DEV)}}catch(e){DEV='x'}
const NEW=()=>({v:2,day:0,extra:[],rev:{},log:[],slow:false,srs:{},nw:{},goal:20,exam:'',best:{},tests:[],draft:{},time:{},cur:null,vl:'',vk:'01',vm:'gap'});
/* bản cũ: voc = từ đã đúng, rev 'v:id' = từ sai, log không có mã máy */
function migrate(s){s=Object.assign(NEW(),s);
 if(s.voc){let i=0;for(const id in s.voc)if(!s.srs[id])s.srs[id]=[1,day(1+i++%5),day(-1)];delete s.voc}
 for(const k in s.rev)if(k.startsWith('v:')){s.srs[k.slice(2)]=[0,s.rev[k].due,day(-1)];delete s.rev[k]}
 const m={},P={'Số':'Hören','Nghe':'Hören','B1':'Hören','Toán':'Hören','Nói':'Sprechen','Từ':'Từ vựng'};
 s.log.forEach(l=>{const dev=l.dev||DEV,p=P[l.p]||l.p,k=l.d+p+dev;m[k]=m[k]||{d:l.d,p,n:0,t:0,dev};m[k].n+=l.n;m[k].t+=l.t});s.log=Object.values(m);
 if(!s.vl)s.vl='B1';s.v=2;return s}
let S=NEW();try{const s=JSON.parse(localStorage.getItem(KEY));S=migrate(s||{})}catch(e){S=migrate({})}
let saveErr=false;function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){saveErr=true}}
function log(p,n,t){let e=S.log.find(l=>l.d===day()&&l.p===p&&l.dev===DEV);if(!e)S.log.push(e={d:day(),p,n:0,t:0,dev:DEV});e.n+=n;e.t+=t;save()}
const doneToday=p=>S.log.some(l=>l.d===day()&&l.p===p);
const IV=[1,2,5,12,30,75];
function grade(id,ok){const e=S.srs[id];if(!e){S.srs[id]=[ok?1:0,day(ok?2:1),day()];const k=day()+'|'+DEV;S.nw[k]=(S.nw[k]||0)+1}
 else if(!ok)S.srs[id]=[0,day(1),day()];else if(e[1]<=day()){const b=Math.min(5,e[0]+1);S.srs[id]=[b,day(IV[b]),day()]}
 log('Từ vựng',ok?1:0,1)}
const newToday=()=>Object.keys(S.nw).filter(k=>k.startsWith(day())).reduce((a,k)=>a+S.nw[k],0);
const dueWords=()=>Object.keys(S.srs).filter(id=>BYID[id]&&S.srs[id][1]<=day()).sort((a,b)=>S.srs[a][1]<S.srs[b][1]?-1:1);
/* câu hỏi sai: ôn lại sau 1, 3, 7 ngày */
function mark(key,item,right){const r=S.rev[key];if(!right)S.rev[key]={item,stage:0,due:day(1)};
 else if(r&&r.due<=day()){r.stage++;if(r.stage>2)delete S.rev[key];else r.due=day([1,3,7][r.stage])}}
const dueQ=()=>Object.keys(S.rev).filter(k=>S.rev[k].due<=day());
/* thời gian học: chỉ tính khi đang mở trang và có thao tác hoặc đang nghe */
let act=0;['pointerdown','keydown','scroll'].forEach(e=>addEventListener(e,()=>act=Date.now(),{passive:true,capture:true}));
setInterval(()=>{if(document.hidden||Date.now()-act>90e3&&!(P.a&&!P.a.paused)&&!rec)return;const k=day()+'|'+DEV;S.time[k]=(S.time[k]||0)+15;save()},15e3);
const mins=d=>Math.round(Object.keys(S.time).filter(k=>k.startsWith(d)).reduce((a,k)=>a+S.time[k],0)/60);
const studied=d=>S.log.some(l=>l.d===d);
function streak(){let n=0;for(let k=studied(day())?0:-1;studied(day(k));k--)n++;return n}

/* ---------- Âm thanh ---------- */
const P={a:null,off:null};
function hush(){if(P.a){P.a.pause();P.a=null}if(P.off){const f=P.off;P.off=null;f()}if(window.speechSynthesis)speechSynthesis.cancel()}
function tts(t){if(!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';u.rate=S.slow?.7:.95;speechSynthesis.speak(u)}
function play(src,alt){hush();const a=P.a=new Audio('audio/'+src+'.mp3');a.playbackRate=S.slow?.75:1;a.play().catch(e=>{if(e.name!=='AbortError'&&alt)tts(alt)});return a}
const sayCard=c=>c[3]?play(c[3],c[1]):(hush(),tts(c[1]));
const sayLesson=t=>LES.au[t]?play('l/'+LES.au[t],t):(hush(),tts(t));
/* trình phát: max = số lần được nghe (thi thử), free = được tua */
function audioBox(src,du,{max=0,used=0,onuse=()=>{}}={}){const bar=h('i'),time=h('span',{},mmss(du||0)),lab=()=>max?(used>=max?'Đã nghe đủ':'▶ Nghe lần '+(used+1)+'/'+max):'▶ Nghe';let a=null;
 const b=btn(lab(),()=>{if(a&&P.a===a&&!a.paused){if(!max)hush();return}if(max&&used>=max)return;
  if(max){used++;onuse(used)}a=play(src);if(max)a.playbackRate=1;b.textContent=max?'Đang phát...':'⏸ Dừng';b.disabled=!!max;
  a.ontimeupdate=()=>{const d=a.duration||du||1;bar.style.width=100*a.currentTime/d+'%';time.textContent=mmss(d-a.currentTime)};
  const end=()=>{b.textContent=lab();b.disabled=max&&used>=max;bar.style.width=0;time.textContent=mmss(du||0)};a.onended=()=>{if(P.a===a){P.a=null;P.off=null}end()};P.off=end},'p',{disabled:max&&used>=max});
 const t=h('div.t',{onclick:e=>{if(!max&&a&&P.a===a&&a.duration)a.currentTime=a.duration*(e.offsetX/t.offsetWidth)}},bar);
 return h('div.au',{},b,t,time)}

/* ---------- Micro ---------- */
let rec=null,lis=null;
function recorder(out,name){if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return [h('span.mut',{},'Máy này không thu âm được trong trình duyệt.')];
 let url=null,blob=null;const back=btn('▶ Giọng mình',()=>{hush();P.a=new Audio(url);P.a.play().catch(()=>out.textContent='Chưa phát được bản thu.')},'',{hidden:true});
 const dl=btn('Tải bản thu',()=>saveFile((name||'ban-thu')+'-'+day()+(/mp4/.test(blob.type)?'.m4a':'.webm'),blob),'',{hidden:true});
 const b=btn('⏺ Thu âm',async()=>{if(rec){const same=rec.b===b;rec.m.stop();if(same)return}
  hush();b.disabled=true;try{const st=await navigator.mediaDevices.getUserMedia({audio:true}),m=new MediaRecorder(st),ch=[],t0=Date.now(),me={b,m};
   const tick=setInterval(()=>b.textContent='⏹ Dừng '+mmss((Date.now()-t0)/1000),500),lim=setTimeout(()=>m.state!=='inactive'&&m.stop(),300e3);
   m.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
   m.onstop=()=>{clearInterval(tick);clearTimeout(lim);st.getTracks().forEach(x=>x.stop());if(rec===me)rec=null;b.textContent='⏺ Thu lại';b.classList.remove('on');if(!ch.length)return;
    if(url)URL.revokeObjectURL(url);blob=new Blob(ch,{type:m.mimeType||'audio/mp4'});url=URL.createObjectURL(blob);back.hidden=dl.hidden=false;out.textContent='Đã thu '+mmss((Date.now()-t0)/1000)+'. Nghe lại rồi so với bài mẫu.';b.dispatchEvent(new Event('rec',{bubbles:true}))};
   m.start();rec=me;b.textContent='⏹ Dừng 0:00';b.classList.add('on');out.textContent='Đang thu...'}
  catch(e){out.textContent=e.name==='NotAllowedError'?'Micro đang bị chặn. Cho phép micro cho trang này trong cài đặt trình duyệt, rồi tải lại trang.':'Không mở được micro trên máy này.'}
  b.disabled=false});return[b,back,dl]}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function listen(b,out,cb,fail){if(lis){const w=lis;w.stop();if(w.b===b)return}
 const tip='Dùng ô bên dưới: chạm vào ô, chọn bàn phím tiếng Đức, bấm micro trên bàn phím rồi nói.';if(!SR){out.textContent='Trình duyệt này chưa nhận giọng nói. '+tip;fail();return}
 hush();const r=new SR(),old=b.textContent;let text='',err='',done=false,t1,t2;r.lang='de-DE';r.interimResults=true;
 const fin=()=>{if(done)return;done=true;clearTimeout(t1);clearTimeout(t2);if(lis===me)lis=null;b.textContent=old;b.classList.remove('on');if(text.trim())return cb(text.trim());
  out.textContent=/not-allowed|audio-capture|language/.test(err)?'Chưa dùng được micro. '+tip:err==='network'?'Cần có mạng để nhận giọng nói. '+tip:'Chưa nghe rõ. Bấm Nói rồi đọc to hơn, hoặc '+tip[0].toLowerCase()+tip.slice(1);fail()};
 const me={b,stop(){try{r.stop()}catch(e){}t2=setTimeout(()=>{try{r.abort()}catch(e){}fin()},1500)}};
 r.onresult=e=>{text=[...e.results].map(x=>x[0].transcript).join(' ');out.textContent='Đang nghe: '+text};r.onerror=e=>err=e.error;r.onend=fin;
 lis=me;b.textContent='⏹ Dừng';b.classList.add('on');out.textContent='Đang nghe, hãy nói...';try{r.start();t1=setTimeout(()=>me.stop(),12e3)}catch(e){err='not-allowed';fin()}}
const toks=t=>plain(t).replace(/[.,!?;:"„“]/g,' ').split(' ').filter(Boolean);
/* một câu mẫu: nghe, nói, tô màu từ máy chưa nghe ra */
function sentence(t,vi,src){const p=h('p',{style:'font-size:19px;font-weight:500'},t),o=h('p.mut'),alt=h('div.row',{hidden:!!SR}),inp=h('input',{type:'text',placeholder:'Nói bằng micro bàn phím, hoặc gõ',lang:'de',autocomplete:'off',spellcheck:false,style:'flex:1;min-width:180px'});
 const gradeS=s=>{const bag=toks(s);let n=0;const w=t.split(' ');p.textContent='';w.forEach(x=>{const k=toks(x)[0],i=bag.indexOf(k),ok=!k||i>=0;if(ok&&k)bag.splice(i,1);if(ok)n++;p.append(h('span.'+(ok?'good':'bad'),{},x),' ')});o.textContent='Máy nghe được: '+s+' ('+n+'/'+w.length+' từ)';log('Sprechen',n,w.length)};
 const chk=()=>{if(inp.value.trim()){gradeS(inp.value);inp.value=''}};inp.onkeydown=e=>{if(e.key==='Enter')chk()};alt.append(inp,btn('Kiểm tra',chk));
 const m=btn('🎤 Nói',()=>listen(m,o,gradeS,()=>alt.hidden=false));
 return h('div.q.stack.s',{},p,vi&&h('p.mut',{},vi),h('div.row',{},btn('▶ Nghe',()=>src?play(src,t):sayLesson(t)),m,recorder(o,'cau-mau')),o,alt)}

/* ---------- Từ vựng ---------- */
let CARDS={},BYID={},EX=[],XT={},LES={d:[],au:{}};
const LV=['A1','A2','B1'];
const uml=s=>s.trim().replace(/\s+/g,' ').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/Ä/g,'Ae').replace(/Ö/g,'Oe').replace(/Ü/g,'Ue').replace(/ß/g,'ss');
const plain=s=>uml(s).toLowerCase();
const key=x=>plain(x).replace(/[-–…().,„“"!?]/g,' ').replace(/\s*\/\s*/g,'/').replace(/\s+/g,' ').trim();
function forms(w){const m=w.match(/^(der|die|das)\s*\/\s*(der|die|das) (.+)$/),out=new Set();
 (m?[m[1]+' '+m[3],m[2]+' '+m[3],w]:[w,...w.split(' / ')]).forEach(x=>[x,x.replace(/\s*\([^)]*\)/g,''),x.replace(/-\)/g,'').replace(/[()]/g,'')].forEach(y=>out.add(key(y))));out.delete('');return out}
const noun=c=>/^Nomen/.test(c[6])&&/^(der|die|das)\b/.test(c[1]);
function wordEl(w){const m=w.match(/^(der|die|das) (.+)$/);return m?h('span',{},h('span.'+m[1],{},m[1]),' '+m[2]):h('span',{},w)}
const gap=w=>{const a=[...w],ix=shuffle(a.map((c,i)=>i).filter(i=>i&&/[a-zäöüß]/i.test(a[i])));ix.slice(0,Math.max(1,Math.round(ix.length*.4))).forEach(i=>a[i]='_');return a.join(' ')};
function gapWord(w,first){const m=w.match(/^((?:der|die|das)(?:\s*\/\s*(?:der|die|das))?) (.+)$/),b=m?m[2]:w,g=x=>first?x[0]+' '+'_ '.repeat(Math.max(0,[...x].length-1)).trim():gap(x);
 return(m?'___  ':'')+b.split(/(\([^)]*\))/).map(p=>p[0]==='('?p:p.trim()?p.split(' ').map(q=>q&&/[a-zäöüß]/i.test(q)?g(q):q).join('   '):p).join(' ')}
const umlauts=inp=>h('div.row',{},['ä','ö','ü','ß'].map(ch=>btn(ch,()=>{const s=inp.selectionStart??inp.value.length,e=inp.selectionEnd??s;inp.setRangeText(ch,s,e,'end');inp.focus();inp.dispatchEvent(new Event('input'))},'',{onmousedown:e=>e.preventDefault(),style:'min-width:46px;justify-content:center'})));
function lvStat(l){const a=Object.values(CARDS[l]).flat(),s=a.filter(c=>S.srs[c[0]]);return{t:a.length,n:s.length,m:s.filter(c=>S.srs[c[0]][0]>=3).length}}
function nextNew(n){const out=[];let l=S.vl,ks=Object.keys(CARDS[l]).sort(),i=Math.max(0,ks.indexOf(S.vk));for(let k=0;k<ks.length&&out.length<n;k++){const L=CARDS[l][ks[(i+k)%ks.length]];for(const c of L)if(!S.srs[c[0]]&&out.length<n)out.push(c)}return out}

function vWords(){const st=LV.map(l=>[l,lvStat(l)]),due=dueWords().length,L=CARDS[S.vl],ks=Object.keys(L).sort();if(!L[S.vk])S.vk=ks[0];
 const lv=h('select',{'aria-label':'Trình độ',onchange:e=>{S.vl=e.target.value;S.vk='01';save();go()}},LV.map(l=>h('option',{value:l},l)));lv.value=S.vl;
 const lk=h('select',{'aria-label':'Lektion',onchange:e=>{S.vk=e.target.value;save();go()}},ks.map(k=>h('option',{value:k},'Lektion '+(+k)+' ('+L[k].filter(c=>S.srs[c[0]]).length+'/'+L[k].length+')')));lk.value=S.vk;
 const md=h('select',{'aria-label':'Cách kiểm tra',onchange:e=>{S.vm=e.target.value;save()}},[['gap','Điền chữ còn thiếu'],['ear','Nghe rồi gõ'],['vi','Nhớ cả từ từ nghĩa tiếng Việt']].map(([v,t])=>h('option',{value:v},t)));md.value=S.vm;
 const out=h('div.stack.s');const list=h('details',{ontoggle:()=>{if(list.open&&!list.dataset.x){list.dataset.x=1;list.append(h('ul.list',{},L[S.vk].map(c=>h('li',{},h('div.it',{},h('div',{},h('b',{},wordEl(c[1])),c[7]&&h('span.mut',{},'  '+c[7]),h('div.mut',{},c[4])),h('div.row',{},S.srs[c[0]]&&h('span.pill.'+(S.srs[c[0]][0]>=3?'g':'n'),{},S.srs[c[0]][0]>=3?'thuộc':'đang học'),btn('▶',()=>sayCard(c),'',{'aria-label':'Nghe '+c[1]})))))))}}},h('summary',{},'Xem danh sách từ của Lektion '+(+S.vk)));
 V.append(h('div.stack',{style:'gap:28px'},h('h1',{},'Từ vựng'),
  h('div.cols',{},h('section.panel.stack',{},h('h2',{},'Ôn từ đến hạn'),h('p',{},due?due+' từ cần ôn hôm nay. App nhắc lại từng từ sau 2, 5, 12, 30 rồi 75 ngày; từ sai quay lại vào hôm sau.':'Hôm nay không còn từ nào đến hạn.'),h('div',{},btn(due?'Ôn '+Math.min(20,due)+' từ':'Đã ôn xong',()=>location.hash='woerter/on',due?'p':'',{disabled:!due}))),
   h('section.panel.stack',{},h('h2',{},'Học từ mới'),h('div.row',{},lv,lk),md,h('p.mut',{},'Hôm nay đã học '+newToday()+'/'+S.goal+' từ mới.'),h('div',{},btn('Học 5 từ mới',()=>location.hash='woerter/moi','p')))),
  h('section',{},h('h2',{},'Kho từ'),h('div.stack',{style:'margin-top:12px'},st.map(([l,s])=>h('div.stack.s',{},h('div.row',{},h('b',{},l),h('span.sp'),h('span.mut',{},s.n+' đã học, '+s.m+' thuộc lâu, tổng '+s.t)),h('div.bar',{},h('i',{style:'width:'+pct(s.m,s.t)+'%'}),h('i',{style:'width:'+pct(s.n-s.m,s.t)+'%'})))))),
  list,out))}

/* phiên học: giới thiệu từ mới, kiểm tra, từ sai làm lại ngay trong phiên */
function session(kind){const isNew=kind==='moi',list=isNew?nextNew(5):shuffle(dueWords().slice(0,20)).map(id=>BYID[id]);
 const q=[...(isNew?list.map(c=>['intro',c]):[]),...(isNew?shuffle(list):list).map(c=>['test',c])],total=q.length;let i=0,good=0,bad=[];
 const bar=h('i'),body=h('div.stack'),wrap=h('div.sess.stack',{},h('div.row',{},h('a.b',{href:'#woerter'},'Thoát'),h('div.bar.sp',{},bar)),body);V.append(wrap);
 const step=()=>{hush();body.textContent='';bar.style.width=100*i/q.length+'%';
  if(i>=q.length){body.append(h('h1',{},'Xong '+list.length+' từ'),h('p',{},'Đúng ngay lần đầu: '+good+'/'+list.length+'.'),bad.length>0&&h('div.panel.stack.s',{},h('h3',{},'Cần chú ý'),bad.map(c=>h('p',{},wordEl(c[1]),': '+c[4]))),h('div.row',{},isNew?nextNew(1).length>0&&btn('Học 5 từ tiếp',()=>go(),'p'):dueWords().length>0&&btn('Ôn tiếp',()=>go(),'p'),h('a.b',{href:'#heute'},'Về Hôm nay')));return}
  const[t,c]=q[i],next=()=>{i++;step()};
  if(t==='intro'){sayCard(c);const n=btn('Tiếp',next,'p');body.append(h('div.panel.stack',{},h('p.mut',{},'Từ mới '+(i+1)+'/'+list.length),h('div.word',{},wordEl(c[1])),h('p',{style:'font-size:21px'},c[4]),c[7]&&h('p.mut',{},'Số nhiều: '+c[7]),h('p',{},h('span',{lang:'de'},c[2]),h('br'),h('span.mut',{},c[5])),h('div.row',{},btn('▶ Nghe',()=>sayCard(c)),h('span.sp'),n)));n.focus();return}
  const box=S.srs[c[0]]?.[0]||0,mode=t==='again'?'gap':isNew?S.vm:box>=2?'vi':box===1?'ear':'gap';
  if(q[i+1]&&q[i+1][1][3])fetch('audio/'+q[i+1][1][3]+'.mp3').catch(()=>{});
  test(body,c,mode,t==='again',ok=>{if(t==='test'){if(ok)good++;else{bad.push(c);q.push(['again',c])}}},next)};step()}
function test(box,c,mode,again,res,next){const ok1=forms(c[1]);let first=true,solved=false;
 const inp=h('input.big',{type:'text',placeholder:noun(c)?'Gõ cả der/die/das':'Gõ lại cả từ',autocapitalize:'off',autocomplete:'off',spellcheck:false,lang:'de','aria-label':'Câu trả lời'}),fb=h('div'),nx=btn('Tiếp',next,'p',{hidden:true}),ck=btn('Kiểm tra',()=>check(),'p');
 const check=()=>{if(solved){next();return}if(!inp.value.trim())return;const ok=ok1.has(key(inp.value));if(first){first=false;if(!again)grade(c[0],ok);res(ok)}
  fb.textContent='';if(!ok){fb.append(h('div.fb.r',{},h('b.r',{},'Chưa đúng. '),'Từ đúng: ',h('b',{},wordEl(c[1])),'. Gõ lại cho nhớ.'));inp.value='';inp.focus();return}
  solved=true;inp.readOnly=true;const low=noun(c)&&/^[a-zäöü]/.test(inp.value.trim().replace(/^(der|die|das)\s+/i,''));
  fb.append(h('div.fb.g.stack.s',{},h('p',{},h('b.g',{},'Đúng. '),h('b',{},wordEl(c[1])),c[7]?', '+c[7]:'',low?'. Nhớ viết hoa danh từ.':''),h('p',{},h('span',{lang:'de'},c[2]),h('br'),h('span.mut',{},c[5]))));sayCard(c);ck.hidden=true;nx.hidden=false;nx.focus()};
 inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check()}};
 box.append(h('div.panel.stack',{},h('p.mut',{},again?'Làm lại từ vừa sai':{gap:'Điền chữ còn thiếu, gõ lại cả từ',ear:'Nghe rồi gõ lại cả từ',vi:'Nhớ lại cả từ'}[mode]),
  mode==='ear'?h('div.row',{},btn('▶ Nghe lại',()=>sayCard(c),'y'),h('span.mut',{},c[6])):h('div.stack.s',{},h('div.word',{},h('span.gap',{},gapWord(c[1],mode==='vi'))),h('p',{style:'font-size:20px'},c[4])),
  inp,umlauts(inp),fb,h('div.row',{},mode!=='ear'&&btn('▶ Nghe',()=>sayCard(c)),h('span.sp'),ck,nx)));
 if(mode==='ear')sayCard(c);inp.focus({preventScroll:true})}

/* ---------- Bài đọc, bài nghe ---------- */
const letters='abcdefghij'.split(''),SK={L:'Lesen',H:'Hören',S:'Schreiben',P:'Sprechen'},SKV={L:'Đọc',H:'Nghe',S:'Viết',P:'Nói'};
const right=(p,it)=>p.k==='match'?it.l:it.a;
const opts=(p,b,it)=>p.k==='who'?b.who:it.o;
const items=p=>p.blocks.flatMap((b,bi)=>b.i.map((it,ii)=>[b,bi,it,ii]));
const scoreOf=(p,ans)=>items(p).filter(([b,bi,it,ii])=>ans[bi+'-'+ii]===right(p,it)).length;
function rich(t){return t.split(/(\*\*[^*]+\*\*)/).map(x=>x.startsWith('**')?h('b',{},x.slice(2,-2)):x)}
const textEl=x=>x.split('\n\n').map(t=>h('p',{},rich(t)));
const adsEl=p=>h('div.ads',{},p.ads.map(a=>h('div',{},h('b',{},a[0]+'  '+a[1]),h('br'),a[2])));
function question(p,b,bi,it,ii,no,ans,show,onans){const k=bi+'-'+ii,a=ans[k],r=right(p,it),nm='q'+no+'-'+Math.random().toString(36).slice(2,6);let op;
 if(p.k==='match'){const s=h('select',{'aria-label':'Quảng cáo cho câu '+no,disabled:show,onchange:()=>{ans[k]=s.value||undefined;onans()}},h('option',{value:''},'Chọn'),[...letters,'0'].map(l=>h('option',{value:l},l==='0'?'0 (không có)':l)));s.value=a||'';op=h('div.row',{},s,show&&h('span.'+(a===r?'good':'bad'),{},a===r?'Đúng':'Đáp án: '+r))}
 else{const o=opts(p,b,it),short=o.every(x=>x.length<16)&&p.k!=='mc';op=h('div.op'+(short?'.h':''),{role:'radiogroup'},o.map((t,j)=>h('label'+(show&&j===r?'.ok':show&&j===a?'.no':''),{},h('input',{type:'radio',name:nm,checked:a===j,disabled:show,onchange:()=>{ans[k]=j;onans()}}),h('span',{},(short?'':'abc'[j]+'  ')+t))))}
 return h('div.q',{},h('p',{lang:'de'},no+'. '+it.q),op,show&&h('p.why',{},h('b.'+(a===r?'good':'bad'),{},a===r?'Đúng. ':a===undefined?'Chưa trả lời. ':'Sai. '),it.w))}
/* ctx: ans, show, exam (giới hạn số lần nghe), plays */
function partEl(p,ctx,start=1){let no=start;const onans=ctx.onans||(()=>{}),two=!!p.min&&!p.plays;
 return h('div.stack',{style:'gap:26px'},h('p.mut',{},p.vi),p.blocks.map((b,bi)=>{const qs=h('div',{},b.i.map((it,ii)=>question(p,b,bi,it,ii,no++,ctx.ans,ctx.show,onans)));
  const left=h('div.text',{lang:'de'},h('h3',{style:'margin-bottom:10px'},b.h),b.au&&audioBox(b.au,b.du,ctx.exam?{max:p.plays,used:ctx.plays[b.au]||0,onuse:n=>{ctx.plays[b.au]=n;onans()}}:{}),b.au&&!ctx.exam&&!ctx.show&&h('p.mut',{style:'margin-top:8px'},'Trong bài thi, phần này được nghe '+(p.plays===2?'hai lần.':'một lần.')),b.x&&textEl(b.x),p.ads&&adsEl(p),b.a&&ctx.show&&h('details',{},h('summary',{},'Xem lời thoại'),b.a.map(([w,t])=>h('p',{},w&&h('b',{},w+': '),t))));
  return h('div.read'+(two?'.two':''),{},left,qs)}))}
const refPart=ref=>{const[t,m,i]=ref.split('-');return EX.find(x=>x.id===t)[m][+i]};
const unlocked=t=>t.id==='u1'||S.tests.some(x=>x.id===t.id);

function vPart(ref){const[t,m]=ref.split('-'),p=refPart(ref);if(m==='S')return vWrite(ref,p);if(m==='P')return vSpeak(ref,p);
 const ctx={ans:{},show:false},box=h('div'),foot=h('div.row');const n=items(p).length;
 const draw=()=>{box.replaceChildren(partEl(p,ctx));foot.replaceChildren(...(ctx.show?[h('b',{style:'font-size:20px'},scoreOf(p,ctx.ans)+'/'+n+' câu đúng'),h('span.sp'),btn('Làm lại',()=>{ctx.ans={};ctx.show=false;draw();scrollTo(0,0)}),h('a.b.p',{href:'#ueben'},'Phần khác')]:[btn('Chấm bài',()=>{const miss=n-Object.values(ctx.ans).filter(x=>x!==undefined).length;const fin=()=>{hush();ctx.show=true;const s=scoreOf(p,ctx.ans);log(SK[m],s,n);items(p).forEach(([b,bi,it,ii])=>mark('x:'+ref+'-'+bi+'-'+ii,{type:'x',ref,bi,ii},ctx.ans[bi+'-'+ii]===right(p,it)));if(!S.best[ref]||s>=S.best[ref][0])S.best[ref]=[s,n,day()];save();draw();scrollTo(0,0)};miss?ask('Còn '+miss+' câu chưa trả lời','Câu bỏ trống tính là sai.','Chấm luôn',fin):fin()},'p')]))};
 V.append(h('div.stack',{style:'gap:20px'},h('a',{href:'#ueben'},'Kỹ năng'),h('h1',{},SK[m]+' Teil '+(+ref.split('-')[2]+1)+': '+p.t),box,foot));draw()}

/* ---------- Viết ---------- */
const CRIT={S:[['Đủ ý','Đủ các ý đề yêu cầu, đúng độ dài, đúng giọng (du hoặc Sie)'],['Mạch lạc','Có mở đầu, kết, từ nối: weil, deshalb, außerdem'],['Từ vựng','Từ đúng nghĩa, đa dạng, không lặp'],['Ngữ pháp','Vị trí động từ, thì, cách, viết hoa danh từ']],P:[['Đủ ý, tương tác','Nói đủ các điểm, có phản ứng với người đối diện'],['Mạch lạc','Câu nối với nhau, ít ngập ngừng'],['Từ vựng','Từ đúng nghĩa, đa dạng'],['Ngữ pháp','Vị trí động từ, thì, cách']],A:[['Phát âm','Người nghe hiểu dễ dàng, đúng trọng âm, ngữ điệu']]};
const G=[['Tốt',1],['Khá',.75],['Tạm',.5],['Yếu',.25],['Chưa',0]];
function rate(crit,val,on){return h('div.rate',{},crit.map(([n,d],i)=>{const seg=h('div.seg',{role:'group','aria-label':n});const draw=()=>seg.replaceChildren(...G.map(([t,g])=>h('button',{type:'button','aria-pressed':String(val[i]===g),onclick:()=>{val[i]=g;draw();on()}},t)));draw();return h('div',{},h('p',{},h('b',{},n),h('span.mut',{},'  '+d)),seg)}))}
const pts=(val,n,max)=>val.filter(x=>x!==undefined).length<n?null:Math.round(max*val.reduce((a,x)=>a+x,0)/n);
const promptS=(p,t)=>'Hãy chấm bài viết tiếng Đức như giám khảo Goethe-Zertifikat B1.\nĐề ('+p.pts+' điểm, khoảng '+p.n+' từ): '+p.task+' '+p.p.join(' ')+'\n\nBài làm:\n'+t+'\n\nTrả lời bằng tiếng Việt: 1) Xếp loại từng tiêu chí (Tốt/Khá/Tạm/Yếu/Chưa): Đủ ý, Mạch lạc, Từ vựng, Ngữ pháp. 2) Bản sửa hoàn chỉnh. 3) Ba lỗi quan trọng nhất, giải thích ngắn. 4) Hai cách diễn đạt hay hơn ở mức B1.';
const promptP=p=>'Tôi gửi kèm bản thu âm phần nói tiếng Đức. Hãy chấm như giám khảo Goethe-Zertifikat B1.\nĐề: '+p.task+' '+p.p.join(' ')+'\n\nTrả lời bằng tiếng Việt: 1) Chép lại lời tôi nói. 2) Xếp loại (Tốt/Khá/Tạm/Yếu/Chưa): Đủ ý và tương tác, Mạch lạc, Từ vựng, Ngữ pháp, Phát âm. 3) Ba lỗi quan trọng nhất và cách sửa. 4) Một phiên bản hay hơn ở mức B1.';
function autoCheck(p,t){const n=words(t),r=[];r.push([n>=p.n*.85,n+' từ (cần khoảng '+p.n+')']);
 if(/Mail|Nachricht/.test(p.t)){const f=/Formell/.test(p.t);r.push([f?/^sehr geehrte/i.test(t.trim()):/^(liebe|hallo|hi)/i.test(t.trim()),f?'Mở đầu: Sehr geehrte Frau / Sehr geehrter Herr …':'Mở đầu: Liebe … / Lieber … / Hallo …']);r.push([f?/mit freundlichen gr(ü|ue)(ß|ss)en/i.test(t):/(gr(ü|ue)(ß|ss)e|bis bald|dein)/i.test(t),f?'Kết: Mit freundlichen Grüßen':'Kết: Liebe Grüße / Viele Grüße']);if(f)r.push([!/\b(du|dir|dich|dein\w*)\b/i.test(t),'Dùng Sie, không dùng du'])}
 else r.push([/(meiner meinung nach|ich finde|ich denke|ich bin der meinung|ich glaube)/i.test(t),'Có câu nêu ý kiến: Meiner Meinung nach …']);
 const c=(t.match(/\b(weil|dass|obwohl|wenn|damit|deshalb|trotzdem|außerdem|denn|einerseits|andererseits|danach|zuerst)\b/gi)||[]).length;r.push([c>=(p.n>50?3:1),'Từ nối: '+c+' (nên có ít nhất '+(p.n>50?3:1)+')']);return r}
function writer(p,get,set){const ta=h('textarea',{rows:p.n>50?11:7,lang:'de',spellcheck:false,placeholder:'Viết bằng tiếng Đức',value:get()||''}),c=h('b'),cnt=()=>{c.textContent=words(ta.value)+'/'+p.n+' từ'};ta.oninput=()=>{set(ta.value);cnt()};cnt();return{ta,el:h('div.stack.s',{},h('div.row',{},umlauts(ta),h('span.sp'),c),ta)}}
const taskEl=p=>h('div.stack.s',{lang:'de'},h('p',{style:'font-weight:500'},p.task),h('ul',{style:'margin:0;padding-left:22px'},p.p.map(x=>h('li',{},x))));
function judgeS(p,text,val,on){const o=h('span.mut');return h('div.stack',{},h('div',{},autoCheck(p,text).map(([ok,t])=>h('p',{},h('b.'+(ok?'good':'bad'),{},ok?'✓ ':'✗ '),t))),h('div.row',{},btn('Sao chép để nhờ AI chấm',()=>copy(promptS(p,text),o)),o),h('details',{},h('summary',{},'Xem bài mẫu'),h('div.text',{lang:'de'},p.s.split('\n\n').map(x=>h('p',{style:'white-space:pre-line'},x)))),h('p.mut',{},'Tự chấm, hoặc nhập theo nhận xét của AI hay thầy cô:'),rate(CRIT.S,val,on))}
function vWrite(ref,p){const res=h('div'),w=writer(p,()=>S.draft[ref],v=>{S.draft[ref]=v;save()}),val=[];let logged=false;
 V.append(h('div.stack',{style:'gap:20px'},h('a',{href:'#ueben'},'Kỹ năng'),h('h1',{},'Schreiben '+(+ref.split('-')[2]+1)+': '+p.t),h('p.mut',{},p.vi+' Trong bài thi có khoảng '+p.min+' phút.'),h('div.panel',{},taskEl(p)),w.el,h('div.row',{},btn('Nộp bài',()=>{if(words(w.ta.value)<8){res.replaceChildren(h('p.bad',{},'Bài còn quá ngắn. Viết thêm rồi nộp.'));return}
  const out=h('b',{style:'font-size:20px'});val.length=0;logged=false;res.replaceChildren(h('div.panel.stack',{},h('h2',{},'Kiểm tra bài'),judgeS(p,w.ta.value,val,()=>{const s=pts(val,4,p.pts);if(s==null)return;out.textContent=s+'/'+p.pts+' điểm (ước tính)';if(!logged){logged=true;log('Schreiben',s,p.pts)}S.best[ref]=[s,p.pts,day()];save()}),out));res.scrollIntoView({behavior:'smooth'})},'p'),h('span.mut',{},'Bài đang viết được tự lưu.')),res))}

/* ---------- Nói ---------- */
function speakBody(p,name){const wrap=h('div.stack');
 if(p.turns){p.turns.forEach((t,i)=>{const o=h('p.mut');wrap.append(h('div.q.stack.s',{},h('div.row',{},btn('▶ Bạn cùng thi',()=>play(p.au[i],t),'y'),recorder(o,name+'-'+(i+1))),h('details',{},h('summary',{},'Xem câu của bạn cùng thi'),h('p',{lang:'de'},t)),o))})}
 else{const o=h('p.mut');wrap.append(h('div.row',{},recorder(o,name)),o)}return wrap}
function judgeP(p,val,on){const o=h('span.mut');return h('div.stack',{},h('div.row',{},btn('Sao chép câu lệnh nhờ AI chấm',()=>copy(promptP(p),o)),o),h('p.mut',{},'Bấm "Tải bản thu", rồi gửi bản thu kèm câu lệnh này cho Gemini hoặc AI nghe được âm thanh.'),h('details',{},h('summary',{},'Xem và nghe bài mẫu'),h('div',{style:'margin:8px 0'},audioBox(p.m,0)),h('div.text',{lang:'de'},p.s.split('\n').filter(Boolean).map(x=>h('p',{},x)))),h('p.mut',{},'Tự chấm, hoặc nhập theo nhận xét của AI hay thầy cô:'),rate(CRIT.P,val,on))}
function vSpeak(ref,p){const val=[],out=h('b',{style:'font-size:20px'});let logged=false;
 V.append(h('div.stack',{style:'gap:20px'},h('a',{href:'#ueben'},'Kỹ năng'),h('h1',{},'Sprechen Teil '+(+ref.split('-')[2]+1)+': '+p.t),h('p.mut',{},p.vi+' Khoảng '+p.min+' phút.'),h('div.panel',{},taskEl(p)),speakBody(p,'noi-'+ref),h('a',{href:'#ueben/red'},'Mẫu câu hay dùng khi nói'),
  h('div.panel.stack',{},h('h2',{},'Sau khi nói'),judgeP(p,val,()=>{const s=pts(val,4,p.pts);if(s==null)return;out.textContent=s+'/'+p.pts+' điểm (ước tính)';if(!logged){logged=true;log('Sprechen',s,p.pts)}S.best[ref]=[s,p.pts,day()];save()}),out)))}

/* ---------- Kỹ năng ---------- */
const bestPill=ref=>{const b=S.best[ref];return b?h('span.pill.'+(pct(b[0],b[1])>=60?'g':'r'),{},b[0]+'/'+b[1]):h('span.pill.n',{},'chưa làm')};
function vSkills(){const sets=EX.filter(unlocked).sort((a,b)=>a.id==='u1'?-1:1),nq=dueQ().length;
 const sec=m=>h('section',{},h('h2',{},SK[m]+' ',h('span.mut',{},SKV[m])),h('ul.list',{},sets.flatMap(t=>t[m].map((p,i)=>h('li',{},h('a',{href:'#ueben/'+t.id+'-'+m+'-'+i},h('div',{},h('b',{},'Teil '+(i+1)+': '+p.t),sets.length>1&&h('span.mut',{},t.id==='u1'?'  bộ luyện':'  đề đã thi')),bestPill(t.id+'-'+m+'-'+i)))))));
 V.append(h('div.stack',{style:'gap:30px'},h('h1',{},'Luyện kỹ năng'),nq>0&&h('div.panel.row',{},h('p.sp',{},nq+' câu từng làm sai đã đến ngày ôn lại.'),h('a.b.p',{href:'#ueben/sai'},'Ôn câu sai')),
  h('div.cols',{},sec('H'),sec('L'),sec('P'),sec('S'),
   h('section',{},h('h2',{},'Grammatik ',h('span.mut',{},'Ngữ pháp')),h('ul.list',{},XT.g.map(g=>h('li',{},h('a',{href:'#ueben/'+g.id},h('b',{},g.t),bestPill(g.id)))))),
   h('section',{},h('h2',{},'Nền tảng'),h('ul.list',{},h('li',{},h('a',{href:'#ueben/red'},h('b',{},'Mẫu câu để nói và viết'),h('span.pill.n',{},XT.r.reduce((a,x)=>a+x.i.length,0)+' câu'))),LES.d.map((d,i)=>h('li',{},h('a',{href:'#ueben/a2-'+i},h('b',{},'A2, bài '+(i+1)+': '+d.t.split(' · ')[0]),bestPill('a2-'+i))))))),
  h('p.mut',{},'Phần của đề thi thử sẽ mở ở đây sau khi thi xong. Mọi đề đều được viết riêng cho app theo dạng Goethe-Zertifikat B1, không phải đề chính thức.')))}
/* bộ câu trắc nghiệm nhỏ: ngữ pháp, bài A2 */
function quiz(list,done,k='mc'){const p={k,min:0,plays:1,vi:'',blocks:[{h:'',i:list}]},ctx={ans:{},show:false},box=h('div'),n=list.length,f=h('div.row');
 const draw=()=>{box.replaceChildren(...list.map((it,i)=>question(p,p.blocks[0],0,it,i,i+1,ctx.ans,ctx.show,()=>{})));f.replaceChildren(ctx.show?h('b',{style:'font-size:20px'},scoreOf(p,ctx.ans)+'/'+n+' câu đúng'):btn('Chấm bài',()=>{ctx.show=true;const s=scoreOf(p,ctx.ans);draw();done(s,n,i=>ctx.ans['0-'+i]===list[i].a)},'p'))};draw();return h('div.stack',{},box,f)}
function vGram(id){const g=XT.g.find(x=>x.id===id);V.append(h('div.stack',{style:'gap:18px;max-width:720px'},h('a',{href:'#ueben'},'Kỹ năng'),h('h1',{},g.t),h('div.fb',{style:'background:var(--soft)'},g.tip),quiz(g.i,(s,n,ok)=>{log('Grammatik',s,n);g.i.forEach((x,i)=>mark('x:'+id+'-'+i,{type:'g',id,i},ok(i)));if(!S.best[id]||s>=S.best[id][0])S.best[id]=[s,n,day()];save()}),h('div.row',{},btn('Làm lại',()=>go()),h('a.b',{href:'#ueben'},'Bài khác'))))}
function vRed(){V.append(h('div.stack',{style:'gap:24px;max-width:760px'},h('a',{href:'#ueben'},'Kỹ năng'),h('h1',{},'Mẫu câu để nói và viết'),h('p',{},'Nghe, nhắc lại, học thuộc. Từ màu đỏ là từ máy chưa nghe ra. Đây không phải điểm phát âm.'),XT.r.map((g,i)=>h('section',{},h('h2',{},g.t),g.i.map(([d,v],j)=>sentence(d,v,'r/'+(i+1)+'-'+(j+1)))))))}
const norm=s=>s.toLowerCase().replace(/uhr|euro|cent|€|%|°|\s/g,'').replace(/[,:h]/g,'.').replace(/\.$/,'').split('.').map(x=>x.replace(/^0+(?=\d)/,'')).join('.');
function vA2(i){const d=LES.d[i],ref='a2-'+i;let got=0,tot=0;const add=(s,n)=>{got+=s;tot+=n;if(tot>=11)S.best[ref]=[got,tot,day()];log('Hören',s,n)};
 const ins=d.n.map(()=>h('input',{type:'text',placeholder:'21, 7:30, 3,50 hoặc 24.1',autocomplete:'off'})),outs=d.n.map(()=>h('p'));
 const nb=btn('Chấm bài',()=>{let s=0;d.n.forEach((x,j)=>{const ok=ins[j].value.trim()&&norm(ins[j].value)===norm(x[1]);s+=ok?1:0;outs[j].replaceChildren(h('b.'+(ok?'good':'bad'),{},ok?'Đúng':'Sai. Đáp án: '+x[1]),ok?'':' ('+x[0]+')')});nb.disabled=true;add(s,d.n.length)},'p');
 const pass=(k,t)=>{const sc=h('div');return h('section.stack',{},h('h2',{},t),audioBox('l/'+LES.au[d[k].x],0),quiz(d[k].q.map(q=>({q:q[0],o:q[1],a:q[2],w:''})),(s,n)=>{add(s,n);sc.append(h('p',{lang:'de'},d[k].x))}),sc)};
 const o=h('p.mut');
 V.append(h('div.stack',{style:'gap:30px;max-width:760px'},h('a',{href:'#ueben'},'Kỹ năng'),h('h1',{},d.t),h('section.stack',{},h('h2',{},'Nghe số, giờ, giá'),d.n.map((x,j)=>h('div.stack.s',{},h('div.row',{},btn('▶ Câu '+(j+1),()=>sayLesson(x[0])),ins[j]),outs[j])),h('div',{},nb)),pass('b','Nghe đoạn 1'),pass('m','Nghe đoạn 2'),h('section',{},h('h2',{},'Nói theo câu mẫu'),d.s.map(t=>sentence(t))),
  h('section.stack',{},h('h2',{},'Trả lời'),h('p',{lang:'de'},d.f[0]),h('div.row',{},btn('▶ Nghe câu hỏi',()=>sayLesson(d.f[0])),recorder(o,'tra-loi')),o,h('details',{},h('summary',{},'Xem câu trả lời mẫu'),h('p',{lang:'de'},d.f[1]),btn('▶ Nghe',()=>sayLesson(d.f[1]))))))}
function vWrong(){const ks=dueQ().slice(0,12);V.append(h('a',{href:'#ueben'},'Kỹ năng'),h('h1',{style:'margin:10px 0 18px'},'Ôn câu sai'));if(!ks.length){V.append(h('p',{},'Hôm nay không còn câu nào cần ôn.'));return}
 ks.forEach(k=>{const r=S.rev[k].item,box=h('div.panel.stack',{style:'margin-bottom:16px'});let p,b,it,head;
  if(r.type==='x'){try{p=refPart(r.ref);b=p.blocks[r.bi];it=b.i[r.ii]}catch(e){}if(!it){delete S.rev[k];return}head=b.au?audioBox(b.au,b.du):h('details',{},h('summary',{},b.h),h('div.text',{lang:'de'},b.x&&textEl(b.x),p.ads&&adsEl(p)))}
  else if(r.type==='g'){const g=XT.g.find(x=>x.id===r.id);p={k:'mc'};b={};it=g.i[r.i];head=h('p.mut',{},g.t)}
  else if(r.type==='q'){p={k:'mc'};b={};it={q:r.q,o:r.o,a:r.a,w:''};head=r.text&&btn('▶ Nghe đoạn',()=>sayLesson(r.text))}
  else{const c=['',r.say||r.v?.[0]||'','','','','','',''],inp=h('input',{type:'text'}),o=h('p'),ans=r.type==='n'?r.ans:c[1];box.append(r.type==='n'?btn('▶ Nghe',()=>sayLesson(r.say)):h('p',{},r.v?.[2]||''),inp,btn('Kiểm tra',()=>{const ok=r.type==='n'?norm(inp.value)===norm(ans):forms(ans).has(key(inp.value));mark(k,r,ok);save();o.replaceChildren(h('b.'+(ok?'good':'bad'),{},ok?'Đúng':'Đáp án: '+ans))},'p'),o);V.append(box);return}
  const ans={},q=h('div'),draw=show=>q.replaceChildren(question(p,b,0,it,0,1,ans,show,()=>{}));draw(false);const bt=btn('Kiểm tra',()=>{const ok=ans['0-0']===right(p,it);if(ans['0-0']===undefined)return;mark(k,r,ok);save();draw(true);bt.hidden=true},'p');box.append(...[head,q,bt].filter(Boolean));V.append(box)})}

/* ---------- Thi thử ---------- */
const MIN={L:65,H:40,S:60,P:15};
const lastTest=(id,m)=>S.tests.filter(t=>t.id===id&&t.m===m).sort((a,b)=>b.ts-a.ts)[0];
function vExams(){if(S.cur){location.hash='pruefung/lauf';return}
 V.append(h('div.stack',{style:'gap:30px'},h('h1',{},'Thi thử Goethe B1'),h('p',{style:'max-width:70ch'},'Mỗi phần tối đa 100 điểm, từ 60 điểm là đỗ. Đồng hồ chạy liên tục, bài làm được tự lưu, có thể đóng trang rồi quay lại khi còn giờ. Bốn phần có thể làm vào các ngày khác nhau, giống kỳ thi thật.'),
  EX.map(t=>{const L=['L','H','S','P'].map(m=>[m,lastTest(t.id,m)]),all=L.every(x=>x[1]);return h('section',{},h('h2',{},t.t),t.id==='u1'&&h('p.mut',{},'Đề này dùng chung với mục Kỹ năng. Muốn điểm sát thật, hãy thi trước khi luyện.'),
   h('ul.list',{},L.map(([m,r])=>h('li',{},h('div.it',{},h('div',{},h('b',{},SK[m]),h('span.mut',{},'  '+SKV[m]+', '+MIN[m]+' phút'),r&&h('div',{},h('span.pill.'+(r.s>=60?'g':'r'),{},r.s+' điểm, '+(r.s>=60?'đỗ':'chưa đỗ')),h('span.mut',{},'  '+vn(r.d)+(m==='S'||m==='P'?', tự chấm':'')))),h('div.row',{},r?.ans&&h('a.b',{href:'#pruefung/'+r.ts},'Xem lại'),btn(r?'Thi lại':'Bắt đầu',()=>ask(SK[m]+', '+MIN[m]+' phút',{L:'5 phần, 30 câu. Nên ngồi máy tính để đọc dễ hơn.',H:'4 phần, 30 câu. Teil 1 và 4 nghe hai lần, Teil 2 và 3 chỉ nghe một lần. Hãy đeo tai nghe.',S:'3 bài viết: 80, 80 và 40 từ.',P:'15 phút chuẩn bị, sau đó nói 3 phần. Cần micro. Mở bằng Chrome hoặc Safari.'}[m],'Bắt đầu tính giờ',()=>{S.cur={id:t.id,m,end:Date.now()+MIN[m]*6e4,ans:{},plays:{},part:0,step:0};save();location.hash='pruefung/lauf'}),r?'':'p')))))),
   all&&h('p',{style:'margin-top:12px;font-weight:600'},L.every(x=>x[1].s>=60)?'Cả bốn phần đều đạt từ 60 điểm.':'Cần thi lại: '+L.filter(x=>x[1].s<60).map(x=>SK[x[0]]).join(', ')+'.'))})))}
let clockT=null;
function clock(onend){const e=h('div.clock',{role:'timer'}),tick=()=>{if(!S.cur)return;const s=(S.cur.end-Date.now())/1000;e.textContent=mmss(s);if(s<=0){clearInterval(clockT);onend()}};clearInterval(clockT);clockT=setInterval(tick,500);setTimeout(tick);return e}
function finish(s,extra){hush();clearInterval(clockT);const c=S.cur,r={id:c.id,m:c.m,d:day(),ts:Date.now(),s,...extra};S.tests.push(r);S.cur=null;log(SK[c.m],s,100);save();return r}
function vRun(){const c=S.cur;if(!c){location.hash='pruefung';return}const t=EX.find(x=>x.id===c.id),parts=t[c.m];
 const quit=btn('Bỏ bài thi',()=>ask('Bỏ bài thi này?','Bài làm sẽ bị xóa và không tính điểm.','Bỏ bài',()=>{hush();clearInterval(clockT);S.cur=null;save();location.hash='pruefung';go()}));
 if(c.m==='L'||c.m==='H'){const n0=parts.map(p=>items(p).length),box=h('div'),tabs=h('div.tabs');
  const cnt=i=>Object.values(c.ans[i]||{}).filter(x=>x!==undefined).length;
  const submit=()=>{let raw=0;parts.forEach((p,i)=>{const a=c.ans[i]||{},ref=c.id+'-'+c.m+'-'+i,sc=scoreOf(p,a);raw+=sc;if(!S.best[ref]||sc>=S.best[ref][0])S.best[ref]=[sc,n0[i],day()];items(p).forEach(([b,bi,it,ii])=>mark('x:'+ref+'-'+bi+'-'+ii,{type:'x',ref,bi,ii},a[bi+'-'+ii]===right(p,it)))});const r=finish(Math.round(raw*100/30),{raw,ans:c.ans});location.hash='pruefung/'+r.ts};
  const dt=()=>tabs.replaceChildren(...parts.map((p,i)=>h('button',{type:'button','aria-current':i===c.part?'true':null,onclick:()=>{hush();c.part=i;save();draw();scrollTo(0,0)}},'Teil '+(i+1)+' ('+cnt(i)+'/'+n0[i]+')')));
  const draw=()=>{dt();c.ans[c.part]=c.ans[c.part]||{};const start=1+n0.slice(0,c.part).reduce((a,b)=>a+b,0);
   box.replaceChildren(h('h1',{style:'margin-bottom:12px'},SK[c.m]+' Teil '+(c.part+1)+': '+parts[c.part].t),partEl(parts[c.part],{ans:c.ans[c.part],exam:true,plays:c.plays,onans:()=>{save();dt()}},start),h('div.row',{style:'margin-top:20px'},c.part<parts.length-1&&btn('Sang Teil '+(c.part+2),()=>{hush();c.part++;save();draw();scrollTo(0,0)},'p')))};
  V.append(h('div.exbar',{},clock(submit),tabs,h('span.sp'),btn('Nộp bài',()=>{const miss=30-parts.reduce((a,p,i)=>a+cnt(i),0);ask('Nộp bài '+SK[c.m]+'?',miss?'Còn '+miss+' câu chưa trả lời.':'Đã trả lời đủ 30 câu.','Nộp bài',submit)},'y')),box,h('div',{style:'margin-top:30px'},quit));draw();return}
 if(c.m==='S'){const end=()=>{c.step=1;save();go()};
  if(!c.step){V.append(h('div.exbar',{},clock(end),h('b',{},'Schreiben: 3 bài'),h('span.sp'),btn('Nộp bài',()=>ask('Nộp bài Schreiben?','Sau khi nộp không sửa được nữa.','Nộp bài',end),'y')),h('div.stack',{style:'gap:34px'},parts.map((p,i)=>h('section.stack',{},h('h2',{},'Aufgabe '+(i+1)+': '+p.t+' ',h('span.mut',{},'khoảng '+p.min+' phút, '+p.pts+' điểm')),taskEl(p),writer(p,()=>c.ans[i],v=>{c.ans[i]=v;save()}).el)),quit));return}
  c.val=c.val||parts.map(()=>[]);const sum=h('b',{style:'font-size:20px'}),bt=btn('Lưu kết quả',()=>{const r=finish(total(),{ans:c.ans,val:c.val});parts.forEach((p,i)=>S.best[c.id+'-S-'+i]=[pts(c.val[i],4,p.pts),p.pts,day()]);save();location.hash='pruefung/'+r.ts},'p',{disabled:true});
  const total=()=>{const a=parts.map((p,i)=>pts(c.val[i],4,p.pts));return a.includes(null)?null:a.reduce((x,y)=>x+y,0)},up=()=>{save();const s=total();bt.disabled=s==null;sum.textContent=s==null?'Chấm đủ 3 bài để có điểm':s+'/100 điểm'};up();
  V.append(h('div.stack',{style:'gap:28px'},h('h1',{},'Chấm bài Schreiben'),h('p',{},'App không tự chấm được bài viết. Nhờ AI hoặc thầy cô ở trung tâm nhận xét, rồi nhập mức cho từng tiêu chí. Điểm là ước tính.'),parts.map((p,i)=>h('section.panel.stack',{},h('h2',{},'Aufgabe '+(i+1)+': '+p.t),h('details',{},h('summary',{},'Đề bài'),taskEl(p)),h('div',{lang:'de',style:'white-space:pre-wrap'},c.ans[i]||'(bỏ trống)'),judgeS(p,c.ans[i]||'',c.val[i],up))),h('div.row',{},sum,h('span.sp'),bt),quit));return}
 /* Sprechen */
 if(!c.step){const nx=()=>{c.step=1;save();go()};V.append(h('div.exbar',{},clock(nx),h('b',{},'Chuẩn bị 15 phút'),h('span.sp'),btn('Bắt đầu nói',nx,'y')),h('div.stack',{style:'gap:28px'},h('p',{},'Ghi ý chính, đừng viết cả câu. Trong phòng thi không được đọc nguyên văn.'),parts.map((p,i)=>h('section.stack.s',{},h('h2',{},'Teil '+(i+1)+': '+p.t),taskEl(p))),h('textarea',{rows:8,placeholder:'Ghi chú',value:c.ans.n||'',oninput:e=>{c.ans.n=e.target.value;save()}}),quit));return}
 clearInterval(clockT);c.val=c.val||[[],[],[],[]];const total=()=>{const a=[...parts.map((p,i)=>pts(c.val[i],4,p.pts)),pts(c.val[3],1,16)];return a.includes(null)?null:a.reduce((x,y)=>x+y,0)},sum=h('b',{style:'font-size:20px'}),bt=btn('Lưu kết quả',()=>{const s=total();parts.forEach((p,i)=>S.best[c.id+'-P-'+i]=[pts(c.val[i],4,p.pts),p.pts,day()]);finish(s,{val:c.val});location.hash='pruefung'},'p',{disabled:true}),up=()=>{save();const s=total();bt.disabled=s==null;sum.textContent=s==null?'Chấm đủ các phần để có điểm':s+'/100 điểm'};up();
 V.append(h('div.stack',{style:'gap:28px'},h('h1',{},'Sprechen'),h('p',{},'Nói lần lượt ba phần. Bản thu chỉ nằm trên máy này đến khi đóng trang, nên bấm "Tải bản thu" nếu muốn giữ hoặc gửi cho người khác.'),c.ans.n&&h('details',{},h('summary',{},'Ghi chú của tôi'),h('p',{style:'white-space:pre-wrap'},c.ans.n)),parts.map((p,i)=>h('section.panel.stack',{},h('h2',{},'Teil '+(i+1)+': '+p.t+' ',h('span.mut',{},p.min+' phút, '+p.pts+' điểm')),taskEl(p),speakBody(p,'thi-noi-teil'+(i+1)),h('details',{},h('summary',{},'Chấm Teil '+(i+1)),judgeP(p,c.val[i],up)))),h('section.panel',{},rate(CRIT.A,c.val[3],up)),h('div.row',{},sum,h('span.sp'),bt),quit))}
function vResult(ts){const r=S.tests.find(x=>x.ts===+ts);if(!r){location.hash='pruefung';return}const t=EX.find(x=>x.id===r.id),parts=t[r.m],box=h('div'),tabs=h('div.tabs');let cur=0;
 V.append(h('div.stack',{style:'gap:20px'},h('a',{href:'#pruefung'},'Thi thử'),h('h1',{},t.t+', '+SK[r.m]),h('div.row',{style:'gap:20px;align-items:end'},h('div.score.'+(r.s>=60?'good':'bad'),{},String(r.s)),h('div',{},h('p',{style:'font-weight:600'},r.s>=60?'Đạt, từ 60 điểm là đỗ':'Chưa đạt, còn thiếu '+(60-r.s)+' điểm'),r.raw!=null&&h('p.mut',{},r.raw+'/30 câu đúng, thi ngày '+vn(r.d)))),
  r.m==='S'?parts.map((p,i)=>h('section.panel.stack',{},h('h2',{},'Aufgabe '+(i+1)+': '+p.t),h('div',{lang:'de',style:'white-space:pre-wrap'},r.ans[i]||'(bỏ trống)'),h('details',{},h('summary',{},'Xem bài mẫu'),h('p',{lang:'de',style:'white-space:pre-wrap'},p.s)))):[h('p',{},'Câu sai sẽ quay lại trong mục Ôn câu sai từ ngày mai.'),tabs,box]));
 if(r.m==='S')return;const draw=()=>{hush();tabs.replaceChildren(...parts.map((p,i)=>h('button',{type:'button','aria-current':i===cur?'true':null,onclick:()=>{cur=i;draw()}},'Teil '+(i+1)+' ('+scoreOf(p,r.ans[i]||{})+'/'+items(p).length+')')));box.replaceChildren(partEl(parts[cur],{ans:r.ans[cur]||{},show:true},1+parts.slice(0,cur).reduce((a,p)=>a+items(p).length,0)))};draw()}

/* ---------- Hôm nay ---------- */
function pick(m){const L=[];EX.filter(unlocked).forEach(t=>t[m].forEach((p,i)=>{const ref=t.id+'-'+m+'-'+i,b=S.best[ref];L.push([b?1+pct(b[0],b[1])/100+(b[2]>=day(-3)?1:0):0,ref,'Teil '+(i+1)+': '+p.t,p.min||10])}));return L.sort((a,b)=>a[0]-b[0])[0]}
function plan(){const n=Math.floor(Date.now()/864e5),due=dueWords().length,nq=dueQ().length,nt=newToday(),r=[];
 const rev=Object.keys(S.srs).some(id=>S.srs[id][2]===day()&&S.srs[id][0]!==1);
 if(due||rev)r.push({t:'Ôn từ đến hạn',d:due?due+' từ':'Đã ôn hết',u:'woerter/on',ok:!due});
 r.push({t:'Học từ mới',d:nt+'/'+S.goal+' từ, trình độ '+S.vl,u:'woerter/moi',ok:nt>=S.goal});
 if(nq)r.push({t:'Ôn câu từng làm sai',d:nq+' câu',u:'ueben/sai',ok:false});
 const a=['H','L'][n%2],x=pick(a);r.push({t:SK[a]+': '+SKV[a].toLowerCase(),d:x[2],u:'ueben/'+x[1],ok:doneToday(SK[a])});
 const b=['P','S'][n%2],y=pick(b);r.push({t:SK[b]+': '+SKV[b].toLowerCase(),d:y[2],u:'ueben/'+y[1],ok:doneToday(SK[b])});
 const gs=x=>S.best[x.id]?pct(...S.best[x.id]):-1,g=XT.g.slice().sort((p,q)=>gs(p)-gs(q))[0];r.push({t:'Grammatik: ngữ pháp',d:g.t,u:'ueben/'+g.id,ok:doneToday('Grammatik')});
 return r}
function vHome(){const P=plan(),now=P.findIndex(x=>!x.ok),left=S.exam?diff(S.exam):null,wk=[-6,-5,-4,-3,-2,-1,0],mx=Math.max(60,...wk.map(k=>mins(day(k))));
 const di=h('input',{type:'date',value:S.exam,min:day(),'aria-label':'Ngày thi',onchange:e=>{S.exam=e.target.value;save();go()}});
 const set=btn(S.exam?'Đổi ngày thi':'Đặt ngày thi',()=>{set.replaceWith(di);di.focus();di.showPicker?.()});set.className='link';
 const go2=now<0?h('a.b.p',{href:'#pruefung'},'Làm một phần thi thử'):null;
 V.append(h('div.home',{},h('div.sign',{},h('div',{},h('div',{},h('b',{},left==null?'Goethe B1':left>0?'Còn '+left+' ngày':left===0?'Hôm nay thi':'Đã qua ngày thi'),h('span',{},S.exam?'Kỳ thi Goethe B1, '+vn(S.exam):'Đặt ngày thi để app đếm ngược')),set)),
  S.cur&&h('div.panel.row',{style:'grid-column:1/-1'},h('p.sp',{},'Đang có bài thi '+SK[S.cur.m]+' chưa nộp.'),h('a.b.p',{href:'#pruefung/lauf'},'Quay lại bài thi')),
  h('section',{},h('h1',{},now<0?'Xong kế hoạch hôm nay':'Kế hoạch hôm nay'),h('ol.line',{},P.map((x,i)=>h('li'+(x.ok?'.done':i===now?'.now':''),{},h('i'),h('div',{},h('h3',{},x.t),h('p.mut',{},x.d)),x.ok?h('span.pill.g',{},'xong'):h('a.b'+(i===now?'.p':''),{href:'#'+x.u},i===now?'Bắt đầu':'Làm')))),go2&&h('div',{style:'margin-top:20px'},go2)),
  h('aside.stack',{style:'gap:20px'},h('section.stack.s',{},h('h2',{},streak()?streak()+' ngày liên tục':'Bắt đầu chuỗi ngày học'),h('div.week',{},wk.map(k=>{const d=day(k),m=mins(d);return h('div',{title:vn(d)+': '+m+' phút'},h('i',{style:'--h:'+(m?Math.max(12,100*m/mx):studied(d)?12:0)+'%'}),['CN','T2','T3','T4','T5','T6','T7'][new Date(d+'T00:00').getDay()])})),h('p.mut',{},'Hôm nay '+mins(day())+' phút')),
   h('section.stack.s',{},h('h2',{},'Từ đã học'),LV.map(l=>{const s=lvStat(l);return h('div',{},h('div.row',{},h('b',{},l),h('span.sp'),h('span.mut',{},s.n+'/'+s.t)),h('div.bar',{},h('i',{style:'width:'+pct(s.n,s.t)+'%'})))})))))}

/* ---------- Tiến bộ ---------- */
function merge(o){o=migrate(o);for(const id in o.srs){const a=S.srs[id],b=o.srs[id];if(!a||b[2]>a[2]||b[2]===a[2]&&b[0]<a[0])S.srs[id]=b}
 for(const k in o.rev)if(!S.rev[k]||o.rev[k].due>S.rev[k].due)S.rev[k]=o.rev[k];
 o.log.forEach(l=>{const e=S.log.find(x=>x.d===l.d&&x.p===l.p&&x.dev===l.dev);if(!e)S.log.push(l);else if(l.t>e.t){e.n=l.n;e.t=l.t}});
 ['nw','time'].forEach(f=>{for(const k in o[f])S[f][k]=Math.max(S[f][k]||0,o[f][k])});
 for(const k in o.best)if(!S.best[k]||o.best[k][0]>S.best[k][0])S.best[k]=o.best[k];for(const k in o.draft)if(!S.draft[k]||o.draft[k].length>S.draft[k].length)S.draft[k]=o.draft[k];
 o.tests.forEach(t=>{if(!S.tests.some(x=>x.ts===t.ts))S.tests.push(t)});if(!S.exam)S.exam=o.exam;save()}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const pack=async()=>{const u=new TextEncoder().encode(JSON.stringify({...S,cur:null}));if(!window.CompressionStream)return'DE0:'+b64(u);return'DE1:'+b64(new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()))};
const unpack=async t=>{t=t.replace(/\s/g,'');const u=ub(t.slice(4));if(t.startsWith('DE1:'))return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text());if(t.startsWith('DE0:'))return JSON.parse(new TextDecoder().decode(u));throw 0};
function agg(n){const m={};S.log.filter(l=>l.d>=day(-n+1)).forEach(l=>{const x=m[l.p]=m[l.p]||[0,0];x[0]+=l.n;x[1]+=l.t});return m}
function report(){const a=agg(7),w=[0,-1,-2,-3,-4,-5,-6];return['Tiếng Đức B1, 7 ngày đến '+vn(day()),'Số ngày học: '+w.filter(k=>studied(day(k))).length+'/7, '+w.reduce((s,k)=>s+mins(day(k)),0)+' phút',...LV.map(l=>{const s=lvStat(l);return'Từ '+l+': '+s.n+'/'+s.t+' đã học, '+s.m+' thuộc lâu'}),...Object.entries(a).map(([p,x])=>p+': đúng '+pct(x[0],x[1])+'%'),...S.tests.filter(t=>t.d>=day(-6)).map(t=>'Thi thử '+SK[t.m]+' '+vn(t.d)+': '+t.s+'/100'+(t.m==='S'||t.m==='P'?' (tự chấm)':''))].join('\n')}
function vProg(){const o=h('p.mut'),a=agg(14),ta=h('textarea',{rows:3,placeholder:'Dán mã từ máy kia vào đây'}),imp=async t=>{try{const x=await unpack(t);if(!Array.isArray(x.log))throw 0;merge(x);go();V.prepend(h('p.fb.g',{style:'margin-bottom:16px'},'Đã gộp kết quả từ máy kia.'))}catch(e){o.textContent='Mã hoặc file không đúng. Sao chép lại toàn bộ mã rồi thử lại.'}};
 const first=new Date(day()+'T00:00').getDay()||7,cal=[];for(let k=-(first-1)-28;k<=0;k++)cal.push(k);
 V.append(h('div.stack',{style:'gap:32px'},h('h1',{},'Tiến bộ'),saveErr&&h('p.fb.r',{},'Trình duyệt không lưu được kết quả. Tắt chế độ ẩn danh rồi mở lại.'),
  h('div.cols',{},h('section.stack.s',{},h('h2',{},'Độ chính xác, 14 ngày gần đây'),Object.keys(a).length?Object.entries(a).map(([p,x])=>h('div',{},h('div.row',{},h('b',{},p),h('span.sp'),h('span.mut',{},pct(x[0],x[1])+'%')),h('div.bar',{},h('i',{style:'width:'+pct(x[0],x[1])+'%'})))):h('p.mut',{},'Làm một bài để thấy kết quả ở đây.')),
   h('section.stack.s',{},h('h2',{},'Phút học mỗi ngày'),h('div.cal',{},cal.map(k=>{const d=day(k),m=mins(d);return h('i'+(m>=60?'.l3':m>=25?'.l2':m||studied(d)?'.l1':''),{title:vn(d)+': '+m+' phút'},String(+d.slice(8)))})),h('p.mut',{},'Càng đậm càng học nhiều. Đậm nhất: từ 60 phút.')),
   h('section.stack.s',{},h('h2',{},'Lịch sử thi thử'),S.tests.length?h('ul.list',{},S.tests.slice().sort((x,y)=>y.ts-x.ts).slice(0,12).map(t=>h('li',{},h('div.it',{},h('div',{},h('b',{},SK[t.m]),h('span.mut',{},'  '+vn(t.d))),h('span.pill.'+(t.s>=60?'g':'r'),{},t.s+' điểm'))))):h('p.mut',{},'Chưa có bài thi nào.')),
   h('section.stack',{},h('h2',{},'Cài đặt'),h('label.row',{},'Từ mới mỗi ngày',h('input',{type:'number',min:5,max:100,step:5,value:S.goal,style:'width:90px',onchange:e=>{S.goal=Math.min(100,Math.max(5,+e.target.value||20));e.target.value=S.goal;save()}})),h('label.row',{},h('input',{type:'checkbox',checked:S.slow,onchange:e=>{S.slow=e.target.checked;save()}}),'Phát âm thanh chậm'),offline())),
  h('section.stack',{},h('h2',{},'Dùng trên cả máy tính và điện thoại'),h('p',{style:'max-width:70ch'},'App không cần đăng nhập nên kết quả nằm riêng trên từng máy. Muốn gộp: sao chép mã ở máy này, gửi sang máy kia, dán vào ô rồi bấm Gộp. Làm lại nhiều lần không bị tính trùng.'),h('div.row',{},btn('Sao chép mã',async()=>copy(await pack(),o),'p'),btn('Lưu ra file',async()=>saveFile('tieng-duc-'+day()+'.txt',new Blob([await pack()],{type:'text/plain'}))),h('label.b',{},'Nạp từ file',h('input',{type:'file',accept:'.txt,.json,text/plain,application/json',hidden:true,onchange:async e=>{const t=await e.target.files[0].text();if(t.trim()[0]==='{')try{merge(JSON.parse(t));go()}catch(x){o.textContent='File không đúng.'}else imp(t)}}))),ta,h('div.row',{},btn('Gộp',()=>imp(ta.value)),o)),
  h('section.stack',{},h('h2',{},'Báo cáo tuần'),h('p',{style:'white-space:pre-line'},report()),h('div.row',{},btn('Sao chép báo cáo',e=>{const s=h('span.mut');e.target.after(s);copy(report(),s)}))) ))}
function offline(){if(!('serviceWorker'in navigator)||location.protocol!=='https:')return null;const o=h('span.mut'),b=btn('Tải sẵn âm thanh '+S.vl+' để học khi mất mạng',async()=>{b.disabled=true;const L=Object.values(CARDS[S.vl]).flat().map(c=>'audio/'+c[3]+'.mp3');let n=0,bad=0;const run=async()=>{while(L.length){const u=L.pop();try{const r=await fetch(u);if(!r.ok)bad++}catch(e){bad++}o.textContent=++n+' file'}};await Promise.all([1,2,3,4,5,6].map(run));o.textContent=bad?'Còn '+bad+' file chưa tải được, bấm lại để tải tiếp.':'Đã tải xong '+n+' file.';b.disabled=false});return h('div.stack.s',{},b,o)}

/* ---------- Điều hướng ---------- */
function go(){hush();if(rec)rec.m.stop();if(lis)lis.stop();clearInterval(clockT);V.textContent='';const[a,b]=(location.hash.slice(1)||'heute').split('/');
 document.querySelectorAll('#nav a').forEach(x=>{if(x.hash==='#'+a)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
 try{if(a==='woerter')b==='moi'||b==='on'?session(b):vWords();
  else if(a==='ueben'){if(!b)vSkills();else if(b==='red')vRed();else if(b==='sai')vWrong();else if(/^g\d$/.test(b))vGram(b);else if(/^a2-\d$/.test(b))vA2(+b.slice(3));else vPart(b)}
  else if(a==='pruefung')!b?vExams():b==='lauf'?vRun():vResult(b);
  else if(a==='fortschritt')vProg();else vHome()}
 catch(e){console.error(e);V.replaceChildren(h('div.stack',{},h('h1',{},'Không mở được mục này'),h('p',{},'Tải lại trang, hoặc về trang Hôm nay.'),h('div',{},h('a.b.p',{href:'#heute'},'Về Hôm nay'))))}
 scrollTo(0,0)}
addEventListener('hashchange',go);
Promise.all(['cards.json','data/exams.json','data/extra.json','data/lessons.json'].map(u=>fetch(u).then(r=>{if(!r.ok)throw 0;return r.json()}))).then(([c,e,x,l])=>{CARDS=c;EX=e;XT=x;LES=l;for(const a in c)for(const k in c[a])c[a][k].forEach(w=>BYID[w[0]]=w);if(!CARDS[S.vl])S.vl='B1';save();go()})
 .catch(()=>V.replaceChildren(h('div.stack',{},h('h1',{},'Chưa tải được bài học'),h('p',{},'Kiểm tra mạng rồi thử lại.'),h('div',{},btn('Tải lại',()=>location.reload(),'p')))));
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
