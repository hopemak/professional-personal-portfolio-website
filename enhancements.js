/* Additive features: toast, scroll progress, back-to-top, working contact form,
   CV fallback, project details popup, filled Languages wheel, smarter AI chat. */
(function(){
const $=s=>document.querySelector(s);
const EMAIL='abdimekonin123@gmail.com';

/* toast */
const toastEl=document.createElement('div');
toastEl.className='toast-msg';toastEl.setAttribute('role','status');document.body.appendChild(toastEl);
let tt;function toast(m){toastEl.textContent=m;toastEl.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>toastEl.classList.remove('show'),3800)}

/* scroll progress + back to top */
const bar=document.createElement('div');bar.className='scroll-progress';document.body.appendChild(bar);
const toTop=document.createElement('button');toTop.className='back-top';toTop.setAttribute('aria-label','Back to top');
toTop.innerHTML='<i class="fa fa-arrow-up"></i>';document.body.appendChild(toTop);
toTop.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}));
function onScroll(){const max=document.documentElement.scrollHeight-innerHeight;
  bar.style.width=(max>0?scrollY/max*100:0)+'%';toTop.classList.toggle('show',scrollY>600)}
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* small a11y + performance touches */
const tg=$('#themeToggle');if(tg)tg.setAttribute('aria-label','Toggle light or dark theme');
document.querySelectorAll('.flip-front img').forEach(i=>i.loading='lazy');

/* CV button: friendly message if the PDF is not uploaded yet */
const cv=$('a[download]');
if(cv)cv.addEventListener('click',async e=>{
  e.preventDefault();
  try{const r=await fetch(cv.href,{method:'HEAD'});if(!r.ok)throw 0;
    const a=document.createElement('a');a.href=cv.href;a.download='';document.body.appendChild(a);a.click();a.remove()}
  catch(_){toast('My CV is not uploaded yet. Email me and I will send it.')}
});

/* Languages wheel under Fun Facts (was empty) */
const w=$('#wheelDisplay');
if(w&&!w.children.length){
  const list=['HTML','CSS','JS','Python','SQL','Flutter','Node'];
  list.forEach((t,i)=>{const el=document.createElement('div');el.className='item';el.textContent=t;
    const a=(i/list.length)*Math.PI*2;
    el.style.left=(50+Math.cos(a)*45)+'%';el.style.top=(50+Math.sin(a)*45)+'%';
    el.style.transform='translate(-50%,-50%) rotate('+(i*20)+'deg)';el.style.position='absolute';w.appendChild(el)});
}

/* Contact form: posts to a form service if data-endpoint is set, otherwise opens the visitor's email app */
const form=$('#contactForm'),st=$('#formStatus');
if(form)form.addEventListener('submit',async e=>{
  e.preventDefault();
  const d={name:$('#cname').value.trim(),email:$('#cemail').value.trim(),message:$('#cmessage').value.trim()};
  const btn=form.querySelector('button'),ep=form.dataset.endpoint;
  if(ep){
    btn.disabled=true;st.textContent='Sending...';
    try{const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(d)});
      if(!r.ok)throw 0;form.reset();st.textContent='Thanks '+d.name+'! Your message was sent.'}
    catch(_){st.textContent='Could not send. Please email '+EMAIL+' instead.'}
    btn.disabled=false;
  }else{
    st.textContent='Opening your email app...';
    location.href='mailto:'+EMAIL+'?subject='+encodeURIComponent('Portfolio message from '+d.name)+
      '&body='+encodeURIComponent(d.message+'\n\n'+d.name+'\n'+d.email);
  }
});

/* Project details popup (built from the card's own text) */
document.querySelectorAll('.flip-back').forEach(b=>{
  const btn=document.createElement('button');btn.type='button';btn.className='btn btn-sm btn-outline-light view-details';
  btn.textContent='Details';b.appendChild(btn)});
const m=document.createElement('div');m.className='modal fade';m.id='projectModal';m.tabIndex=-1;m.setAttribute('aria-hidden','true');
m.innerHTML='<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h5 class="modal-title"></h5>'+
  '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body"></div>'+
  '<div class="modal-footer"></div></div></div>';
