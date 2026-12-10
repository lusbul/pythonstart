const base="https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
let engine;
self.onmessage=async ({data})=>{
 try {
  engine ??= (async()=>{importScripts(base+"pyodide.js");const py=await loadPyodide({indexURL:base});const res=await fetch("./engine.py");if(!res.ok)throw Error();py.runPython(await res.text());return py;})();
  const py=await engine;
  self.postMessage({ready:true});
  py.globals.set("payload",JSON.stringify(data));
  try{
    const val=py.runPython("p=json.loads(payload)\njson.dumps(evaluate(p['code'],p['tests'],p['stage']),ensure_ascii=False)");
    self.postMessage({result:JSON.parse(val)});
  }finally{py.globals.delete("payload");}

 }catch{engine=null;self.postMessage({failed:true});}
};
