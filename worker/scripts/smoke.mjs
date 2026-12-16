// Run against a local wrangler dev session with the documented test credentials.
import assert from 'node:assert/strict';
const base=process.env.TEST_URL||'http://127.0.0.1:8787';
let cookie='';
async function call(path,body,agent=false,method=body?'POST':'GET'){
 const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(agent?{Authorization:'Bearer local-test-agent-token-123456789'}:{Cookie:cookie})},body:body?JSON.stringify(body):undefined});
 if(path==='/api/login')cookie=r.headers.get('Set-Cookie')?.split(';')[0];
 const text=await r.text();assert.equal(r.status,200,path+': '+text);return JSON.parse(text);
}
await call('/api/login',{password:'local-test-password'});
let {config}=await call('/api/config');
config=await call('/api/config',{...config,countries:['JP','US'],minSpeedMbps:10},false,'PUT');
const created=await call('/api/jobs',{type:'full'});
const {job}=await call('/api/agent/claim',{agentId:'smoke'},true);assert.equal(job.id,created.id);
const creds={agentId:'smoke',jobId:job.id,leaseId:job.leaseId,configRevision:config.configRevision};
const at=new Date().toISOString();
const entries=['JP','US'].map((country,i)=>({country,ip:i?'8.8.8.8':'1.1.1.1',port:i?2053:8443,latencyMs:55,speedMbps:75,checkedAt:at,speedTestedAt:at,status:'healthy'}));
await call('/api/agent/heartbeat',{...creds,phase:'testing',processed:2},true);
const result={...creds,state:'completed',entries,details:entries,downloadBytes:2000000};
assert.equal((await call('/api/agent/result',result,true)).published,true);
assert.equal((await call('/api/agent/result',result,true)).duplicate,true);
const sub=atob(await (await fetch(base+'/sub')).text());assert.ok(sub.includes(':8443?'));assert.ok(sub.includes(':2053?'));
config=await call('/api/config',{...config,countries:['JP'],perCountry:1},false,'PUT');
let state=await call('/api/status');assert.equal(state.snapshot.entries.length,1);assert.equal(state.snapshot.entries[0].country,'JP');
const h=await call('/api/history');assert.ok(h.records.length>=2);
const detail=await call('/api/history/'+created.id);assert.equal(detail.detailCount,2);assert.equal(detail.details.length,2);
await call('/api/config',{...config,countries:[]},false,'PUT');assert.equal((await fetch(base+'/sub')).status,503);
console.log('Local Durable Object smoke passed: login, config, lease, publish, duplicate, subscription, immediate pruning, history, clear.');
