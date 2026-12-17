/* A compilação injeta a lista completa. Nada depende de scripts externos. */
const RELEASE={"version":"6.1.0","build":"9a3ed3225fa78efa","base":"/pmba/","bytes":5337317,"files":[{"url":"/pmba/assets/index-Cwfd0AMK.js","bytes":4178447,"sha256":"bc7136ab2b82060d3dd96121d3896b96e4b5ee864f75dc8a6cf5dd9b6d2465e9"},{"url":"/pmba/assets/index-Dq1obnAp.css","bytes":67697,"sha256":"28ff0dcb432f96066aa5a626255aa9acad98cb234689b5ed089beb5c7a943817"},{"url":"/pmba/assets/lora-latin-wght-italic-DBI-iqMr.woff2","bytes":40772,"sha256":"d824d807d4d832d12c87932d0b8ec1314dcfd502157a56dee6bb04cf8a3768ae"},{"url":"/pmba/assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","bytes":24532,"sha256":"8c2def024c1bf31aacf3624ae3c4d701269b4ec3dc765c04830839f0d36b2d9e"},{"url":"/pmba/icone.svg","bytes":1356,"sha256":"6fccee37af073ed3f3674d759c0f286bf5de9fc0049388b89f981fbcd00ea34e"},{"url":"/pmba/icons/app-1024.png","bytes":535573,"sha256":"a151faca583e857afc9bfedbaa563b6b109f16f624e43d35144775b17c565797"},{"url":"/pmba/icons/app-192.png","bytes":35732,"sha256":"c31fd96da8f9219680f78b3dcff0730a268ed6d2385fb7adb2e0fb762517ab1c"},{"url":"/pmba/icons/app-512.png","bytes":173504,"sha256":"c8b1adfa3fc1d7df00adf209a4781b0eb8dd45d1194f8732f61f5ae11b6e8a19"},{"url":"/pmba/icons/apple-180.png","bytes":32212,"sha256":"149608e38752eb45e0359ae3e56a05fe7adbdbe111ea730fa9069a0ea82d4f65"},{"url":"/pmba/icons/favicon-16.png","bytes":773,"sha256":"c1d551382d72ab55d22b542ea892d069f313754b78a9bf8fd298e869c3e553e3"},{"url":"/pmba/icons/favicon-32.png","bytes":2186,"sha256":"f089a1a7f320471be91ce31980dcb433287a412a97630e295a4ceb2bbc5751e9"},{"url":"/pmba/icons/mask-192.png","bytes":35804,"sha256":"fd21e779c71697e1a0b1121e5796be855c4c373d345b34163c0ad2718aee4379"},{"url":"/pmba/icons/mask-512.png","bytes":176822,"sha256":"d5d5117b1241e86392358be0b382d3551895e4907bfbcdbbaa466250275f9c95"},{"url":"/pmba/index.html","bytes":20354,"sha256":"edbc896c7c7af195de26e7511db1af669ecb63218aff9b64973458d8be74ce3e"},{"url":"/pmba/licencas/Lora.txt","bytes":4563,"sha256":"948aed765160f7b974105606c21994715a171f89fca48e57bf1e0a23aca0bef1"},{"url":"/pmba/licencas/Manrope.txt","bytes":4386,"sha256":"638bcd49dc65d44e9b7c427147ace7929dce7f1b51ea36c841c00c1fd500df21"},{"url":"/pmba/licencas/three.txt","bytes":1081,"sha256":"8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc"},{"url":"/pmba/manifest.webmanifest","bytes":1178,"sha256":"02067dab47faa35d896f0e61eefea7c994ce9ca910dbc4449ab1869d1fa4c6ee"},{"url":"/pmba/marca.svg","bytes":345,"sha256":"d6ad950aefdf97d3b3af7cf61bd6ac6c69865cb69a0c28ed22bec3ad8ba57877"}]}
const ROOT=RELEASE.base||'/'
const PREFIX='pmba-do-rio-ao-mar:pacote:'+(ROOT==='/'?'':ROOT+':')
const CURRENT=PREFIX+RELEASE.build
const catalog=new Map(RELEASE.files.map(entry=>[entry.url,entry]))
const windows=async()=>(await self.clients.matchAll({type:'window',includeUncontrolled:true}))
  .filter(client=>client.url.startsWith(self.registration.scope))
const send=async message=>{
  for(const client of await windows())client.postMessage({...message,build:RELEASE.build})
}
const status=(ready,reason='')=>({ready,reason,build:RELEASE.build,bytes:RELEASE.bytes})
const failure=e=>e?.name==='QuotaExceededError'?'space':'network'
const valid=async(response,entry)=>{
  if(!response||response.status!==200||response.redirected)return false
  const mime=response.headers.get('Content-Type')||''
  if(entry.url.endsWith('.js')&&!/javascript|ecmascript/i.test(mime))return false
  if(entry.url.endsWith('.css')&&!mime.startsWith('text/css'))return false
  const data=await response.clone().arrayBuffer()
  if(data.byteLength!==entry.bytes)return false
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')===entry.sha256
}

async function download(entry){
  const abort=new AbortController()
  const timer=setTimeout(()=>abort.abort(),60000)
  try{
    // Os hashes do Vite permitem reaproveitar o download da primeira página.
    for(const cache of entry.url.startsWith(ROOT+'assets/')?['force-cache','reload']:['no-store']){
      // A raiz é canônica mesmo se a CDN redirecionar /index.html para /.
      const response=await fetch(entry.url===ROOT+'index.html'?ROOT:entry.url,{cache,signal:abort.signal,mode:'same-origin',redirect:'error'})
      if(await valid(response,entry))return response
    }
    throw Error('Incompatível '+entry.url)
  }finally{clearTimeout(timer)}
}

