import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,command,clean,migrateFixed} from '../src/control.js';
import {validate,defaults,subscription,publicIP,scheduleSlot,fixedSettings} from '../src/model.js';
import {Control} from '../src/index.js';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
class Store {
  data=new Map(); alarm=null;
  async get(k){return structuredClone(this.data.get(k));}
  async put(k,v){this.data.set(k,structuredClone(v));}
  async delete(k){return this.data.delete(k);}
  async list(o={}){let rows=[...this.data].filter(([k])=>(!o.prefix||k.startsWith(o.prefix))&&(!o.start||k>=o.start)&&(!o.end||k<o.end));rows.sort(([a],[b])=>a.localeCompare(b));if(o.reverse)rows.reverse();return new Map(rows.slice(0,o.limit||rows.length));}
  async transaction(fn){const old=structuredClone(this.data);try{return await fn(this);}catch(e){this.data=old;throw e;}}
  async getAlarm(){return this.alarm;}
  async setAlarm(n){this.alarm=n;}
}
const time=Date.parse('2026-12-15T10:00:00Z');
const entry=(country='JP',ip='1.1.1.1',port=8443)=>({country,ip,port,latencyMs:55,speedMbps:75,checkedAt:new Date(time).toISOString(),speedTestedAt:new Date(time-86400000).toISOString(),status:'healthy'});
function setup(){const s=initial();s.config={...defaults(),countries:['JP','US'],minSpeedMbps:10};s.snapshot.entries=[entry(),entry('JP','1.0.0.1'),entry('US','8.8.8.8'),entry('US','8.8.4.4')];return {s,store:new Store()};}
async function job(s,store,type='maintain'){await command(store,s,'create',{type},time);return command(store,s,'claim',{agentId:'a'},time);}
function result(s,entries=s.snapshot.entries){const j=s.job;return {agentId:'a',jobId:j.id,leaseId:j.leaseId,configRevision:j.configRevision,state:'completed',entries,details:[],downloadBytes:0};}
test('save immediately prunes, preserves original measurements and fences running job',async()=>{
 const {s,store}=setup();await job(s,store);const late=result(s);
 await command(store,s,'config',{...s.config,countries:['JP'],perCountry:1},time+1);
 assert.deepEqual(s.snapshot.entries,[entry()]);assert.equal(s.snapshot.countryStatus.JP.available,1);
 await assert.rejects(command(store,s,'result',late,time+2),/失效/);
});
test('empty selection clears and disables claiming scheduled work',async()=>{
 const {s,store}=setup();await command(store,s,'config',{...s.config,countries:[]},time);
 assert.equal(s.snapshot.entries.length,0);assert.equal((await command(store,s,'claim',{agentId:'a'},time)).job,null);
 assert.equal(subscription(s.snapshot).status,503);
});
test('maintenance retains historical speed even after increasing threshold',async()=>{
 const {s,store}=setup();s.config.minSpeedMbps=100;
 await job(s,store);const response=await command(store,s,'result',result(s),time+1);
 assert.equal(response.published,true);assert.equal(s.snapshot.entries[0].speedMbps,75);
});
test('result is atomic, idempotent and lease fenced',async()=>{
 const {s,store}=setup();await job(s,store);const r=result(s);
 const old=await subscription(s.snapshot).text();s.job.progress={phase:'download'};
 assert.equal(await subscription(s.snapshot).text(),old);
 await command(store,s,'result',r,time+1);const version=s.snapshot.snapshotVersion;
 assert.equal((await command(store,s,'result',r,time+2)).duplicate,true);assert.equal(s.snapshot.snapshotVersion,version);
 const rows=await store.list({prefix:'h:'});assert.equal(rows.size,1);
 await job(s,store);const expired=result(s);await command(store,s,'claim',{agentId:'a'},time+130000);
 await assert.rejects(command(store,s,'result',expired,time+130001),/失效/);
});
test('invalid metrics, duplicate addresses and blacklisted results are rejected',async()=>{
 const {s,store}=setup();await job(s,store,'full');
 await assert.rejects(command(store,s,'result',result(s,[entry('JP','127.0.0.1')]),time+1));
 await assert.rejects(command(store,s,'result',result(s,[entry(),entry()]),time+1));
 const bad=entry();bad.speedMbps=0;await assert.rejects(command(store,s,'result',result(s,[bad]),time+1));
 assert.equal(s.snapshot.entries.length,4);
});
test('blacklist removes all ports, deletion removes one port',async()=>{
 const {s,store}=setup();s.snapshot.entries=[entry(),entry('JP','1.1.1.1',2053)];
 await command(store,s,'remove',{...entry(),configRevision:1,snapshotVersion:0},time);assert.equal(s.snapshot.entries.length,1);
 await command(store,s,'blacklist',{ips:['1.1.1.1'],configRevision:2},time+1);assert.equal(s.snapshot.entries.length,0);
});
test('failed replacement preserves snapshot and produces history',async()=>{
 const {s,store}=setup();await command(store,s,'create',{type:'replace',target:entry(),snapshotVersion:0},time);
 await command(store,s,'claim',{agentId:'a'},time);const r=result(s);r.state='failed';r.error='source offline';
 await command(store,s,'result',r,time+1);assert.equal(s.snapshot.entries.length,4);assert.equal(s.snapshot.snapshotVersion,0);
 assert.equal(s.latestSummary.state,'failed');assert.equal(s.latestSummary.error,'source offline');assert.equal(s.latestSummary.published,false);
});
test('unpublished empty full run records zero evaluated nodes separately from retained subscription',async()=>{
 const {s,store}=setup();await job(s,store,'full');const b={...result(s,[]),state:'partial',error:'runtime_limit'};
 await command(store,s,'result',b,time+1);
 const records=await store.list({prefix:'h:'});const r=[...records.values()][0];
 assert.equal(r.published,false);assert.equal(r.evaluatedCountryStatus.JP.available,0);
 assert.equal(r.countryStatus.JP.available,0);assert.equal(r.publishedCountryStatus.JP.available,2);
 assert.equal(r.publishedCountryStatus.US.available,2);assert.equal(s.snapshot.entries.length,4);
 assert.equal(r.criteria.minSpeedMbps,10);
});
test('history cleanup does not delete current data',async()=>{
 const {s,store}=setup();await job(s,store);await command(store,s,'result',result(s),time+1);await store.put('state',s);
 await clean(store,time+31*86400000);assert.equal((await store.list({prefix:'h:'})).size,0);assert.ok(await store.get('state'));
});
test('configuration validates editable bounds and daily time',()=>{
 assert.throws(()=>validate({...defaults(),perCountry:0}));assert.throws(()=>validate({...defaults(),sources:['http://a']}));assert.throws(()=>validate({...defaults(),schedule:{enabled:true,time:'25:00',timezone:'wrong'}}));
 for(const ip of ['127.0.0.1','10.0.0.1','169.254.1.1','::1','::ffff:127.0.0.1','2001:db8::1'])assert.equal(publicIP(ip),false);
 assert.equal(scheduleSlot(defaults(),time).day,'2026-12-15');
});
test('fixed technical settings cannot be changed by stale clients or direct API payloads',()=>{
 const c=validate({...defaults(),countries:['JP'],perCountry:3,minSpeedMbps:30,maxLatencyMs:250,
 speedURL:'https://example.com/bad',healthURL:'http://localhost',healthMode:'status',downloadDurationSeconds:60,
 replacementBatchSize:100,latencySamples:10,failureRetries:0,probeConcurrency:0,speedTolerancePercent:50,
 limits:{maxCandidates:1,maxRuntimeMinutes:1,maxDownloadMB:1},schedule:{enabled:false,time:'02:30',timezone:'America/New_York'}});
 for(const [k,v]of Object.entries(fixedSettings))assert.deepEqual(c[k],v);
 assert.equal(c.schedule.timezone,'Asia/Shanghai');assert.equal(c.schedule.time,'02:30');assert.equal(c.schedule.enabled,false);
 assert.equal(c.minSpeedMbps,30);assert.equal(c.maxLatencyMs,250);assert.deepEqual(c.countries,['JP']);
});
test('legacy fixed-setting migration keeps published nodes and business settings and runs once',async()=>{
 const {s,store}=setup();const before=structuredClone(s.snapshot.entries);
 s.config.speedURL='https://speed.cloudflare.com/__down?bytes=1000000000';
 s.config.probeConcurrency=7;s.config.limits.maxCandidates=1;
 assert.equal(await migrateFixed(store,s,time),true);
 assert.equal(s.config.configRevision,2);assert.deepEqual(s.snapshot.entries,before);
 assert.equal(s.config.minSpeedMbps,10);assert.deepEqual(s.config.countries,['JP','US']);
 assert.equal(s.config.speedURL,fixedSettings.speedURL);assert.equal(s.config.probeConcurrency,3);
 assert.equal(await migrateFixed(store,s,time+1),false);assert.equal(s.config.configRevision,2);
});
test('actual existing Worker parser reads IPv4, IPv6, original ports and country numbering',async()=>{
 const text=readFileSync('../../worker/_worker_913.js','utf8');
 const start=text.indexOf("const 优选节点标签 = 'Edge';"),end=text.indexOf('async function 请求优选API',start);
 const snapshot={entries:[entry(),entry('JP','2606:4700::1111',2053),entry('US','8.8.8.8')]};
 const base64=await subscription(snapshot).text();
 const parsed=await vm.runInNewContext(text.slice(start,end)+'\n获取优选订阅生成器数据("preferred.example.com")',{URL,atob,特征码字典:['','stub'],fetch:async()=>new Response(base64)});
 assert.deepEqual(Array.from(parsed[0]),['1.1.1.1:8443#JP-Edge-01','[2606:4700::1111]:2053#JP-Edge-02','8.8.8.8:8443#US-Edge-01']);
});
test('admin session, CSRF, agent auth and public sub are separated',async()=>{
 const storage=new Store(),control=new Control({storage},{ADMIN_PASSWORD:'password',AGENT_TOKEN:'agent'});
 const call=(path,body,headers={},method=body?'POST':'GET')=>control.fetch(new Request('https://edge.example'+path,{method,headers:{'Content-Type':'application/json',...headers},body:body?JSON.stringify(body):undefined}));
 assert.equal((await call('/api/config')).status,401);
 assert.equal((await call('/api/history',null,{Authorization:'Bearer agent'})).status,401);
 const login=await call('/api/login',{password:'password'});assert.equal(login.status,200);
 const cookie=login.headers.get('Set-Cookie').split(';')[0];assert.ok(cookie);
 assert.equal((await call('/api/config',null,{Cookie:cookie})).status,200);
 assert.equal((await call('/api/jobs',{type:'refreshSources'},{Cookie:cookie,Origin:'https://other.example'})).status,403);
 assert.equal((await call('/api/agent/state',null,{Cookie:cookie})).status,401);
 assert.equal((await call('/api/agent/state',null,{Authorization:'Bearer agent'})).status,200);
 assert.equal((await call('/sub')).status,503);
});
test('custom country order is preserved across config save, agent results and subscription',async()=>{
 const {s,store}=setup();
 s.config.countries=['DE','HK','JP','US'];
 s.snapshot.entries=[entry('DE','4.4.4.4'),entry('HK','2.2.2.2'),entry('JP','1.1.1.1'),entry('US','8.8.8.8')];
 const custom=['HK','US','HK','DE','JP'];
 await command(store,s,'config',{...s.config,countries:custom},time+1);
 assert.deepEqual(s.config.countries,['HK','US','DE','JP']);
 assert.deepEqual(Object.keys(s.snapshot.countryStatus),['HK','US','DE','JP']);
 assert.deepEqual(s.snapshot.entries.map(e=>e.country),['HK','US','DE','JP']);
 const sub1=atob(await subscription(s.snapshot).text()).split('\n').map(l=>l.split('#')[1]);
 assert.deepEqual(sub1,['HK','US','DE','JP']);
 // Even if agent reports entries sorted alphabetically, worker publishes in custom order.
 await job(s,store,'maintain');
 const alpha=[entry('DE','4.4.4.4'),entry('HK','2.2.2.2'),entry('JP','1.1.1.1'),entry('US','8.8.8.8')];
 await command(store,s,'result',result(s,alpha),time+2);
 assert.deepEqual(s.snapshot.entries.map(e=>e.country),['HK','US','DE','JP']);
 const sub2=atob(await subscription(s.snapshot).text()).split('\n').map(l=>l.split('#')[1]);
 assert.deepEqual(sub2,['HK','US','DE','JP']);
});
