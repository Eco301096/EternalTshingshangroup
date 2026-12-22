(function(){
'use strict';
if(window.TsingshanStorage) return;

const DB_NAME='tsingshan-learning-storage';
const DB_VERSION=1;
const STORE_NAME='snapshots';
const SCOPE_KEY='tsingshan_profile_scope_v1';
let scope='guest';
try{const saved=localStorage.getItem(SCOPE_KEY);if(saved&&/^user_[A-Za-z0-9_-]{1,128}$/.test(saved))scope=saved}catch{}
const physicalKey=key=>scope==='guest'?key:`tsingshan_account_${scope}_${key}`;
// Screens hold their own copy of a profile. Keep that copy separate from the
// latest snapshot received from other tabs/devices when recording an edit.
const views=new Map();
const peekLocal=key=>localStorage.getItem(physicalKey(key));
function getLocal(key){
 const value=peekLocal(key);
 if(scope!=='guest'&&TRACKED_KEYS.includes(key))views.set(key,value);
 return value;
}
function setLocal(key,value){
 const tracked=scope!=='guest'&&TRACKED_KEYS.includes(key);
 const before=peekLocal(key);
 let after=value;
 if(tracked&&views.has(key)&&views.get(key)!==before&&window.TsingshanSync){
   after=window.TsingshanSync.rebase(key,views.get(key),value,before);
 }
 localStorage.setItem(physicalKey(key),after);
 if(tracked){
   views.set(key,value);
   if(before!==after)window.TsingshanSync?.changed(key,before,after);
 }
}
function restoreLocal(key,value){localStorage.setItem(physicalKey(key),value)}
function switchScope(uid){if(uid&&!/^[A-Za-z0-9_-]{1,128}$/.test(uid))throw new Error('Identitas akun tidak valid.');const next=uid?'user_'+uid:'guest';if(next===scope)return false;localStorage.setItem(SCOPE_KEY,next);return true}
const TRACKED_KEYS=[
  'tsingshan_hsk36_official_v6',
  'tsingshan_vocab_hsk16_v2',
  'tsingshan_grammar_v1',
  'tsingshan_radical_v1'
];

function openDb(){
  return new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){resolve(null);return;}
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error||new Error('IndexedDB tidak dapat dibuka.'));
  });
}

async function getBackup(key){
  const db=await openDb();
  if(!db) return null;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE_NAME,'readonly');
    const req=tx.objectStore(STORE_NAME).get(key);
    req.onsuccess=()=>resolve(req.result??null);
    req.onerror=()=>reject(req.error);
    tx.oncomplete=()=>db.close();
  });
}

async function putBackup(key,value){
  const db=await openDb();
  if(!db) return false;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE_NAME,'readwrite');
    tx.objectStore(STORE_NAME).put(value,key);
    tx.oncomplete=()=>{db.close();resolve(true)};
    tx.onerror=()=>{const err=tx.error;db.close();reject(err)};
  });
}

async function removeBackup(key){
  const db=await openDb();
  if(!db) return false;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE_NAME,'readwrite');
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete=()=>{db.close();resolve(true)};
    tx.onerror=()=>{const err=tx.error;db.close();reject(err)};
  });
}

async function syncKey(key){
  try{
    key=physicalKey(key);
    const local=localStorage.getItem(key);
    if(local!==null){await putBackup(key,local);return 'backed-up';}
    const backup=await getBackup(key);
    if(backup!==null&&localStorage.getItem(key)===null){localStorage.setItem(key,backup);return 'restored';}
  }catch(err){console.warn('[storage] sync gagal:',key,err)}
  return 'none';
}

async function backupKey(key){
  try{
    key=physicalKey(key);
    const value=localStorage.getItem(key);
    if(value===null){await removeBackup(key);return false;}
    await putBackup(key,value);
    return true;
  }catch(err){console.warn('[storage] backup gagal:',key,err);return false}
}

async function setItem(key,value){
  setLocal(key,value);
  await backupKey(key);
}

async function removeItem(key){
  const before=peekLocal(key);
  localStorage.removeItem(physicalKey(key));
  views.delete(key);
  if(scope!=='guest'&&TRACKED_KEYS.includes(key)&&before!==null)
    window.TsingshanSync?.changed(key,before,null);
  await backupKey(key);
}

async function requestPersistence(){
  if(!navigator.storage?.persist) return false;
  try{return await navigator.storage.persist()}catch{return false}
}

async function persistenceStatus(){
  if(!navigator.storage?.persisted) return false;
  try{return await navigator.storage.persisted()}catch{return false}
}

async function estimate(){
  if(!navigator.storage?.estimate) return null;
  try{return await navigator.storage.estimate()}catch{return null}
}

const ready=Promise.all(TRACKED_KEYS.map(syncKey));
window.TsingshanStorage={TRACKED_KEYS,ready,syncKey,backupKey,setItem,removeItem,getLocal,peekLocal,setLocal,restoreLocal,switchScope,scope,requestPersistence,persistenceStatus,estimate};
})();
