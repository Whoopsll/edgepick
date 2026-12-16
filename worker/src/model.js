export const fixedSettings = Object.freeze({
  replacementBatchSize:5,speedTolerancePercent:10,downloadDurationSeconds:10,
  latencySamples:3,failureRetries:2,probeConcurrency:3,
  healthURL:'https://speed.cloudflare.com/cdn-cgi/trace',healthMode:'trace',
  speedURL:'https://speed.cloudflare.com/__down?bytes=50000000',
  limits:Object.freeze({maxCandidates:200,maxRuntimeMinutes:30,maxDownloadMB:10000})
});
export function enforceFixed(config) {
  return {...config,...fixedSettings,limits:{...fixedSettings.limits},schedule:{...config.schedule,timezone:'Asia/Shanghai'}};
}
export const defaults = () => enforceFixed({
  configRevision: 1, sources: ['https://bestcf.pages.dev/tiancheng/all.txt', 'https://bestcf.pages.dev/tiancheng2/all.txt'],
  countries: [], perCountry: 2, minSpeedMbps: null, maxLatencyMs: 300,
  schedule: {enabled: true, time: '00:00', timezone: 'Asia/Shanghai'}
});
export const bounds = {
  perCountry: [1,20], minSpeedMbps: [0.001,100000], maxLatencyMs: [1,10000]
};
export function fail(message, status=400) { throw Object.assign(new Error(message), {status}); }
export function canonicalIP(value) {
  if (typeof value !== 'string') fail('IP 格式错误');
  if (value.includes(':')) {
    try { return new URL('https://['+value+']/').hostname.slice(1,-1); } catch { fail('IPv6 格式错误'); }
  }
  if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(value) || value.split('.').some(x=>+x>255 || String(+x)!==x)) fail('IPv4 格式错误');
  return value;
}
export function publicIP(ip) {
  ip=canonicalIP(ip);
  if (ip.includes(':')) return /^[23]/.test(ip) && !ip.startsWith('2001:db8:') && !ip.startsWith('2001:0:') && !ip.startsWith('2002:');
  const [a,b,c]=ip.split('.').map(Number);
  return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0||b===2)||a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113||a===100&&b>=64&&b<=127);
}
export function httpsURL(value) {
  if(typeof value!=='string'||value.length>2048) fail('URL 长度无效');
  let u; try {u=new URL(value);} catch {fail('URL 无效');}
  if(u.protocol!=='https:' || u.username || u.password || u.hash || u.hostname==='localhost') fail('需要无凭据的 HTTPS URL');
  return u.href;
}
export function validate(input) {
  const c=defaults();
  for(const k of ['sources','countries','perCountry','minSpeedMbps','maxLatencyMs']) if(k in input)c[k]=input[k];
  if('schedule' in input)c.schedule={enabled:input.schedule?.enabled,time:input.schedule?.time,timezone:'Asia/Shanghai'};
  for(const [k,[min,max]] of Object.entries(bounds)) {
    const n=k in c ? c[k] : c.limits?.[k];
    if(k==='minSpeedMbps'&&n===null) continue;
    if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max||(!['minSpeedMbps','speedTolerancePercent','maxLatencyMs'].includes(k)&&!Number.isInteger(n))) fail(k+' 超出范围 '+min+'～'+max);
  }
  if(!Array.isArray(c.sources)||!c.sources.length||c.sources.length>10) fail('来源需要 1～10 个');
  c.sources=[...new Set(c.sources.map(httpsURL))];
  if(!Array.isArray(c.countries)||c.countries.some(x=>! /^[A-Z]{2}$/.test(x))) fail('国家代码无效');
  c.countries=[...new Set(c.countries)];
  if(c.countries.length*c.perCountry>200) fail('总目标数量不能超过 200');
  c.healthURL=httpsURL(c.healthURL); c.speedURL=httpsURL(c.speedURL);
  if(!['trace','status'].includes(c.healthMode)) fail('检查模式无效');
  if(typeof c.schedule?.enabled!=='boolean'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.schedule?.time)) fail('每日时间无效');
  try {new Intl.DateTimeFormat('en',{timeZone:c.schedule.timezone}).format();} catch {fail('时区无效');}
  return c;
}
export function runnable(c) {return c.countries.length>0 && c.minSpeedMbps>0;}
export const key=e=>e.ip+':'+e.port;
export function trim(entries,c,blacklist=[]) {
  const seen=new Set(), counts={}, order=new Map(c.countries.map((code,i)=>[code,i]));
  return entries.filter(e=>{
    const k=key(e); if(!order.has(e.country)||blacklist.includes(e.ip)||seen.has(k)||(counts[e.country]||0)>=c.perCountry) return false;
    seen.add(k); counts[e.country]=(counts[e.country]||0)+1; return true;
  }).sort((a,b)=>order.get(a.country)-order.get(b.country));
}
export function countryStatus(c,entries) {
  return Object.fromEntries(c.countries.map(country=>{const n=entries.filter(e=>e.country===country).length;return [country,{target:c.perCountry,available:n,missing:Math.max(0,c.perCountry-n)}];}));
}
export function validateEntries(entries,c,blacklist) {
  if(!Array.isArray(entries)||entries.length>200) fail('结果数量无效');
  const seen=new Set(),counts={};
  for(const e of entries) {
    e.ip=canonicalIP(e.ip);
    if(!publicIP(e.ip)||!Number.isInteger(e.port)||e.port<1||e.port>65535||!c.countries.includes(e.country)||blacklist.includes(e.ip)||seen.has(key(e))) fail('结果地址或国家无效');
    seen.add(key(e));counts[e.country]=(counts[e.country]||0)+1;
    if(counts[e.country]>c.perCountry) fail('结果超过国家名额');
    if(!['healthy','unverified'].includes(e.status)||![e.latencyMs,e.speedMbps].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0)||!Number.isFinite(Date.parse(e.checkedAt))||!Number.isFinite(Date.parse(e.speedTestedAt))) fail('结果指标无效');
  }
  return entries;
}
export function subscription(snapshot) {
  if(!snapshot?.entries?.length) return new Response('暂无可用节点',{status:503,headers:{'Cache-Control':'no-store'}});
  const lines=snapshot.entries.map(e=>'vless://00000000-0000-4000-8000-000000000000@'+(e.ip.includes(':')?'['+e.ip+']':e.ip)+':'+e.port+'?encryption=none&security=tls&type=ws&host=example.com&sni=example.com&path=%2F#'+e.country);
  return new Response(btoa(lines.join('\n')),{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
}
export function scheduleSlot(c,now) {
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:c.schedule.timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now)).map(x=>[x.type,x.value]));
  const day=p.year+'-'+p.month+'-'+p.day;
  return {day,due:p.hour+':'+p.minute>=c.schedule.time, id:c.schedule.timezone+'|'+c.schedule.time+'|'+day};
}
