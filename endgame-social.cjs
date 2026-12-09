const crypto=require('crypto');
const PREFIX='eg:chat:v2:', retention=30*86400000;
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const fail=(status,message)=>Object.assign(new Error(message),{status});
async function redis(...cmd){
 const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
 if(!url||!token)throw fail(503,'Chat storage is not configured.');
 const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(cmd),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw fail(503,'Chat storage unavailable.');
 const data=await r.json();if(data.error)throw fail(503,'Chat storage unavailable.');return data.result;
}
const parse=s=>JSON.parse(s);
const validId=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const random=()=>crypto.randomBytes(16).toString('hex');
const consent='moderation-v1';
async function rate(key,limit,seconds){const n=await redis('EVAL',"local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n",1,PREFIX+'rate:'+key,seconds);if(n>limit)throw fail(429,'Slow down and try again.')}
async function records(key,limit){return (await redis('LRANGE',PREFIX+key,0,limit-1)||[]).map(parse)}
async function user(id){if(!validId(id))return null;const s=await redis('GET',PREFIX+'user:'+id);return s?parse(s):null}
async function append(m){await redis('EVAL',"redis.call('ZADD',KEYS[1],ARGV[1],ARGV[2]); redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',ARGV[3]); redis.call('ZREMRANGEBYRANK',KEYS[1],0,-5001); return 1",1,PREFIX+'messages',m.time,JSON.stringify(m),Date.now()-retention)}
async function messages(){return (await redis('ZRANGEBYSCORE',PREFIX+'messages',Date.now()-retention,'+inf')||[]).map(parse)}
const publicUser=u=>({id:u.id,name:u.name});
module.exports=async(req,res)=>{
 res.set('Cache-Control','no-store');
 try{
 const action=req.body?.action,b=req.body||{};
 if(req.method!=='POST')throw fail(405,'POST required.');
 const ip=hash(req.ip||'unknown');
 if(action==='join'){
 await rate('join:'+ip,12,3600);
 if(b.consent!==consent)throw fail(400,'Accept the moderation notice first.');
 const name=typeof b.name==='string'?b.name.trim():'';
 if(!name||name.length>32)throw fail(400,'Enter a name of 1–32 characters.');
 const id=random(),token=crypto.randomBytes(32).toString('hex'),u={id,name,consent};
 await redis('SET',PREFIX+'user:'+id,JSON.stringify(u),'EX',2592000);
 await redis('SET',PREFIX+'session:'+hash(token),id,'EX',2592000);
 await redis('EVAL',"redis.call('LPUSH',KEYS[1],ARGV[1]); redis.call('LTRIM',KEYS[1],0,499); return 1",1,PREFIX+'users',JSON.stringify(publicUser(u)));
 return res.json({token,user:publicUser(u)});
 }
 const token=String(req.get('Authorization')||'').replace(/^Bearer /,'');
 if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'Join Chat first.');
 const id=await redis('GET',PREFIX+'session:'+hash(token)),me=await user(id);
 if(!me||me.consent!==consent)throw fail(401,'Your session expired. Join again.');
 if(action==='adminLogin'){
 await rate('admin:'+ip,5,900);
 const secret=process.env.ENDGAME_ACCESS_TOKEN,code=typeof b.code==='string'?b.code:'';
 if(!secret||!code||code.length>1024||!crypto.timingSafeEqual(Buffer.from(hash(secret),'hex'),Buffer.from(hash(code),'hex')))throw fail(403,'Invalid admin code.');
 await redis('SET',PREFIX+'admin:'+hash(token),'1','EX',3600);
 return res.json({ok:true});
 }
 const admin=!!await redis('GET',PREFIX+'admin:'+hash(token));
 if(action==='adminLogout'){await redis('DEL',PREFIX+'admin:'+hash(token));return res.json({ok:true})}
 if(action==='sync'||action==='audit'){
 if(action==='audit'&&!admin)throw fail(403,'Admin required.');
 const all=await messages(),deleted=new Set(all.filter(m=>m.kind==='delete').map(m=>m.target));
 const visible=all.filter(m=>m.kind!=='delete'&&(action==='audit'||(!deleted.has(m.id)&&(m.kind!=='dm'||m.from===id||m.to===id))));
 if(action==='audit')await rate('audit:'+id,30,60);
 const channels=['general',...new Set((await records('channels',30)).map(x=>x.name))];
 return res.json({me:publicUser(me),admin,users:await records('users',500),channels,messages:visible.slice(-500).map(m=>({...m,deleted:deleted.has(m.id)}))});
 }
 await rate('write:'+id,45,60);
 if(action==='channel'){
 if(!admin)throw fail(403,'Admin required.');
 const name=String(b.name||'').trim().toLowerCase();
 if(!/^[a-z0-9-]{2,24}$/.test(name)||name==='general')throw fail(400,'Use 2–24 letters, numbers or hyphens.');
 await redis('EVAL',"redis.call('LPUSH',KEYS[1],ARGV[1]); redis.call('LTRIM',KEYS[1],0,29); return 1",1,PREFIX+'channels',JSON.stringify({name}));
 return res.json({ok:true});
 }
 if(action==='delete'){
 const m=(await messages()).find(x=>x.id===b.id&&x.kind!=='delete');
 if(!m||(!admin&&m.from!==id))throw fail(403,'Cannot delete that message.');
 await append({id:random(),kind:'delete',target:m.id,from:id,time:Date.now()});
 return res.json({ok:true});
 }
 if(!['send','announce'].includes(action))throw fail(400,'Unknown action.');
 const text=typeof b.text==='string'?b.text.trim():'';
 if(!text||text.length>2000)throw fail(400,'Message must contain 1–2000 characters.');
 const m={id:random(),from:id,name:me.name,time:Date.now(),text,kind:'channel',channel:'general'};
 if(action==='announce'){if(!admin)throw fail(403,'Admin required.');m.kind='announcement';delete m.channel}
 else if(b.to){if(b.to===id||!await user(b.to))throw fail(400,'Recipient unavailable.');m.kind='dm';m.to=b.to;delete m.channel}
 else{const channels=['general',...(await records('channels',30)).map(x=>x.name)];if(!channels.includes(b.channel))throw fail(400,'Unknown channel.');m.channel=b.channel}
 await append(m);return res.json({ok:true});
 }catch(e){return res.status(e.status||503).json({error:e.status?e.message:'Chat temporarily unavailable.'})}
};
