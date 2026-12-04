// オフライン対応：アイコン等を変えたときは V の数字を上げる
const V='uketsuke-v3';
const CORE=['./','./manifest.json','./icon-180.png','./icon-512.png'];
// 保存してよい外部ファイル（フォントとFirebaseの本体）。Firestoreの通信そのものは保存しない
const OK_HOSTS=['fonts.googleapis.com','fonts.gstatic.com','cdn.jsdelivr.net'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
  if(req.mode==='navigate'){
    // 画面本体：電波があれば最新版、2.5秒で返ってこなければ保存済みの版
    e.respondWith((async()=>{const c=await caches.open(V);
      const net=fetch(req).then(r=>{if(r.ok)c.put('./',r.clone());return r});net.catch(()=>{});
      const cached=await c.match('./');if(!cached)return net;
      try{return (await Promise.race([net,new Promise(r=>setTimeout(r,2500))]))||cached}catch(_){return cached}})());
    return}
  const mine=u.origin===self.location.origin,fb=u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/');
  if(!mine&&!fb&&!OK_HOSTS.includes(u.hostname))return;
  // アイコン・フォント・Firebase本体：保存済みを優先し、裏で更新
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(req);
    const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(()=>hit);
    return hit||net}))});
