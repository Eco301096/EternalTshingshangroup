export class ApiError extends Error {
  constructor(status, code, message, retry) {
    super(message);
    Object.assign(this, { status, code, retry });
  }
}
export function requireThat(valid, status=400, code='INVALID_INPUT', message='Periksa teks dan pilihan analisis.', retry) {
  if (!valid) throw new ApiError(status, code, message, retry);
}
export const exact = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) &&
  Object.keys(o).length === keys.length && keys.every(k=>Object.hasOwn(o,k));
export const validText = s => typeof s==='string' && !/[\uD800-\uDFFF\x00-\x08\x0B\x0C\x0E-\x1F]/u.test(s);
export async function readJSON(message, max=32768) {
  const size=Number(message.headers.get('content-length') || '0');
  const check=n=>requireThat(n>=0 && n<=max,413,'BODY_LIMIT','Ukuran permintaan terlalu besar.');
  check(size);
  const reader=message.body?.getReader();
  requireThat(reader);
  const buffer=new Uint8Array(max);
  let n=0;
  try {
    while(true) {
      const {done,value}=await reader.read();
      if(done)break;
      check(n+value.byteLength);
      buffer.set(value,n);
      n+=value.byteLength;
    }
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,n)));
  } catch(err) {
    await reader.cancel().catch(()=>{});
    if (err instanceof ApiError) throw err;
    throw new ApiError(400,'INVALID_JSON','Bentuk data tidak sesuai.');
  }
}
export function validateRequest(data) {
  requireThat(exact(data,['version','requestId','direction','mode','script','sourceText','context','checkGrammar','allowExternalAI']));
  const {version,requestId,direction,mode,script,sourceText,context,checkGrammar,allowExternalAI}=data;
  requireThat(version===1 && typeof requestId==='string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId));
  requireThat(['zh-id','id-zh'].includes(direction) && ['word','sentence','paragraph'].includes(mode) &&
    ['Hans','Hant'].includes(script) && typeof checkGrammar==='boolean' && typeof allowExternalAI==='boolean');
  requireThat(validText(sourceText) && sourceText.trim() && validText(context) && (!context || allowExternalAI));
  requireThat([...sourceText].length+[...context].length<=1500,413,'TEXT_LIMIT','Maksimum 1.500 karakter termasuk konteks.');
  return data;
}
