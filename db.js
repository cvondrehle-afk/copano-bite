// ---- Small IndexedDB wrapper, shared by the page and the service worker ----
const DB=(()=>{let p=null;
 const open=()=>p||(p=new Promise((ok,no)=>{const r=indexedDB.open("copano-bite",1);
  r.onupgradeneeded=()=>{r.result.createObjectStore("catches",{keyPath:"id"});r.result.createObjectStore("kv")};
  r.onsuccess=()=>ok(r.result);r.onerror=()=>{p=null;no(r.error)}}));
 const run=async(store,mode,fn)=>{const db=await open();return new Promise((ok,no)=>{const t=db.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})};
 return {all:s=>run(s,"readonly",o=>o.getAll()),put:(s,v)=>run(s,"readwrite",o=>o.put(v)),del:(s,k)=>run(s,"readwrite",o=>o.delete(k)),
  like:p=>run("kv","readonly",o=>o.getAll(IDBKeyRange.bound(p,p+"\uffff"))),
  get:k=>run("kv","readonly",o=>o.get(k)),set:(k,v)=>run("kv","readwrite",o=>o.put(v,k))}})();
