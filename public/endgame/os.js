(()=>{'use strict';
const ws=document.getElementById('endgame-workspace'),frame=document.getElementById('endgame-frame');
if(!ws||!frame)return;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const btn=(label,fn)=>{const b=el('button','',label);b.type='button';b.onclick=fn;return b};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('eg-os:'+key))??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem('eg-os:'+key,JSON.stringify(value));return true}catch{return false}};

const desktop=el('section');
desktop.id='eg-desktop';
desktop.hidden=true;
desktop.setAttribute('aria-label','Endgame desktop');
ws.append(desktop);

const top=el('div','eg-top'),brand=el('strong','','endgame. / OS 01'),clock=el('span');
top.append(brand,clock);
desktop.append(top);
const tick=()=>clock.textContent=new Date().toLocaleString(undefined,{weekday:'short',hour:'numeric',minute:'2-digit'});
tick();setInterval(tick,15000);

const hero=el('div','eg-hero');
hero.append(el('h1','','endgame.'),el('p','','PERSONAL OPERATING ENVIRONMENT'));
desktop.append(hero);

const dock=el('nav','eg-dock');
dock.setAttribute('aria-label','Applications');
desktop.append(dock);

const aiBar=el('div');
aiBar.id='eg-ai-controls';
aiBar.hidden=true;
aiBar.append(el('strong','','Intelligence · private access'),btn('Back to desktop',()=>dismiss(frame,()=>{showDesktop();appear(desktop)})));
ws.append(aiBar);

function showDesktop(){
  ws.classList.add('eg-desktop-ready');
  desktop.hidden=false;
  frame.hidden=true;
  aiBar.hidden=true;
  ws.classList.remove('eg-ai-open');
}
function showAI(){
  if(!frame.hasAttribute('srcdoc'))frame.srcdoc=endgameDocument;
  frame.hidden=false;
  aiBar.hidden=false;
  ws.classList.add('eg-ai-open');
  appear(frame);
  appear(aiBar);
}
ws.addEventListener('endgame-open',showDesktop);

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const motion=(node,frames,duration=250)=>{
  node.getAnimations().forEach(a=>a.cancel());
  return node.animate(frames,{duration:reduced.matches?0:duration,easing:'cubic-bezier(.2,.8,.2,1)'});
};
const appear=node=>motion(node,[{opacity:0,transform:'translateY(12px) scale(.96)'},{opacity:1,transform:'none'}],280);
function dismiss(node,done){
  node.inert=true;
  motion(node,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(10px) scale(.96)'}],180)
    .finished.then(()=>{done();node.inert=false}).catch(()=>{node.inert=false});
}

let z=10;
const windows=new Map();
function focus(w){w.style.zIndex=String(++z)}
function fit(w,x,y){
  w.style.left=Math.max(0,Math.min(x,desktop.clientWidth-w.offsetWidth))+'px';
  w.style.top=Math.max(42,Math.min(y,desktop.clientHeight-w.offsetHeight-84))+'px';
}
function open(name,build){
  if(windows.has(name)){
    const w=windows.get(name);
    w.hidden=false;w.inert=false;focus(w);appear(w);return;
  }
  const w=el('section','eg-window');
  w.setAttribute('aria-label',name);
  w.style.width=Math.min(720,desktop.clientWidth-24)+'px';
  w.style.height=Math.min(520,desktop.clientHeight-120)+'px';
  const title=el('div','eg-title'),body=el('div','eg-content');
  let restore=null,cleanup;
  title.append(
    el('strong','',name),
    btn('−',()=>dismiss(w,()=>w.hidden=true)),
    btn('□',()=>{
      const before=w.getBoundingClientRect();
      if(restore){Object.assign(w.style,restore);restore=null}
      else{
        restore={left:w.style.left,top:w.style.top,width:w.style.width,height:w.style.height};
        Object.assign(w.style,{left:'0px',top:'42px',width:desktop.clientWidth-2+'px',height:desktop.clientHeight-120+'px'});
      }
      const after=w.getBoundingClientRect();
      motion(w,[{transformOrigin:'top left',transform:`translate(${before.left-after.left}px,${before.top-after.top}px) scale(${before.width/after.width},${before.height/after.height})`},{transformOrigin:'top left',transform:'none'}],280);
    }),
    btn('×',()=>dismiss(w,()=>{cleanup?.();w.remove();windows.delete(name)}))
  );
  w.append(title,body);
  desktop.append(w);
  windows.set(name,w);
  fit(w,desktop.clientWidth/2-w.offsetWidth/2+windows.size*14,60+windows.size*20);
  focus(w);
  w.addEventListener('pointerdown',()=>focus(w));
  title.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||e.button!==0)return;
    const x=e.clientX-w.offsetLeft,y=e.clientY-w.offsetTop;
    title.setPointerCapture(e.pointerId);
    const move=ev=>fit(w,ev.clientX-x,ev.clientY-y);
    title.addEventListener('pointermove',move);
    title.addEventListener('lostpointercapture',()=>title.removeEventListener('pointermove',move),{once:true});
  });
  appear(w);
  try{cleanup=build(body)}catch(e){body.append(el('p','','Application unavailable: '+e.message))}
}
window.addEventListener('resize',()=>{for(const w of windows.values())if(!w.hidden)fit(w,w.offsetLeft,w.offsetTop)});

