import {initial,command,clean,migrateFixed} from './control.js';
import {subscription,bounds,fail} from './model.js';
import {page} from './page.js';
const json=(v,status=200,headers={})=>Response.json(v,{status,headers:{'Cache-Control':'no-store',...headers}});
async function digest(value) {return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
async function equal(a,b) {return typeof a==='string'&&typeof b==='string'&&await digest(a)===await digest(b);}
export default {
  async fetch(request,env) {return env.CONTROL.get(env.CONTROL.idFromName('edgepick')).fetch(request);}
};
export class Control {
  constructor(ctx,env) {this.ctx=ctx;this.env=env;}
  async alarm() {
    const next=await this.ctx.storage.transaction(async store=>{
      const s=await store.get('state')||initial();await command(store,s,'tick');await store.put('state',s);
      const more=await clean(store);
      return Math.min(Date.now()+(more?60000:86400000),s.job?.leaseUntil||Infinity);
    });
    await this.ctx.storage.setAlarm(next);
  }
  async fetch(request) {
    try {
      const url=new URL(request.url), path=url.pathname, method=request.method, storage=this.ctx.storage;
      if(path==='/'&&method==='GET') return Response.redirect(url.origin+'/setting',302);
      if(path==='/setting'&&method==='GET') return new Response(page,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"}});
      if(path==='/sub'&&method==='GET') return subscription((await storage.get('state')||initial()).snapshot);
      if(!path.startsWith('/api/')) fail('未找到',404);
      if(method!=='GET'&&(request.headers.get('Origin')&&request.headers.get('Origin')!==url.origin)) fail('请求来源无效',403);
      if(method!=='GET'&&!request.headers.get('Content-Type')?.startsWith('application/json')) fail('需要 JSON 请求',415);
      const raw=method==='GET'?'{}':await readBody(request);
      let b;try {b=JSON.parse(raw);}catch {fail('JSON 无效');}
      if(!b||typeof b!=='object'||Array.isArray(b)) fail('请求体无效');
      const agent=path.startsWith('/api/agent/');
      if(agent) {
        if(!this.env.AGENT_TOKEN||!await equal(request.headers.get('Authorization'),'Bearer '+this.env.AGENT_TOKEN)) fail('服务器凭据无效',401);
      } else if(path!=='/api/login') {
        const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)edgepick=([^;]+)/)?.[1];
        const session=token&&await storage.get('session:'+await digest(token));
        if(!session||session.expires<Date.now()) fail('请先登录',401);
        if(path==='/api/logout'&&method==='POST') {await storage.delete('session:'+await digest(token));return json({ok:true},200,{'Set-Cookie':'edgepick=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'});}
      }
      if(path==='/api/login'&&method==='POST') {
        const allowed=await storage.transaction(async st=>{
          const r=await st.get('login')||{at:Date.now(),count:0};if(Date.now()-r.at>60000){r.at=Date.now();r.count=0;}r.count++;await st.put('login',r);return r.count<=10;
        });
        if(!allowed) fail('登录过于频繁，请稍后重试',429);
        if(!this.env.ADMIN_PASSWORD||!await equal(b.password,this.env.ADMIN_PASSWORD)) fail('密码错误',401);
        const token=crypto.randomUUID()+crypto.randomUUID();
        await storage.put('session:'+await digest(token),{expires:Date.now()+43200000});
        return json({ok:true},200,{'Set-Cookie':'edgepick='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200'});
      }
      if(!await storage.getAlarm()) await storage.setAlarm(Date.now()+86400000);
      if(path.startsWith('/api/history')&&method==='GET') {
        const now=Date.now(),cut=now-30*86400000, id=path.split('/')[3], limit=50;
        if(id) {
          const prefix=await storage.get('hi:'+id),record=prefix&&await storage.get(prefix);
          if(!record||Date.parse(record.at)<cut) fail('记录不存在或已过期',404);
          const page=Math.max(0,Math.min(100,+url.searchParams.get('page')||0));
          return json({...record,details:await storage.get(prefix+':d:'+String(page).padStart(4,'0'))||[],page});
        }
        const cursor=url.searchParams.get('cursor'), rows=await storage.list({prefix:'h:',start:'h:'+String(cut).padStart(15,'0'),end:cursor||undefined,reverse:true,limit:500});
        const records=[];let next=null;
        for(const [k,r] of rows) {
          next=k;if(k.includes(':d:'))continue;
          if(url.searchParams.get('type')&&r.type!==url.searchParams.get('type'))continue;
          if(url.searchParams.get('state')&&r.state!==url.searchParams.get('state'))continue;
          if(url.searchParams.get('date')) {
            const s=await storage.get('state')||initial();
            const date=new Intl.DateTimeFormat('en-CA',{timeZone:s.config.schedule.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(r.at));
            if(date!==url.searchParams.get('date'))continue;
          }
          records.push(r);if(records.length===limit)break;
        }
        return json({records,cursor:rows.size===500||records.length===limit?next:null});
      }
      const routes={'PUT /api/config':'config','POST /api/jobs':'create','POST /api/jobs/cancel':'cancel','POST /api/entries/remove':'remove','PUT /api/blacklist':'blacklist','POST /api/agent/claim':'claim','POST /api/agent/heartbeat':'heartbeat','POST /api/agent/result':'result'};
      const result=await storage.transaction(async st=>{
        const s=await st.get('state')||initial();
        if(await migrateFixed(st,s))await st.put('state',s);
        if(method==='GET') {
          if(path==='/api/config')return {config:s.config,bounds};
          if(path==='/api/status'||path==='/api/agent/state')return {...s,bounds};
          if(path==='/api/blacklist')return {ips:s.blacklist,configRevision:s.config.configRevision};
        }
        const op=routes[method+' '+path];if(!op)fail('接口不存在',404);
        const out=await command(st,s,op,b);await st.put('state',s);return out;
      });
      const current=await storage.get('state');
      if(current?.job?.leaseUntil && current.job.leaseUntil < await storage.getAlarm()) await storage.setAlarm(current.job.leaseUntil);
      return json(result);
    } catch(e) {return json({error:e.status?e.message:'控制服务内部错误'},e.status||500);}
  }
}
async function readBody(request) {
  const reader=request.body?.getReader();if(!reader)return '{}';
  const chunks=[];let size=0;
  try {while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>2_000_000)fail('请求过大',413);chunks.push(value);}}
  finally {await reader.cancel();}
  const bytes=new Uint8Array(size);let offset=0;for(const x of chunks){bytes.set(x,offset);offset+=x.length;}return new TextDecoder().decode(bytes);
}