async function verify(cache){
  if(!cache)return false
  for(const entry of RELEASE.files){
    if(!await valid(await cache.match(entry.url),entry))return false
  }
  return true
}

async function populate(){
  const cache=await caches.open(CURRENT)
  let bytes=0
  for(const entry of RELEASE.files){
    const old=await cache.match(entry.url)
    if(!await valid(old,entry)){
      const response=await download(entry)
      await cache.put(entry.url,response)
    }
    bytes+=entry.bytes
    await send({type:'pmba:progress',done:bytes,bytes:RELEASE.bytes})
  }
  if(!await verify(cache))throw Error('Falha ao reler o pacote')
}
let task
function prepare(){
  if(!task)task=(async()=>{
    const existing=await caches.has(CURRENT)
    try{await populate()}
    catch(error){
      if(!existing)await caches.delete(CURRENT).catch(()=>{})
      throw error
    }
  })().finally(()=>{task=undefined})
  return task
}

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    try{
      await prepare()
    }catch(e){
      await send({type:'pmba:failure',reason:failure(e)})
      throw e
    }
    // Em uma atualização este worker permanece em espera.
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await self.clients.claim()
    await send({type:'pmba:active'})
  })())
})

// Somente arquivos da publicação. Uma rota desconhecida chega ao servidor
// sem fallback para HTML. A lista faz parte do próprio código do worker.
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||req.headers.has('Range'))return
  const url=new URL(req.url)
  if(url.origin!==location.origin)return
  const path=url.pathname===ROOT?ROOT+'index.html':url.pathname
  const entry=catalog.get(path)
  if(!entry)return
  event.respondWith((async()=>{
    const hit=await caches.match(path,{cacheName:CURRENT}).catch(()=>null)
    if(hit)return hit
    // Depois de remoção explícita ou descarte pelo navegador, deixa a rede
    // entregar um documento atual com seus próprios caminhos de conteúdo.
    if(path===ROOT+'index.html')return fetch(req,{cache:'no-store'})
    try{return await download(entry)}
    catch{
      return new Response('Este recurso precisa de conexão ou de uma atualização.',{
        status:503,headers:{'Content-Type':'text/plain;charset=utf-8','Cache-Control':'no-store'}
      })
    }
  })())
})

function ask(client,type,token){
  return new Promise(resolve=>{
    const channel=new MessageChannel()
    const end=value=>{clearTimeout(timer);channel.port1.close();resolve(value)}
    const timer=setTimeout(()=>end(null),6500)
    channel.port1.onmessage=event=>end(event.data)
    try{client.postMessage({type,token,target:RELEASE.build},[channel.port2])}
    catch{end(null)}
  })
}
const sameSet=async cohort=>{
  const latest=await windows()
  return latest.length===cohort.length&&latest.every(c=>cohort.some(k=>k.id===c.id))
}

// Nunca remover um pacote anterior antes de todos os clientes vivos já
// executarem a nova versão, inclusive abas restauradas ou em segundo plano.
async function prune(){
  const {registration:r}=self
  if(r.installing||r.waiting)return
  const clients=await windows()
  const pages=await Promise.all(clients.map(c=>ask(c,'pmba:inspect')))
  if(!clients.length||pages.some(page=>page?.build!==RELEASE.build))return
  const names=await caches.keys()
  if(!await sameSet(clients))return
  for(const name of names){
    if(r.installing||r.waiting)return
    if(name.startsWith(PREFIX)&&name!==CURRENT&&/^[0-9a-f]{16}$/.test(name.slice(PREFIX.length)))await caches.delete(name)
  }
}

let swapping=false
async function swap(){
  if(swapping||!self.registration.waiting)return
  swapping=true
  let committed=false
  const token=crypto.randomUUID()
  try{
    const cohort=await windows()
    if(!cohort.length)return
    const inspect=await Promise.all(cohort.map(client=>ask(client,'pmba:inspect')))
    if(inspect.some(page=>!page?.safe))return
    if(!await verify(await caches.open(CURRENT)))await prepare()
    const answers=await Promise.all(cohort.map(client=>ask(client,'pmba:reserve',token)))
    if(!answers.every(answer=>answer?.ok)||!await sameSet(cohort))return
    if(!self.registration.waiting)return
    await self.skipWaiting()
    committed=true
  }catch(e){await send({type:'pmba:failure',reason:failure(e)})}
  finally{
    if(!committed)await send({type:'pmba:cancel',token})
    swapping=false
  }
}

async function action(type,client){
  if(type==='pmba:build')return status(false)
  if(type==='pmba:remove'){
    const clients=await windows()
    if(task||self.registration.waiting||self.registration.installing)return status(false,'busy')
    if(clients.length!==1||clients[0].id!==client.id)return status(false,'windows')
    await caches.delete(CURRENT)
    return status(false,'removed')
  }
  if(type==='pmba:prepare')await prepare()
  const ready=await caches.has(CURRENT)&&await verify(await caches.open(CURRENT))
  return status(ready)
}
self.addEventListener('message',event=>{
  const client=event.source
  if(client?.type!=='window'||!client.url.startsWith(self.registration.scope))return
  const type=event.data?.type
  if(type==='pmba:swap')event.waitUntil(swap())
  if(type==='pmba:prune')event.waitUntil(prune().catch(()=>{}))
  if(['pmba:build','pmba:remove','pmba:prepare','pmba:verify'].includes(type)){
    event.waitUntil(action(type,client).catch(e=>status(false,failure(e))).then(reply=>{
      event.ports[0]?.postMessage(reply)
    }))
  }
})
