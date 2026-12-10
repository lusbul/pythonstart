const base="https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
let ready;
self.onmessage=async({data})=>{
  try{
    if(!ready)ready=(async()=>{importScripts(base+"pyodide.js");return await loadPyodide({indexURL:base});})();
    const py=await ready;
    let vars=py.toPy({student_code:data.code,student_input:data.input==null?"":data.input+"\n"});
    try{
      const result=py.runPython(`
import io, sys, contextlib, tempfile, os
out=io.StringIO()
err=""
oldin, oldcwd = sys.stdin, os.getcwd()
try:
    with tempfile.TemporaryDirectory() as scratch:
        os.chdir(scratch)
        try:
            sys.stdin=io.StringIO(student_input)
            with contextlib.redirect_stdout(out):
                exec(compile(student_code, "task.py", "exec"), {"__name__":"__main__"})
        finally:
            os.chdir(oldcwd)
except Exception as e:
    err=type(e).__name__ + ": " + str(e)
finally:
    sys.stdin=oldin
[out.getvalue(), err]
`,{globals:vars});
      const [output,error]=result.toJs();result.destroy();self.postMessage({output,error});
    }finally{vars.destroy();}
  }catch(e){ready=null;self.postMessage({failed:true,error:String(e)});}
};