document.body.appendChild(m);
document.addEventListener('click',e=>{
  const b=e.target.closest('.view-details');if(!b)return;
  const card=b.closest('.flip-card');if(!card)return;
  const body=m.querySelector('.modal-body'),foot=m.querySelector('.modal-footer');
  m.querySelector('.modal-title').textContent=card.querySelector('.flip-front h5').textContent.trim();
  body.innerHTML='';foot.innerHTML='';
  const tags=document.createElement('div');tags.className='mb-3';
  card.querySelectorAll('.flip-back .tag').forEach(t=>{const s=document.createElement('span');s.className='tag me-1';s.textContent=t.textContent;tags.appendChild(s)});
  const p=document.createElement('p');p.textContent=card.querySelector('.flip-back p').textContent;
  const p2=document.createElement('p');p2.className='small text-muted mb-0';p2.textContent=card.querySelector('.flip-front p').textContent;
  body.append(tags,p,p2);
  const link=card.querySelector('.flip-back a');
  if(link&&link.getAttribute('href')&&link.getAttribute('href')!=='#'){
    const a=document.createElement('a');a.className='btn btn-primary';a.href=link.href;a.target='_blank';a.rel='noopener';a.textContent=link.textContent;foot.appendChild(a)
  }else{const s=document.createElement('small');s.className='text-muted';s.textContent='Link coming soon.';foot.appendChild(s)}
  bootstrap.Modal.getOrCreateInstance(m).show();
});

/* Smarter AI chat (local, keyword based; answers only use facts from this page) */
const KB=[
 [/\b(hi|hello|hey|selam|salam)\b/,'Hi! I am a demo assistant for Abdi. Ask me about his projects, skills, experience, or how to hire him.'],
 [/\b(cv|resume)\b/,'Use the Download CV button at the top of the page.'],
 [/hire|freelanc|available|remote|collab|work with/,'Abdi is open to freelance work, remote roles and collaboration. Use the contact form below or email '+EMAIL+'.'],
 [/contact|email|reach|message/,'You can email '+EMAIL+' or use the contact form on this page.'],
 [/club|oracle|pl\/?sql/,'The University Club Management System is an Oracle object-relational system with packages, triggers, stored procedures, error logging and admin reports.'],
 [/analy[sz]er|github|machine learning/,'GitHub Profile Analyzer uses Python and machine learning to analyze and visualize GitHub profiles.'],
 [/hope|daily ai|youtube|content|automation/,'Hope Mak Daily AI is a content pipeline that automates YouTube AI videos, including metadata generation and video tooling.'],
 [/project|built|build|portfolio/,'Featured projects: the University Club Management System (Oracle PL/SQL), GitHub Profile Analyzer (Python and ML), and Hope Mak Daily AI (content automation). Hover a card and press Details for more.'],
 [/skill|stack|tech|language|python|javascript|node|html|css|flutter|sql|database/,'Abdi works with HTML/CSS, JavaScript, Node.js and databases, Python for AI, SQL and Flutter.'],
 [/mentor|teach|student|instructor/,'Abdi mentors students and was a Hero Team Instructor in 2023.'],
 [/timeline|haramaya|study|educat|ambassador|history|career/,'Started coding in 2021, joined Haramaya University in 2022, Hero Team Instructor in 2023, Adis AI Ambassador in 2024, and Hope Mak Daily AI in 2025.'],
 [/experience|year|about|who|background/,'Abdi is a full-stack developer with 1+ years of experience, building web apps, APIs and AI-driven tools, and mentoring other learners.'],
 [/where|locat|country|ethiopia|based/,'Abdi is based in Ethiopia.'],
 [/thank/,'You are welcome!']
];
window.getAiReply=async function(q){
  q=q.toLowerCase();
  for(const [re,a] of KB) if(re.test(q)) return a;
  return 'I am only a demo, so I may not know that one. Try asking about projects, skills, experience or hiring, or email '+EMAIL+'.';
};
window.appendMsg=function(user,text){
  const chat=$('#aiChat'),div=document.createElement('div');div.style.marginBottom='8px';
  const s=document.createElement('strong');s.style.cssText='display:block;color:var(--accent1)';s.textContent=user;
  const t=document.createElement('div');t.style.marginTop='6px';t.textContent=text;
  div.append(s,t);chat.appendChild(div);chat.scrollTop=chat.scrollHeight;
};
const chat=$('#aiChat'),input=$('#aiInput'),send=$('#aiSend');
if(chat&&input&&send){
  const chips=document.createElement('div');chips.className='ai-chips';
  ['Projects','Skills','Experience','Hire Abdi'].forEach(l=>{const b=document.createElement('button');b.type='button';b.textContent=l;
    b.addEventListener('click',()=>{input.value=l==='Hire Abdi'?'Can I hire you?':'Tell me about your '+l.toLowerCase();send.click()});chips.appendChild(b)});
  chat.parentNode.insertBefore(chips,chat);
  window.appendMsg('AI','Hi! Ask me about Abdi\'s work, or tap a topic above.');
}
})();

