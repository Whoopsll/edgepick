import {defaults,validate,fail,runnable,trim,countryStatus,key,validateEntries,canonicalIP,scheduleSlot,enforceFixed,fixedSettings} from './model.js';
const DAY=86400000, LEASE=120000;
const stamp=now=>new Date(now).toISOString();
export const initial=()=>({config:defaults(),blacklist:[],snapshot:{snapshotVersion:0,entries:[]},job:null,sources:null,lastContact:null,lastSuccess:null,lastSchedule:null,scheduleAfter:0});
export async function migrateFixed(store,s,now=Date.now()) {
  if(Object.keys(fixedSettings).every(k=>JSON.stringify(s.config[k])===JSON.stringify(fixedSettings[k]))&&s.config.schedule?.timezone==='Asia/Shanghai')return false;
  await command(store,s,'config',enforceFixed(s.config),now);
  return true;
}
export async function history(store,record,now) {
  const details=record.details||[]; delete record.details;
  const id=record.id||crypto.randomUUID(), prefix='h:'+String(now).padStart(15,'0')+':'+id;
  const summary={...record,id,at:stamp(now),detailCount:details.length};
  await store.put(prefix,summary);
  await store.put('hi:'+id,prefix);
  for(let i=0;i<details.length;i+=50) await store.put(prefix+':d:'+String(i/50).padStart(4,'0'),details.slice(i,i+50));
}
function publish(s,entries,now,jobId) {
  s.snapshot={snapshotVersion:s.snapshot.snapshotVersion+1,configRevision:s.config.configRevision,jobId:jobId||null,publishedAt:stamp(now),entries,countryStatus:countryStatus(s.config,entries)};
}
function changes(before,after) {
  return [...before.filter(e=>!after.some(x=>key(x)===key(e))).map(e=>({...e,change:'removed'})),...after.filter(e=>!before.some(x=>key(x)===key(e))).map(e=>({...e,change:'added'}))];
}
async function finish(s,store,state,now,error) {
  const j=s.job;if(!j)return;
  if(j.type!=='refreshSources')s.latestSummary={id:j.id,type:j.type,state,error:error||null,finishedAt:stamp(now),published:false,downloadBytes:null};
  await history(store,{id:j.id,type:j.type,trigger:j.trigger,state,startedAt:j.startedAt||null,finishedAt:stamp(now),error:error||null,published:false,downloadBytes:null,details:[]},now);
  s.job=null;
}
function create(s,b,now,trigger='manual') {
  if(!['refreshSources','full','maintain','replace'].includes(b.type)) fail('任务类型无效');
  if(b.type!=='refreshSources'&&!runnable(s.config)) fail('请先填写国家和最低下载速度');
  if(s.job) {if(b.type==='refreshSources'&&s.job.type===b.type) return s.job;fail('已有任务，请等待或取消',409);}
  if(b.type==='replace'&&(b.snapshotVersion!==s.snapshot.snapshotVersion||!s.snapshot.entries.some(e=>key(e)===key(b.target||{})&&e.country===b.target.country))) fail('目标节点已变化',409);
  s.job={id:crypto.randomUUID(),type:b.type,trigger,configRevision:s.config.configRevision,createdAt:stamp(now),state:'pending',target:b.target||null,snapshotVersion:s.snapshot.snapshotVersion};
  return s.job;
}
export async function command(store,s,op,b={},now=Date.now()) {
  if(s.job?.state==='running'&&s.job.leaseUntil<=now) await finish(s,store,'expired',now,'服务器租约过期');
  if(op==='tick') return null;
  if(op==='config') {
    if(b.configRevision!==s.config.configRevision) fail('配置已变化，请刷新后重试',409);
    const c=validate(b);c.configRevision=s.config.configRevision+1;
    const old=s.snapshot.entries, oldSchedule=JSON.stringify(s.config.schedule), oldCountries=s.config.countries.length;
    s.config=c;
    if(oldSchedule!==JSON.stringify(c.schedule)||!oldCountries&&c.countries.length) {s.scheduleAfter=now;s.lastSchedule=scheduleSlot(c,now).id;}
    const entries=trim(old,c,s.blacklist);publish(s,entries,now);
    if(s.job) await finish(s,store,'superseded',now,'配置已修改');
    if(JSON.stringify(old)!==JSON.stringify(entries)) await history(store,{type:'config',state:'completed',published:true,snapshotVersion:s.snapshot.snapshotVersion,details:changes(old,entries),downloadBytes:0},now);
    return c;
  }
  if(op==='remove'||op==='blacklist') {
    if(b.configRevision!==s.config.configRevision) fail('配置版本已变化',409);
    const old=s.snapshot.entries;
    if(op==='remove') {
      if(b.snapshotVersion!==s.snapshot.snapshotVersion) fail('结果版本已变化',409);
      if(!old.some(e=>key(e)===key(b))) fail('节点不存在',404);
      publish(s,old.filter(e=>key(e)!==key(b)),now);
    } else {
      if(!Array.isArray(b.ips)||b.ips.length>1000) fail('黑名单最多 1000 个 IP');
      s.blacklist=[...new Set(b.ips.map(canonicalIP))].sort();
      publish(s,trim(old,s.config,s.blacklist),now);
    }
    s.config.configRevision++;s.snapshot.configRevision=s.config.configRevision;
    if(s.job) await finish(s,store,'superseded',now,'节点设置已修改');
    await history(store,{type:op,state:'completed',published:true,snapshotVersion:s.snapshot.snapshotVersion,details:changes(old,s.snapshot.entries),downloadBytes:0},now);
    return {blacklist:s.blacklist,snapshot:s.snapshot};
  }
  if(op==='create') return create(s,b,now);
  if(op==='cancel') {
    if(b.jobId!==s.job?.id) fail('任务已变化',409);
    await finish(s,store,'cancelled',now,'用户取消');return {ok:true};
  }
  if(op==='claim') {
    if(typeof b.agentId!=='string'||b.agentId.length>100||!b.agentId) fail('agentId 无效');
    s.lastContact=stamp(now);
    if(!s.job&&runnable(s.config)&&s.config.schedule.enabled) {
      const slot=scheduleSlot(s.config,now);
      if(slot.due&&s.lastSchedule!==slot.id) {create(s,{type:'maintain'},now,'schedule');s.lastSchedule=slot.id;}
    }
    if(s.job?.state==='pending') Object.assign(s.job,{state:'running',agentId:b.agentId,leaseId:crypto.randomUUID(),leaseUntil:now+LEASE,startedAt:stamp(now)});
    if(s.job?.agentId!==b.agentId) return {job:null,config:s.config,blacklist:s.blacklist,snapshot:s.snapshot};
    return {job:s.job,config:s.config,blacklist:s.blacklist,snapshot:s.snapshot};
  }
  if(op==='heartbeat'||op==='result') {
    s.lastContact=stamp(now);
    const receipt=op==='result'&&await store.get('receipt:'+b.jobId);
    if(receipt) {
      if(receipt.leaseId!==b.leaseId||receipt.agentId!==b.agentId) fail('提交凭据不匹配',409);
      return {ok:true,duplicate:true};
    }
    const j=s.job;
    if(!j||j.state!=='running'||j.id!==b.jobId||j.leaseId!==b.leaseId||j.agentId!==b.agentId||j.configRevision!==s.config.configRevision||b.configRevision!==j.configRevision||j.leaseUntil<=now) fail('任务或租约已失效',409);
    if(op==='heartbeat') {
      j.leaseUntil=now+LEASE;
      j.progress={phase:String(b.phase||'running').slice(0,80),processed:Math.max(0,Math.min(2000,+b.processed||0))};
      return {ok:true,leaseUntil:j.leaseUntil};
    }
    if(!['completed','partial','failed','cancelled'].includes(b.state)||!Array.isArray(b.details)||b.details.length>2500) fail('任务结果无效');
    if(!Number.isSafeInteger(b.downloadBytes)||b.downloadBytes<0) fail('流量无效');
    if(b.sources) {
      if(typeof b.sources!=='object'||JSON.stringify(b.sources).length>50000) fail('来源统计无效');
      s.sources=b.sources;
    }
    const before=s.snapshot.entries;let published=false;
    if(['completed','partial'].includes(b.state)) {
      if(j.type==='refreshSources') {
        if(!b.sources||typeof b.sources!=='object'||JSON.stringify(b.sources).length>50000) fail('来源统计无效');
        s.sources=b.sources;
      } else {
        const entries=validateEntries(b.entries,s.config,s.blacklist);
        const oldKeys=new Map(before.map(e=>[key(e),e]));
        for(const e of entries) {
          const old=oldKeys.get(key(e)), retained=j.type!=='full'&&old;
          if(retained) {
            if(e.country!==old.country||e.speedMbps!==old.speedMbps||e.speedTestedAt!==old.speedTestedAt) fail('保留节点的历史测速数据不可改写');
          } else if(e.status!=='healthy'||e.speedMbps<s.config.minSpeedMbps||e.latencyMs>s.config.maxLatencyMs) fail('新节点未通过门槛');
        }
        if(j.type==='replace') {
          if(j.snapshotVersion!==s.snapshot.snapshotVersion) fail('替换快照已变化',409);
          const unaffected=before.filter(e=>key(e)!==key(j.target));
          if(unaffected.some(e=>!entries.some(x=>key(x)===key(e)))||entries.length!==before.length||entries.some(e=>!oldKeys.has(key(e))&&e.country!==j.target.country)) fail('替换结果超出目标位置');
        }
        if(!(j.type==='full'&&!entries.length)&&!(j.type==='replace'&&entries.some(e=>key(e)===key(j.target)))) {publish(s,trim(entries,s.config,s.blacklist),now,j.id);published=true;}
      }
      if(b.state==='completed') s.lastSuccess=stamp(now);
    }
    const evaluatedCountryStatus=j.type!=='refreshSources'&&['completed','partial'].includes(b.state)?countryStatus(s.config,b.entries):null;
    const publishedCountryStatus=countryStatus(s.config,s.snapshot.entries);
    const record={id:j.id,type:j.type,trigger:j.trigger,state:b.state,startedAt:j.startedAt,finishedAt:stamp(now),published,snapshotVersion:published?s.snapshot.snapshotVersion:null,error:String(b.error||'').slice(0,2000),downloadBytes:b.downloadBytes,sources:b.sources||null,countryStatus:evaluatedCountryStatus,evaluatedCountryStatus,publishedCountryStatus,criteria:{minSpeedMbps:s.config.minSpeedMbps,maxLatencyMs:s.config.maxLatencyMs},changes:published?changes(before,s.snapshot.entries):[],details:b.details};
    if(j.type!=='refreshSources')s.latestSummary={id:j.id,type:j.type,state:b.state,error:record.error,finishedAt:record.finishedAt,published,downloadBytes:b.downloadBytes};
    await history(store,record,now);
    await store.put('receipt:'+j.id,{leaseId:j.leaseId,agentId:j.agentId,at:now});
    s.job=null;return {ok:true,published};
  }
  fail('未知操作',404);
}
export async function clean(store,now=Date.now()) {
  const rows=await store.list({prefix:'h:',end:'h:'+String(now-30*DAY).padStart(15,'0'),limit:1000});
  for(const [k,v] of rows) {if(!k.includes(':d:')) await store.delete('hi:'+v.id);await store.delete(k);}
  const receipts=await store.list({prefix:'receipt:'});
  for(const [k,v] of receipts) if(v.at<now-30*DAY) await store.delete(k);
  const sessions=await store.list({prefix:'session:'});
  for(const [k,v] of sessions) if(v.expires<now) await store.delete(k);
  return rows.size===1000;
}
