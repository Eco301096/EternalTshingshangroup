import {ApiError,requireThat,readJSON,validateRequest,exact} from './protocol.mjs';
import {identities,hasKeys} from './identity.mjs';
import {dictionary} from './language.mjs';
import {prepare,provider} from './provider.mjs';

const routes=new Map([['/v1/guest-session','POST'],['/v1/quota','GET'],['/v1/analyze','POST']]);
const integer=(n,max)=>Number.isSafeInteger(+n)&&+n>0&&+n<=max ? +n : 0;
const allowedURL=url=>url.protocol==='https:' || (url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname));
function limits(env,user){
  return {
    personal:user?integer(env.USER_DAILY,50):integer(env.GUEST_DAILY,10),
    calls:integer(env.GLOBAL_DAILY,1000),input:integer(env.INPUT_DAILY,10000000),output:integer(env.OUTPUT_DAILY,10000000)
  };
}
export function createGateway({identity=identities(),request=fetch}={}) {
  return async function gateway(req,env) {
    const headers=new Headers({'Vary':'Origin','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});
    const send=(data,status=200)=>Response.json(data,{status,headers});
    try {
      const url=new URL(req.url), origin=req.headers.get('origin');
      requireThat(allowedURL(url) && origin && origin!=='null' && env.ALLOWED_ORIGINS.split(',').includes(origin) &&
        new URL(origin).origin===origin && allowedURL(new URL(origin)),403,'ORIGIN','Asal halaman tidak diizinkan.');
      headers.set('Access-Control-Allow-Origin',origin);
      headers.set('Access-Control-Expose-Headers','Retry-After, X-Quota-Remaining');
      const path=url.pathname, method=routes.get(path);
      requireThat(method && !url.search,404,'NOT_FOUND','Alamat tidak tersedia.');
      if(req.method==='OPTIONS'){
        requireThat(req.headers.get('access-control-request-method')===method,405,'METHOD','Metode tidak sesuai.');
        headers.set('Access-Control-Allow-Headers','Content-Type, Authorization, X-Guest-Ticket');
        headers.set('Access-Control-Allow-Methods',method);
        return new Response(null,{status:204,headers});
      }
      requireThat(req.method===method,405,'METHOD','Metode tidak sesuai.');
      let body;
      if(method==='POST'){
        requireThat(/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers.get('content-type')||''),
          415,'FORMAT','Gunakan JSON UTF-8.');
        body=await readJSON(req);
        if(path==='/v1/analyze')validateRequest(body);else requireThat(exact(body,[]));
      }
      const now=Date.now(),day=new Date(now).toISOString().slice(0,10);
      const reset=Date.parse(day+'T00:00:00Z')+86400000;
      const isGuestSession=path==='/v1/guest-session';
      const principal=await identity(req,env,day,origin,isGuestSession);
      const db=env.BUDGET.getByName(day);
      requireThat(await db.burst(principal.network,Math.floor(now/60000)),
        429,'NETWORK_LIMIT','Terlalu banyak permintaan. Tunggu sebentar.',60);
      if(isGuestSession)return send({ticket:principal.ticket,expiresAt:principal.expiresAt});
      const {key,user}=principal;
      const caps=limits(env,user);
      const enabled=hasKeys(env) && env.AI_ENABLED==='true' && env.ELIGIBILITY_CONFIRMED==='true' &&
        env.UNBILLED_TEST_PROJECT==='true' && !!env.GEMINI_API_KEY && /^gemini-[a-z0-9.-]{1,70}$/.test(env.GEMINI_MODEL) &&
        Object.values(caps).every(v=>v>0);
      if(path==='/v1/quota'){
        const q=await db.quota(key,caps);
        return send({limit:caps.personal,remaining:enabled?q.remaining:0,
          resetAt:new Date(reset).toISOString(),maxCharacters:1500,available:enabled});
      }
      const hit=dictionary(body);
      if(hit) {await db.hit();return send(hit);}
      requireThat(body.allowExternalAI,422,'LOCAL_MISS','Kamus lokal belum cukup untuk konteks ini.');
      requireThat(enabled,503,'AI_DISABLED','AI eksternal belum diaktifkan. Gunakan kamus lokal.');
      const prepared=prepare(body,env);
      const q=await db.quota(key,caps,body.requestId,prepared.input,prepared.output);
      requireThat(!q.duplicate,409,'DUPLICATE','Permintaan ini sudah digunakan.');
      requireThat(!q.blocked && Number.isInteger(q.remaining),429,'AI_QUOTA',
        'Kuota AI hari ini tidak mencukupi. Kamus lokal tetap tersedia.',Math.ceil((reset-now)/1000));
      headers.set('X-Quota-Remaining',String(q.remaining));
      return send(await provider(body,env,prepared.json,request,(a,b)=>db.settle(body.requestId,a,b)));
    }catch(e) {
      const err=e instanceof ApiError ? e : new ApiError(503,'SERVICE_UNAVAILABLE','Layanan uji sedang tidak tersedia.');
      if(err.retry)headers.set('Retry-After',String(err.retry));
      return send({version:1,error:{code:err.code,message:err.message,retryable:false}},err.status);
    }
  };
}