/* Lightweight MQTT client */
function egMqtt(url,opts){
  const enc=new TextEncoder(),dec=new TextDecoder(),events=new Map(),topics=new Set();
  let ws=null,stopped=false,ready=false,seq=0,ping=null,retry=null,buffer=new Uint8Array(0);
  const emit=(name,...args)=>{for(const fn of events.get(name)||[])fn(...args)};
  const str=s=>{const a=enc.encode(s);return [a.length>>8,a.length&255,...a]};
  function send(header,body){
    if(ws?.readyState!==WebSocket.OPEN)return;
    let n=body.length,len=[];
    do{let d=n%128;n=Math.floor(n/128);len.push(d|(n?128:0))}while(n);
    ws.send(new Uint8Array([header,...len,...body]));
  }
  const next=()=>{seq=seq%65535+1;return [seq>>8,seq&255]};
  function sub(t){send(0x82,[...next(),...str(t),0])}
  function packet(header,body){
    const type=header>>4;
    if(type===2){
      if(body[1]!==0){ws.close();return}
      ready=true;
      for(const t of topics)sub(t);
      clearInterval(ping);
      ping=setInterval(()=>send(0xc0,[]),15000);
      emit('connect');
      return;
    }
    if(type!==3||body.length<2)return;
    const size=(body[0]<<8)|body[1];
    let at=2+size;
    if(at>body.length)return;
    const topic=dec.decode(body.subarray(2,at)),qos=(header>>1)&3;
    if(qos){if(at+2>body.length)return;if(qos===1)send(0x40,[body[at],body[at+1]]);at+=2}
    emit('message',topic,dec.decode(body.subarray(at)));
  }
  function open(){
    if(stopped)return;
    buffer=new Uint8Array(0);
    ws=new WebSocket(url,'mqtt');
    ws.binaryType='arraybuffer';
    ws.onopen=()=>send(0x10,[...str('MQTT'),4,2,0,30,...str(opts.clientId)]);
    ws.onmessage=e=>{
      const chunk=new Uint8Array(e.data);
      if(buffer.length+chunk.length>1048576){ws.close();return}
      const all=new Uint8Array(buffer.length+chunk.length);
      all.set(buffer);all.set(chunk,buffer.length);
      let at=0;
      while(at+2<=all.length){
        let i=at+1,n=0,m=1,d;
        do{if(i>=all.length){buffer=all.slice(at);return}d=all[i++];n+=(d&127)*m;m*=128;if(m>268435456){ws.close();return}}while(d&128);
        if(i+n>all.length)break;
        packet(all[at],all.subarray(i,i+n));
        at=i+n;
      }
      buffer=all.slice(at);
    };
    ws.onerror=()=>emit('error');
    ws.onclose=()=>{
      ready=false;clearInterval(ping);
      if(!stopped){emit('offline');retry=setTimeout(open,2500)}
    };
  }
  const api={
    on(name,fn){if(!events.has(name))events.set(name,[]);events.get(name).push(fn);return api},
    subscribe(value){for(const t of Array.isArray(value)?value:[value]){topics.add(t);if(ready)sub(t)}},
    unsubscribe(t){topics.delete(t);if(ready)send(0xa2,[...next(),...str(t)])},
    publish(t,value,options){if(!ready)throw Error('Chat relay offline');send(options?.retain?0x31:0x30,[...str(t),...enc.encode(value)])},
    end(){stopped=true;ready=false;clearTimeout(retry);clearInterval(ping);send(0xe0,[]);ws?.close()}
  };
  open();
  return api;
}