/* Mobile navigation menu (the original hides the links below 768px) */
(function(){
  const nav=document.querySelector('header nav'),tgl=document.getElementById('themeToggle'),hdr=document.querySelector('header');
  if(!nav||!tgl||!hdr)return;
  const btn=document.createElement('button');btn.type='button';btn.className='menu-toggle';
  btn.setAttribute('aria-label','Open menu');btn.setAttribute('aria-expanded','false');btn.innerHTML='<i class="fa fa-bars"></i>';
  tgl.parentNode.insertBefore(btn,tgl);
  const menu=document.createElement('div');menu.className='mobile-menu';
  nav.querySelectorAll('a').forEach(a=>{const c=document.createElement('a');c.href=a.getAttribute('href');c.textContent=a.textContent;menu.appendChild(c)});
  hdr.appendChild(menu);
  const set=o=>{menu.classList.toggle('open',o);btn.setAttribute('aria-expanded',String(o));
    btn.setAttribute('aria-label',o?'Close menu':'Open menu');btn.firstChild.className='fa '+(o?'fa-xmark':'fa-bars')};
  btn.addEventListener('click',e=>{e.stopPropagation();set(!menu.classList.contains('open'))});
  menu.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
  document.addEventListener('click',e=>{if(!hdr.contains(e.target))set(false)});
  addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
})();

