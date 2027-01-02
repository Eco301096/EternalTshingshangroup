// All participants in one UTC day's fixed budget must be serialized together.
// Only ephemeral HMAC subject IDs, random request IDs and counters enter storage.
export function budgetStore(storage) {
  const query=(q,...args)=>storage.sql.exec(q,...args);
  query('CREATE TABLE IF NOT EXISTS bursts (network TEXT PRIMARY KEY, minute INTEGER, n INTEGER)');
  query('CREATE TABLE IF NOT EXISTS calls (request TEXT PRIMARY KEY, subject TEXT, input INTEGER, output INTEGER, settled INTEGER DEFAULT 0)');
  query('CREATE INDEX IF NOT EXISTS owner ON calls(subject)');
  query('CREATE TABLE IF NOT EXISTS aggregate (k INTEGER PRIMARY KEY, calls INTEGER, input INTEGER, output INTEGER, hits INTEGER)');
  query('INSERT OR IGNORE INTO aggregate VALUES(1,0,0,0,0)');
  return {
    burst(network,minute) {
      return storage.transactionSync(()=>{
        const row=query('SELECT minute,n FROM bursts WHERE network=?',network).toArray()[0];
        if(row?.minute===minute && row.n>=60)return false;
        query('INSERT OR REPLACE INTO bursts VALUES(?,?,?)',network,minute,row?.minute===minute?row.n+1:1);
        return true;
      });
    },
    hit(){query('UPDATE aggregate SET hits=hits+1 WHERE k=1');},
    quota(subject,limits,request=null,input=0,output=0) {
      return storage.transactionSync(()=>{
        if(request && query('SELECT 1 FROM calls WHERE request=?',request).toArray().length)return {duplicate:true};
        const count=query('SELECT COUNT(*) n FROM calls WHERE subject=?',subject).one().n;
        const totals=query('SELECT calls,input,output FROM aggregate WHERE k=1').one();
        const remaining=Math.max(0, Math.min(limits.personal-count, limits.calls-totals.calls));
        if(!remaining || totals.input+input>limits.input || totals.output+output>limits.output ||
          totals.input>=limits.input || totals.output>=limits.output) return {remaining:0,blocked:true};
        if(!request)return {remaining};
        query('INSERT INTO calls(request,subject,input,output) VALUES(?,?,?,?)',request,subject,input,output);
        query('UPDATE aggregate SET calls=calls+1,input=input+?,output=output+? WHERE k=1',input,output);
        return {remaining:remaining-1};
      });
    },
    settle(request,input,output) {
      return storage.transactionSync(()=>{
        const old=query('SELECT input,output FROM calls WHERE request=? AND settled=0',request).toArray()[0];
        if(!old || ![input,output].every(x=>Number.isSafeInteger(x)&&x>=0))return false;
        query('UPDATE aggregate SET input=input-?+?,output=output-?+? WHERE k=1',old.input,input,old.output,output);
        query('UPDATE calls SET input=?,output=?,settled=1 WHERE request=?',input,output,request);
        return true;
      });
    }
  };
}