/* ===================== CHAT APP ===================== */
function chat(b){
  b.classList.add('eg-chat');
  const statusBar=el('div','eg-status-bar','Not connected');
  const root=el('div','eg-v2');
  b.append(root,statusBar);

  const notice='Public server messages are public. DMs are encrypted for participants and, when enabled, the administrator. Deleted messages may be retained for moderation. Experimental public MQTT relay — not a confidential service.';
  let disposed=false,client,admin=null,keys,identity,view='server',target='',nav,log,titleEl,form,input,online=false;
  const people=new Map(),messages=new Map(),archive=new Map(),deleted=new Set();
  let announcement=null;

  const ns='endgame-os-chat-v2-akkofunds/';
  const enc=new TextEncoder(),dec=new TextDecoder(),sub=crypto.subtle;

  function b64(bytes){
    const arr=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
    let s='';for(let i=0;i<arr.length;i++)s+=String.fromCharCode(arr[i]);
    return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  }
  function un(value){
    const norm=value.replaceAll('-','+').replaceAll('_','/');
    const s=atob(norm+'==='.slice((norm.length+3)%4));
    const out=new Uint8Array(s.length);
    for(let i=0;i<s.length;i++)out[i]=s.charCodeAt(i);
    return out;
  }

  const alg={name:'ECDH',namedCurve:'P-256'};
  const sigalg={name:'ECDSA',namedCurve:'P-256'};
  const pub=({x,y})=>({kty:'EC',crv:'P-256',x,y,ext:true});
  const gen=async a=>sub.exportKey('jwk',(await sub.generateKey(a,true,a.name==='ECDH'?['deriveKey']:['sign','verify'])).privateKey);
  const idOf=async p=>b64(await sub.digest('SHA-256',enc.encode(p.x+'.'+p.y)));
  const sign=async(p,text)=>b64(await sub.sign({name:'ECDSA',hash:'SHA-256'},await sub.importKey('jwk',p,sigalg,false,['sign']),enc.encode(text)));
  const verify=async(p,text,s)=>{try{return await sub.verify({name:'ECDSA',hash:'SHA-256'},await sub.importKey('jwk',pub(p),sigalg,false,['verify']),un(s),enc.encode(text))}catch{return false}};
  const wrap=async(priv,p)=>sub.deriveKey({name:'ECDH',public:await sub.importKey('jwk',pub(p),alg,false,[])},priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);

  async function seal(value,readers){
    const eph=await sub.generateKey(alg,true,['deriveKey']);
    const raw=crypto.getRandomValues(new Uint8Array(32));
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const cek=await sub.importKey('raw',raw,'AES-GCM',false,['encrypt']);
    const ct=await sub.encrypt({name:'AES-GCM',iv},cek,enc.encode(JSON.stringify(value)));
    const slots={};
    for(const [id,p] of Object.entries(readers)){
      const wiv=crypto.getRandomValues(new Uint8Array(12));
      slots[id]={iv:b64(wiv),ct:b64(await sub.encrypt({name:'AES-GCM',iv:wiv},await wrap(eph.privateKey,p),raw))};
    }
    return {e:await sub.exportKey('jwk',eph.publicKey),iv:b64(iv),ct:b64(ct),slots};
  }
  async function unseal(s,id,p){
    try{
      const slot=s.slots[id];
      if(!slot)return null;
      const priv=await sub.importKey('jwk',p,alg,false,['deriveKey']);
      const raw=await sub.decrypt({name:'AES-GCM',iv:un(slot.iv)},await wrap(priv,s.e),un(slot.ct));
      const cek=await sub.importKey('raw',raw,'AES-GCM',false,['decrypt']);
      return JSON.parse(dec.decode(await sub.decrypt({name:'AES-GCM',iv:un(s.iv)},cek,un(s.ct))));
    }catch{return null}
  }

  const say=t=>{
    statusBar.textContent=t;
    statusBar.className='eg-status-bar'+(online?' online':' offline');
  };
  const send=(topic,value,retain=true)=>{
    if(!online)throw Error('Chat relay offline');
    client.publish(ns+topic,JSON.stringify(value),{retain,qos:1});
  };
  const packet=async value=>{
    const p=JSON.stringify(value);
    return {p,s:await sign(identity.sign,p),key:pub(identity.sign)};
  };
  async function unpack(x){
    if(!x||typeof x.p!=='string'||x.p.length>16000)return null;
    if(!await verify(x.key,x.p,x.s))return null;
    const m=JSON.parse(x.p);
    return m.from===await idOf(x.key)?m:null;
  }

  function initials(name){
    const parts=(name||'?').trim().split(/\s+/).filter(Boolean);
    if(parts.length>=2)return (parts[0][0]+parts[1][0]).toUpperCase();
    return (name||'?').slice(0,2).toUpperCase();
  }
  function fmtTime(ts){
    try{return new Date(ts).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}catch{return ''}
  }

  function render(){
    if(!nav||disposed)return;

    nav.replaceChildren();
    nav.append(el('strong','','CHANNELS'));
    const genBtn=btn('# general',()=>{view='server';target='';render()});
    if(view==='server')genBtn.setAttribute('aria-current','true');
    nav.append(genBtn);

    nav.append(el('strong','','DIRECT MESSAGES'));
    let hasDm=false;
    for(const p of people.values()){
      if(p.id===identity.id)continue;
      hasDm=true;
      const b=btn(p.name,()=>{view='dm';target=p.id;render()});
      if(view==='dm'&&target===p.id)b.setAttribute('aria-current','true');
      b.title=p.id.slice(0,8);
      nav.append(b);
    }
    if(!hasDm){
      const empty=el('div','eg-muted','No one online yet');
      empty.style.padding='4px 10px';
      empty.style.fontSize='12px';
      nav.append(empty);
    }

    if(admin){
      nav.append(el('strong','','ADMIN'));
      const a1=btn('Moderation log',()=>{view='audit';render()});
      const a2=btn('Announcement',()=>{view='announce';render()});
      if(view==='audit')a1.setAttribute('aria-current','true');
      if(view==='announce')a2.setAttribute('aria-current','true');
      nav.append(a1,a2,btn('Lock admin',()=>{
        admin=null;archive.clear();
        client.unsubscribe(ns+'audit/+');
        view='server';render();
      }));
    }

    titleEl.textContent=view==='server'?'# general'
      :view==='dm'?'@ '+(people.get(target)?.name||'Friend')
      :view==='audit'?'Moderation archive'
      :'Announcement';

    form.hidden=view==='audit';

    const bottom=log.scrollHeight-log.scrollTop-log.clientHeight<100;
    const old=log.scrollTop;
    log.replaceChildren();

    if(announcement&&view!=='audit'){
      const row=el('div','eg-bubble eg-announce');
      const body=el('div','eg-msg-body');
      const head=el('div','eg-msg-head');
      head.append(el('strong','','ANNOUNCEMENT'));
      body.append(head,el('div','eg-msg-text',announcement.text));
      row.append(body);
      log.append(row);
    }

    const list=(view==='audit'
      ?[...archive.values()]
      :[...messages.values()].filter(m=>
          !deleted.has(m.id)&&(
            view==='server'?m.kind==='server'
            :view==='dm'&&m.kind==='dm'&&(m.from===target||m.to===target)
          )
        )
    ).sort((a,b)=>a.at-b.at).slice(-300);

    for(const m of list){
      const mine=m.from===identity.id;
      const row=el('div','eg-bubble'+(mine?' eg-mine':''));
      const av=el('div','eg-avatar',initials(m.name));
      const body=el('div','eg-msg-body');
      const head=el('div','eg-msg-head');
      head.append(el('strong','',m.name||'Unknown'),el('time','',fmtTime(m.at)));
      body.append(head,el('div','eg-msg-text',m.text+(deleted.has(m.id)?'  · deleted':'')));
      if(view!=='audit'&&mine){
        const actions=el('div','eg-msg-actions');
        actions.append(btn('Delete',async()=>{
          try{
            send('delete/'+m.id,await packet({from:identity.id,id:m.id,kind:'delete'}));
            deleted.add(m.id);render();
          }catch(e){say(e.message)}
        }));
        body.append(actions);
      }
      row.append(av,body);
      log.append(row);
    }
    log.scrollTop=bottom?log.scrollHeight:old;
  }

  async function receive(topic,raw){
    try{
      if(disposed||raw.length>40000)return;
      const path=topic.slice(ns.length);
      const x=JSON.parse(raw.toString());

      if(path==='announce'){
        if(keys.adminEnabled&&await verify(keys.sign,x.p,x.s)){
          const a=JSON.parse(x.p);
          if(typeof a.text==='string'&&a.text.length<=2000&&(!announcement||a.at>=announcement.at)){
            announcement=a;render();
          }
        }
        return;
      }
      if(path.startsWith('audit/')){
        if(admin){
          const m=await unseal(x,'admin',admin.box);
          if(m&&typeof m.text==='string'&&m.text.length<=2000){archive.set(m.id,m);render()}
        }
        return;
      }
      if(path.startsWith('inbox/')){
        const opened=await unseal(x,identity.id,identity.box);
        if(!opened)return;
        const m=await unpack(opened);
        if(m?.kind==='dm'&&(m.from===identity.id||m.to===identity.id)&&typeof m.text==='string'&&m.text.length<=2000){
          messages.set(m.id,m);render();
        }
        return;
      }

      const m=await unpack(x);
      if(!m)return;

      if(path.startsWith('people/')&&m.kind==='presence'&&path==='people/'+m.from&&typeof m.name==='string'&&m.name.length<=32&&m.box?.x&&m.box?.y){
        people.set(m.from,{id:m.from,name:m.name,box:m.box});
        render();
      }else if(path.startsWith('history/')&&m.kind==='server'&&path==='history/'+m.id&&typeof m.text==='string'&&m.text.length<=2000){
        messages.set(m.id,m);render();
      }else if(path.startsWith('delete/')&&m.kind==='delete'){
        const old=messages.get(m.id)||archive.get(m.id);
        if(old?.from===m.from){deleted.add(m.id);render()}
      }
    }catch{}
  }

  async function post(text){
    if(!text.trim()||text.length>2000)return;
    if(view==='announce'){
      if(!admin)throw Error('Admin required');
      const p=JSON.stringify({text,at:Date.now()});
      send('announce',{p,s:await sign(admin.sign,p)});
      return;
    }
    const m={
      id:crypto.randomUUID(),
      from:identity.id,
      name:identity.name,
      kind:view==='dm'?'dm':'server',
      to:view==='dm'?target:null,
      text,
      at:Date.now()
    };
    const signed=await packet(m);
    let audit=null;
    if(keys.adminEnabled){
      try{audit=await seal(m,{admin:keys.box})}catch{say('Moderation key invalid; message not sent.');throw Error('Moderation key invalid')}
    }
    if(view==='dm'){
      const peer=people.get(target);
      if(!peer)throw Error('That person is offline or left. Try again when they are online.');
      const readers={[identity.id]:pub(identity.box),[target]:peer.box};
      if(keys.adminEnabled)readers.admin=keys.box;
      const sealed=await seal(signed,readers);
      send('inbox/'+target+'/'+m.id,sealed,true);
      send('inbox/'+identity.id+'/'+m.id,sealed,true);
    }else{
      send('history/'+m.id,signed,true);
    }
    if(audit)send('audit/'+m.id,audit,true);
    messages.set(m.id,m);
    render();
  }

  function layout(){
    root.replaceChildren();
    const shell=el('div','eg-social-shell');
    const main=el('div','eg-social-main');
    nav=el('aside','eg-social-nav');
    titleEl=el('strong');
    log=el('div','eg-chat-log');
    form=el('form','eg-chat-row');
    input=el('input');
    input.placeholder=view==='dm'?'Message…':'Message # general';
    input.maxLength=2000;
    const submit=btn('Send',()=>{});
    submit.type='submit';
    form.append(input,submit);
    form.onsubmit=async e=>{
      e.preventDefault();
      submit.disabled=true;
      try{await post(input.value.trim());input.value=''}catch(err){say(err.message)}
      finally{submit.disabled=false;input.focus()}
    };
    main.append(titleEl,log,form);
    shell.append(nav,main);
    root.append(shell);
    render();
  }

  async function start(name){
    try{
      say('Connecting…');
      const r=await fetch('/endgame/api/mqtt-admin',{cache:'no-store',headers:{Accept:'application/json'}});
      const body=await r.json().catch(()=>null);
      if(!r.ok)throw Error(body?.error||'Chat key endpoint returned HTTP '+r.status);
      if(body?.adminEnabled!==false&&(!body?.box?.x||!body?.box?.y||!body?.sign?.x||!body?.sign?.y))
        throw Error('Chat key endpoint returned invalid data.');
      keys={...body,adminEnabled:body.adminEnabled!==false};

      identity=read('mqtt-identity',null);
      if(!identity){
        identity={sign:await gen(sigalg),box:await gen(alg)};
        identity.id=await idOf(pub(identity.sign));
      }
      identity.name=name;
      save('mqtt-identity',identity);
      if(disposed)return;

      layout();

      client=egMqtt('wss://broker.emqx.io:8084/mqtt',{clientId:'eg-'+crypto.randomUUID(),clean:true,reconnectPeriod:2500});

      client.on('connect',async()=>{
        if(disposed)return;
        online=true;
        say(keys.adminEnabled?'Connected · Endgame relay':'Connected · test mode');
        client.subscribe([
          ns+'history/+',
          ns+'people/+',
          ns+'delete/+',
          ns+'announce',
          ns+'inbox/'+identity.id+'/+' 
        ]);
        if(admin)client.subscribe(ns+'audit/+');
        try{
          send('people/'+identity.id,await packet({
            kind:'presence',from:identity.id,name:identity.name,box:pub(identity.box)
          }),true);
        }catch(e){say(e.message)}
      });
      client.on('message',receive);
      client.on('offline',()=>{online=false;say('Reconnecting…')});
      client.on('error',()=>say('Relay unavailable. Retrying…'));
    }catch(e){say(e.message||'Chat unavailable')}
  }

  const join=el('div','eg-join');
  join.append(
    el('h3','','Join the room'),
    el('p','eg-muted',notice)
  );
  const nameInput=el('input');
  nameInput.placeholder='Display name';
  nameInput.maxLength=32;
  nameInput.value=read('mqtt-identity',{})?.name||'';
  const agree=el('input');
  agree.type='checkbox';
  const label=el('label');
  label.append(agree,document.createTextNode(' I understand this is a public experimental relay.'));
  const joinBtn=btn('Enter Chat',()=>{
    if(!agree.checked||!nameInput.value.trim()){say('Choose a name and accept the notice.');return}
    start(nameInput.value.trim());
  });
  joinBtn.className='eg-join-btn';
  join.append(nameInput,label,joinBtn);
  root.append(join);

  b._egChatUnlockAdmin=async(code)=>{
    if(!keys?.adminEnabled)return {ok:false,error:'Admin not available'};
    try{
      const r=await fetch('/endgame/api/mqtt-admin',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({code})
      });
      if(!r.ok)throw Error('Invalid admin password');
      admin=await r.json();
      client?.subscribe(ns+'audit/+');
      render();
      return {ok:true};
    }catch(e){return {ok:false,error:e.message}}
  };

  return ()=>{disposed=true;admin=null;client?.end(true)};
}