/* ===== Skills ring: rebuilt with focus labels ===== */
(function(){
var ITEMS=[
 ['MongoDB','MERN',1],['TypeScript','Typed web apps',1],['Java','Software eng.',0],
 ['Express','MERN',1],['Python','AI & ML',1],['C++','Systems',0],
 ['React','MERN',1],['Flutter','Mobile apps',0],['C#','.NET apps',0],
 ['Node.js','MERN',1],['JavaScript','Web apps',0],['SQL','Databases',0],
 ['HTML','Markup',0],['CSS','Styling',0]
];
function init(){
  var w=document.querySelector('.wheel');
  if(!w||w.getAttribute('data-wl'))return;
  w.setAttribute('data-wl','1');
  w.innerHTML='';
  var core=document.createElement('div');
  core.className='wl-core wl';
  core.innerHTML='<small>Focus</small><strong>MERN &middot; TypeScript</strong><strong>Python for AI</strong>';
  w.appendChild(core);
  var els=ITEMS.map(function(d){
    var e=document.createElement('div');
    e.className='wl-item wl'+(d[2]?' hot':'');
    e.innerHTML='<b>'+d[0]+'</b><span>'+d[1]+'</span>';
    w.appendChild(e);return e;
  });
  /* remove anything the older scripts add later */
  new MutationObserver(function(ms){
    ms.forEach(function(m){m.addedNodes.forEach(function(n){
      if(n.nodeType===1&&!n.classList.contains('wl'))n.remove();
    });});
  }).observe(w,{childList:true});
  var a=0,paused=false;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  w.addEventListener('pointerenter',function(){paused=true});
  w.addEventListener('pointerleave',function(){paused=false});
  function draw(){
    var pw=(w.parentElement&&w.parentElement.clientWidth)||440;
    var R=Math.max(105,Math.min(190,pw/2-62)),n=els.length;
    els.forEach(function(e,i){
      var t=(i/n)*2*Math.PI+a,s=Math.sin(t),c=Math.cos(t),depth=(c+1)/2;
      e.style.transform='translate(-50%,-50%) translate('+(s*R).toFixed(1)+'px,'+(c*R*0.3).toFixed(1)+'px) scale('+(0.68+0.4*depth).toFixed(3)+')';
      e.style.opacity=(0.35+0.65*depth).toFixed(2);
      e.style.zIndex=Math.round(depth*100)+1;
    });
  }
  (function tick(){if(!paused&&!reduce)a+=0.0045;draw();requestAnimationFrame(tick);})();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* ===== Fun facts rotator ===== */
(function(){
var FACTS=[
 ["fa-layer-group","Main stack","I focus on the MERN stack, TypeScript and Python for AI."],
 ["fa-code","Languages","I work across 14 languages and tools, from C++ and Java to Flutter."],
 ["fa-diagram-project","Club system","My club management system was praised as robust and well-documented."],
 ["fa-people-group","Mentoring","I enjoy mentoring other students and keeping explanations clear."],
 ["fa-mobile-screen","Mobile","I build mobile apps with Flutter as well as web apps."]
];
function init(){
  var wrap=document.querySelector('.wheel-wrap');
  if(!wrap||document.getElementById('factBox'))return;
  var box=document.createElement('div');
  box.id='factBox';box.className='fact-box';
  box.innerHTML='<div class="fact-card" aria-live="polite"><i class="fa-solid"></i><div><small></small><p></p></div></div><div class="fact-dots"></div>';
  wrap.parentNode.insertBefore(box,wrap.nextSibling);
  var card=box.querySelector('.fact-card'),ico=card.querySelector('i'),
      lab=card.querySelector('small'),txt=card.querySelector('p'),dots=box.querySelector('.fact-dots');
  var cur=0,paused=false,timer;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  FACTS.forEach(function(f,i){
    var b=document.createElement('button');
    b.type='button';b.setAttribute('aria-label','Fact '+(i+1));
    b.addEventListener('click',function(){show(i);});
    dots.appendChild(b);
  });
  function show(i){
    cur=i;card.classList.add('out');
    setTimeout(function(){
      var f=FACTS[i];
      ico.className='fa-solid '+f[0];lab.textContent=f[1];txt.textContent=f[2];
      Array.prototype.forEach.call(dots.children,function(d,k){d.classList.toggle('on',k===i);});
      card.classList.remove('out');
    },reduce?0:250);
  }
  box.addEventListener('pointerenter',function(){paused=true});
  box.addEventListener('pointerleave',function(){paused=false});
  show(0);
  if(!reduce){timer=setInterval(function(){if(!paused)show((cur+1)%FACTS.length);},4500);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* ===== Testimonials rotator ===== */
(function(){
function init(){
  var list=document.querySelector('#social .testimonials');
  if(!list||document.getElementById('tRotator'))return;
  var items=[].map.call(list.querySelectorAll('.test-card'),function(c){
    var s=c.querySelector('strong'),q=c.querySelector('.small');
    return {who:s?s.textContent:'',quote:q?q.textContent:''};
  }).filter(function(x){return x.quote;});
  if(!items.length)return;
  var box=document.createElement('div');
  box.id='tRotator';box.className='t-rot';
  box.innerHTML='<div class="t-card" aria-live="polite"><span class="t-mark">&ldquo;</span><p></p><strong></strong></div><div class="t-dots"></div>';
  list.parentNode.insertBefore(box,list);
  list.classList.add('t-hidden');
  var card=box.querySelector('.t-card'),p=card.querySelector('p'),w=card.querySelector('strong'),dots=box.querySelector('.t-dots');
  var cur=0,paused=false;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  items.forEach(function(_,i){
    var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Testimonial '+(i+1));
    b.addEventListener('click',function(){show(i);});dots.appendChild(b);
  });
  function show(i){
    cur=i;card.classList.add('out');
    setTimeout(function(){
      p.textContent=items[i].quote;w.textContent=items[i].who;
      [].forEach.call(dots.children,function(d,k){d.classList.toggle('on',k===i);});
      card.classList.remove('out');
    },reduce?0:250);
  }
  box.addEventListener('pointerenter',function(){paused=true});
  box.addEventListener('pointerleave',function(){paused=false});
  show(0);
  if(!reduce)setInterval(function(){if(!paused)show((cur+1)%items.length);},5000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* ===== AI chat (real, via /api/chat) ===== */
(function(){
var log=document.getElementById('aiChat'),inp=document.getElementById('aiInput'),btn=document.getElementById('aiSend');
if(!log||!inp||!btn)return;
var card=log.closest('.card-clean'),hist=[],busy=false;
var TOPICS={
 "Projects":"Tell me about Abdi's projects.",
 "Skills":"What are Abdi's main skills and tech stack?",
 "Experience":"Summarize Abdi's experience and timeline.",
 "Hire Abdi":"Is Abdi available to hire, and how can I contact him?"
};
inp.placeholder='Ask about my portfolio or GitHub';
var h6=card&&card.querySelector('h6');if(h6)h6.textContent='AI Assistant';
function add(role,text){
  var d=document.createElement('div');d.className='ai-msg '+role;
  var s=document.createElement('strong');s.textContent=role==='user'?'You':'AI';
  var p=document.createElement('p');p.textContent=text;
  d.appendChild(s);d.appendChild(p);log.appendChild(d);log.scrollTop=log.scrollHeight;return d;
}
function send(q){
  q=(q||'').trim().slice(0,300);if(!q||busy)return;
  busy=true;inp.value='';add('user',q);hist.push({role:'user',content:q});
  var wait=add('ai','Thinking...');
  fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:hist})})
   .then(function(r){if(!r.ok)throw 0;return r.json();})
   .then(function(d){var t=d.reply||'';wait.querySelector('p').textContent=t;hist.push({role:'assistant',content:t});log.scrollTop=log.scrollHeight;})
   .catch(function(){
     wait.remove();hist.pop();
     if(typeof window.sendAi==='function'){inp.value=q;window.sendAi();}
     else add('ai','The AI is not available right now. Please use the contact form.');
   })
   .then(function(){busy=false;});
}
document.addEventListener('click',function(e){
  var t=e.target;if(!t.closest)return;
  if(t.closest('#aiSend')){e.preventDefault();e.stopImmediatePropagation();send(inp.value);return;}
  if(card&&card.contains(t)&&t!==inp){
    var key=(t.textContent||'').trim();
    if(TOPICS[key]){e.preventDefault();e.stopImmediatePropagation();send(TOPICS[key]);}
  }
},true);
document.addEventListener('keydown',function(e){
  if(e.key==='Enter'&&e.target===inp){e.preventDefault();e.stopImmediatePropagation();send(inp.value);}
},true);
})();
