/* Travel Manager – standalone runtime (GitHub Pages). Replaces the Claude page services:
   storage on this device (IndexedDB), file saving via the share sheet, and – if the user adds
   their own Anthropic API key – Claude for reading bills, hotel search, weather, concierge. */
(function(){
  'use strict';
  /* ---- IndexedDB key-value store ---- */
  let dbp=null;
  function idb(){return dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open('travelmanager',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))}
  window.idbGet=async k=>{const d=await idb();return new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})};
  window.idbSet=async(k,v)=>{const d=await idb();return new Promise((res,rej)=>{const tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)})};
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}

  /* ---- saving files: share sheet on phones, download elsewhere ---- */
  const dl={async save({filename,data}){
    const type=data.type||'application/octet-stream';
    let f=null;try{f=new File([data],filename,{type})}catch(e){}
    if(f&&navigator.canShare&&navigator.canShare({files:[f]})&&/iPhone|iPad|Android/i.test(navigator.userAgent)){
      try{await navigator.share({files:[f]});return}catch(e){if(e&&e.name==='AbortError'){const x=new Error('cancelled');x.code='declined';throw x}}}
    const u=URL.createObjectURL(data);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),60000)}};

  /* ---- Claude through the user's own API key (optional) ---- */
  const KEY='travelexp.apikey';
  const getKey=()=>{try{return localStorage.getItem(KEY)||''}catch(e){return''}};
  window.tmKey={get:getKey,set:v=>{try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY)}catch(e){}}};
  const b64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(b)});
  async function img(blob){
    if(/^image\/(jpeg|png|gif|webp)$/.test(blob.type)&&blob.size<3.5e6)return{t:blob.type,d:await b64(blob)};
    const bm=await createImageBitmap(blob);const k=Math.min(1,2000/Math.max(bm.width,bm.height));
    const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
    const bb=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));return{t:'image/jpeg',d:await b64(bb)}}
  function err(code,msg){const e=new Error(msg||code);e.code=code;return e}
  async function call(input,opts){
    opts=opts||{};const key=getKey();if(!key)throw err('not_granted','Add your Claude API key in Smart features');
    if(!navigator.onLine)throw err('offline','No internet');
    const msgs=(typeof input==='string'?[{role:'user',content:input}]:input).map(m=>({role:m.role,content:m.content}));
    if(opts.images&&opts.images.length){const last=msgs[msgs.length-1];const parts=[];
      for(const im of opts.images){const x=await img(im);parts.push({type:'image',source:{type:'base64',media_type:x.t,data:x.d}})}
      parts.push({type:'text',text:String(last.content)});last.content=parts}
    const body={model:opts.model||(opts.modelTier==='quick'?'claude-haiku-5-5':'claude-sonnet-5-5'),max_tokens:4096,messages:msgs};
    if(opts.webSearch)body.tools=[{type:'web_search_20250305',name:'web_search',max_uses:5}];
    let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:opts.signal,
      headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(body)})}
    catch(e){throw err('offline','Could not reach Claude')}
    if(!r.ok){let m='';try{m=(await r.json()).error.message}catch(e){}
      throw err(r.status===429||r.status===529?'rate_limited':r.status===401||r.status===403?'not_granted':'error',m||('Error '+r.status))}
    const j=await r.json();let text='';const src=[],seen=new Set();
    const add=(u,t)=>{if(u&&/^https:\/\//.test(u)&&!seen.has(u)){seen.add(u);src.push({url:u,title:t||''})}};
    for(const b of j.content||[]){
      if(b.type==='text'){text+=b.text;(b.citations||[]).forEach(c=>add(c.url,c.title))}
      if(b.type==='web_search_tool_result'&&Array.isArray(b.content))b.content.forEach(c=>add(c.url,c.title))}
    if(opts.onText){try{opts.onText({text,delta:text})}catch(e){}}
    return{text,truncated:j.stop_reason==='max_tokens',sources:src}}
  function parseJson(t){t=String(t||'').replace(/```(?:json)?/gi,'');
    const a=t.indexOf('{'),b=t.indexOf('['),s=(a<0)?b:(b<0)?a:Math.min(a,b);if(s<0)throw err('error','No JSON');
    const e=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));return JSON.parse(t.slice(s,e+1))}
  const sample=(i,o)=>call(i,o);
  sample.json=async(i,o)=>{const add='\n\nReply with the JSON only, no other text.';
    const inp=typeof i==='string'?i+add:i.map((m,k)=>k===i.length-1?{...m,content:m.content+add}:m);
    return parseJson((await call(inp,o)).text)};
  sample.limits=async()=>({images:{maxCount:4},webSearch:true});

  window.claude={use:async n=>{
    if(n==='downloads')return dl;
    if(n==='sample')return getKey()?sample:null;
    return null}};
})();