/* ===================== SETTINGS ===================== */
const themes={
  forest:'radial-gradient(ellipse 80% 60% at 70% 20%, rgba(46,230,199,0.12), transparent 55%), linear-gradient(160deg,#0b1014 0%,#121820 40%,#0e1419 100%)',
  midnight:'radial-gradient(ellipse at 70% 30%,#414965,transparent 52%),#0c1018',
  sand:'radial-gradient(ellipse at 70% 30%,#987e60,transparent 52%),#1a1612'
};
function applyTheme(){
  desktop.style.background=themes[read('theme','forest')]||themes.forest;
}
applyTheme();

function settings(b){
  const block1=el('div','eg-settings-block');
  block1.append(el('h4','','Wallpaper'));
  const select=el('select');
  for(const k of Object.keys(themes)){
    const o=el('option','',k.charAt(0).toUpperCase()+k.slice(1));
    o.value=k;select.append(o);
  }
  select.value=read('theme','forest');
  select.onchange=()=>{if(save('theme',select.value))applyTheme()};
  block1.append(select,el('p','eg-muted','Local to this browser only.'));
  b.append(block1);

  const block2=el('div','eg-settings-block');
  block2.append(el('h4','','Chat admin'));
  block2.append(el('p','eg-muted','Unlock moderation tools for the public chat room. Password is never stored in the browser.'));
  const row=el('div','eg-admin-row');
  const codeInput=el('input');
  codeInput.type='password';
  codeInput.placeholder='Admin password';
  codeInput.autocomplete='off';
  const unlockBtn=btn('Unlock',async()=>{
    unlockBtn.disabled=true;
    const chatWin=[...windows.values()].find(w=>w.getAttribute('aria-label')==='Chat');
    const chatBody=chatWin?.querySelector('.eg-content');
    if(!chatBody?._egChatUnlockAdmin){
      sayInSettings('Open the Chat app first, then come back here.');
      unlockBtn.disabled=false;
      return;
    }
    const res=await chatBody._egChatUnlockAdmin(codeInput.value);
    if(res.ok){
      sayInSettings('Admin unlocked. Check the Chat sidebar.');
      codeInput.value='';
    }else{
      sayInSettings(res.error||'Failed');
    }
    unlockBtn.disabled=false;
  });
  row.append(codeInput,unlockBtn);
  const adminStatus=el('p','eg-muted','');
  function sayInSettings(t){adminStatus.textContent=t}
  block2.append(row,adminStatus);
  b.append(block2);

  const block3=el('div','eg-settings-block');
  block3.append(el('h4','','About'));
  block3.append(el('p','eg-muted','endgame. OS · personal operating environment. Chat uses a public MQTT relay. Intelligence runs on private server keys.'));
  b.append(block3);
}

/* Dock apps */
for(const [name,symbol,action] of [
  ['Intelligence','✳',showAI],
  ['Chat','◉',()=>open('Chat',chat)],
  ['Settings','⚙',()=>open('Settings',settings)]
]){
  const b=btn('',action);
  b.append(el('b','',symbol),el('span','',name));
  dock.append(b);
}
})();
