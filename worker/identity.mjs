import { decodeProtectedHeader, importX509, jwtVerify, SignJWT, base64url } from 'jose';
import { requireThat, readJSON, ApiError } from './protocol.mjs';

const certsURL='https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const encoder=new TextEncoder();
const denied=()=>new ApiError(401,'AUTH_INVALID','Sesi tidak valid atau kedaluwarsa. Silakan masuk kembali.');
const loopback=url=>['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname);
const secret=s=>typeof s==='string' && encoder.encode(s).length>=32;
export const hasKeys=env=>secret(env.TICKET_SECRET) && secret(env.QUOTA_SECRET) && env.TICKET_SECRET!==env.QUOTA_SECRET;

// Only public certificates are cached. Never store a user token, identity, or pending fetch.
export function firebaseVerifier(request=fetch, importKey=importX509) {
  let keys={}, until=0, retryAt=0;
  return async (token,project)=>{
    try {
      if (!project || project==='tsingshan-mandarin' || !/^[a-z][a-z0-9-]{4,29}$/.test(project)) throw denied();
      const head=decodeProtectedHeader(token);
      if(head.alg!=='RS256'||typeof head.kid!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(head.kid)||
        Object.keys(head).some(k=>!['alg','kid','typ'].includes(k))||(head.typ && head.typ!=='JWT'))throw denied();
      const now=Date.now();
      if(now>=until||!Object.hasOwn(keys,head.kid)) {
        if(now<retryAt)throw denied();
        retryAt=now+10000;
        const res=await request(certsURL,{redirect:'error',signal:AbortSignal.timeout(4000)});
        if(!res.ok)throw denied();
        const result=await readJSON(res,65536);
        if(!result || typeof result!=='object'||Array.isArray(result))throw denied();
        const age=Number(res.headers.get('age')||0);
        const ttl=Number(/max-age=(\d+)/i.exec(res.headers.get('cache-control')||'')?.[1]||0);
        keys=result;
        until=now+Math.max(0,Math.min(ttl-age,86400))*1000;
      }
      if(!Object.hasOwn(keys,head.kid)||typeof keys[head.kid]!=='string')throw denied();
      const key=await importKey(keys[head.kid],'RS256');
      const {payload:p}=await jwtVerify(token,key,{
        algorithms:['RS256'],audience:project,issuer:'https://securetoken.google.com/'+project,
        requiredClaims:['sub','exp','auth_time','iat']
      });
      const t=Math.floor(Date.now()/1000);
      if (p.aud!==project || typeof p.sub!=='string'|| !p.sub.trim() || p.sub.length>128 ||
          p.firebase?.sign_in_provider!=='google.com'|| (p.user_id!==undefined && p.user_id!==p.sub) ||
          ![p.iat,p.exp,p.auth_time].every(v=>Number.isSafeInteger(v)&&v>0) ||
          p.iat>t || p.auth_time>p.iat || p.exp<=t || p.exp<=p.iat) throw denied();
      return p.sub;
    } catch {throw denied();}
  };
}

export function identities(verify=firebaseVerifier()) {
  // A volatile local-only pair lets developers exercise offline requests without provisioning secrets.
  let local;
  return async (req,env,day,origin,issue)=>{
    const auth=req.headers.get('authorization'), guest=req.headers.get('x-guest-ticket');
    let keys=env;
    if(!hasKeys(env) && env.AI_ENABLED==='false' && loopback(req.url) && loopback(origin)) {
      keys=local??={TICKET_SECRET:crypto.randomUUID(),QUOTA_SECRET:crypto.randomUUID()};
    }
    requireThat(hasKeys(keys),503,'KEYS_MISSING','Layanan uji belum dikonfigurasi.');
    const signing=encoder.encode(keys.TICKET_SECRET);
    const hmacKey=await crypto.subtle.importKey('raw',encoder.encode(keys.QUOTA_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const id=async s=>base64url.encode(new Uint8Array(await crypto.subtle.sign('HMAC',hmacKey,encoder.encode(day+'|'+s))));
    const network=await id('network|'+(req.headers.get('cf-connecting-ip')||'local'));
    const audience='tsingshan-mandarin-uji|'+origin;
    if(issue) {
      if(auth!==null||guest!==null)throw denied();
      const sec=Math.floor(Date.now()/1000);
      const exp=Math.min(sec+1800,Date.parse(day+'T00:00:00Z')/1000+86400);
      const ticket=await new SignJWT({}).setProtectedHeader({alg:'HS256',typ:'JWT'}).setIssuer('guest-session')
        .setAudience(audience).setSubject(network).setIssuedAt(sec).setExpirationTime(exp).sign(signing);
      return {network,ticket,expiresAt:new Date(exp*1000).toISOString()};
    }
    if((auth===null)===(guest===null))throw denied();
    if(auth!==null){
      if(auth.length>8192||!/^Bearer [\w.-]+$/.test(auth))throw denied();
      const uid=await verify(auth.slice(7),env.FIREBASE_PROJECT_ID);
      return {key:await id('user|'+uid),network,user:true};
    }
    try{
      if(guest.length>1024)throw denied();
      const {payload}=await jwtVerify(guest,signing,{algorithms:['HS256'],issuer:'guest-session',
        audience,requiredClaims:['sub','exp','iat'],maxTokenAge:'30m'});
      if(payload.sub!==network)throw denied();
      return {key:await id('guest|'+network),network,user:false};
    }catch{throw denied();}
  };
}
