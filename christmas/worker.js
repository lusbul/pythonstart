const SOURCES=['https://cdn.jsdelivr.net/pyodide/v0.27.7/full/','https://fastly.jsdelivr.net/pyodide/v0.27.7/full/','https://unpkg.com/pyodide@0.27.7/'];
let engine;
const setup=String.raw`
import ast, builtins, contextlib, io, json, random, types, difflib, sys
from collections import Counter

def classroom_run(source, scenario_json):
    scenario=json.loads(scenario_json)
    tree=ast.parse(source, filename="christmas.py")
    # Canonical statements ignore comments, formatting and quote choice.
    # One changed character on a line is not enough: rewrite a meaningful line
    # (two or more character edits) or add/remove a meaningful statement.
    same_hint=False
    def structural(t):
        return ast.dump(t,include_attributes=False)
    def canonical_lines(t):
        return [line.strip() for line in ast.unparse(t).splitlines()
                if len(line.strip())>1 and line.strip() not in ("pass", "...")]
    def at_most_one_edit(a,b):
        if a==b:
            return True
        if abs(len(a)-len(b))>1:
            return False
        if len(a)==len(b):
            return sum(x!=y for x,y in zip(a,b))<=1
        if len(a)>len(b):
            a,b=b,a
        i=next((k for k,(x,y) in enumerate(zip(a,b)) if x!=y),len(a))
        return a[i:]==b[i+1:]
    def changed_lines(before,after):
        if Counter(before)==Counter(after):
            return False
        for tag,i,j,k,l in difflib.SequenceMatcher(None,before,after,autojunk=False).get_opcodes():
            if tag=="equal":
                continue
            if j-i!=l-k:
                return True
            if any(not at_most_one_edit(x,y) for x,y in zip(before[i:j],after[k:l])):
                return True
        return False
    def raw_lines(text):
        return [line.strip() for line in text.splitlines()
                if line.strip() and not line.lstrip().startswith("#")]
    for ref in scenario.get("hint_refs",[])[:3]:
        try:
            if (not changed_lines(canonical_lines(ast.parse(ref)),canonical_lines(tree))
                    or not changed_lines(raw_lines(ref),raw_lines(source))):
                same_hint=True
        except (SyntaxError,ValueError,TypeError):
            pass
    fragment=scenario.get("hint_fragment","")
    if fragment:
        try:
            body=ast.parse(fragment).body
            if body and len(tree.body)>=len(body) and [structural(n) for n in tree.body[-len(body):]]==[structural(n) for n in body]:
                same_hint=True
        except (SyntaxError,ValueError,TypeError):
            pass
    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute) and node.attr.startswith("_"):
            raise ValueError("У цьому редакторі доступні лише звичайні навчальні атрибути.")
        if isinstance(node, ast.Name) and node.id.startswith("__"):
            raise ValueError("Службові імена в цьому редакторі недоступні.")
    fixed=scenario.get("wind")
    used=[]
    def randint(a,b):
        used.append([a,b])
        return max(a,min(b,fixed)) if fixed is not None else random.randint(a,b)
    random_view=types.SimpleNamespace(randint=randint,choice=random.choice)
    def guarded_import(name,globals=None,locals=None,fromlist=(),level=0):
        if not level and name=="random":
            return random_view
        raise ImportError("Для цієї вправи доступний імпорт random.")
    answers=iter(scenario.get("input", []))
    prompts=[]
    def classroom_input(prompt=""):
        prompts.append(str(prompt))
        try:
            answer=next(answers)
        except StopIteration:
            raise EOFError("Додайте ще одну відповідь у поле «Вхідні дані».")
        print(str(prompt)+answer)
        return answer
    safe_names=("print","range","len","str","int","float","bool","list","tuple","dict","set","min","max","sum","abs","round","enumerate","zip","sorted","reversed","ord","chr","any","all","isinstance","type","ValueError","IndexError","Exception")
    allowed={k:getattr(builtins,k) for k in safe_names}
    allowed.update(input=classroom_input,__import__=guarded_import)
    ns={"__builtins__":allowed,"__name__":"__main__"}
    class Console(io.StringIO):
        def write(self,s):
            if self.tell()+len(s)>12000:
                raise ValueError("Забагато виведення. Перевірте умову циклу.")
            return super().write(s)
    out=Console()
    error=""
    functions={}
    calls=set()
    def trace_calls(frame, event, arg):
        if event=="call" and frame.f_globals is ns and frame.f_code.co_name!="<module>":
            calls.add(frame.f_code.co_name)
    try:
        with contextlib.redirect_stdout(out):
            previous_profile=sys.getprofile()
            if scenario.get("track_calls"):
                sys.setprofile(trace_calls)
            try:
                exec(compile(tree,"christmas.py","exec"),ns,ns)
            finally:
                if scenario.get("track_calls"):
                    sys.setprofile(previous_profile)
        if scenario.get("function_tests") and callable(ns.get("after_wind")):
            functions["after_wind"]=[ns["after_wind"](6,2),ns["after_wind"](0,2)]
    except Exception as exc:
        error=type(exc).__name__ + ": " + str(exc)
    values={k:ns.get(k) for k in ("glow","tries","secret","clue","found") if isinstance(ns.get(k),(str,int,list))}
    return json.dumps(dict(output=out.getvalue(),error=error,values=values,functions=functions,prompts=prompts,randint=used,defs=[n.name for n in tree.body if isinstance(n,ast.FunctionDef)],hasfor=any(isinstance(n,ast.For) for n in ast.walk(tree)),haswhile=any(isinstance(n,ast.While) for n in ast.walk(tree)),same_hint=same_hint,calls=sorted(calls)),ensure_ascii=False,default=str)
`;
self.onmessage=async ({data})=>{
  try {
    engine ||= (async()=>{
      for(const base of SOURCES){
        try{importScripts(base+'pyodide.js');const py=await loadPyodide({indexURL:base});py.runPython(setup);return py;}catch{}
      }
      throw new Error('Не вдалося завантажити Python. Перевірте інтернет і спробуйте ще раз.');
    })();
    const py=await engine; self.postMessage({ready:true});
    const run=py.globals.get('classroom_run');
    try { self.postMessage({results:data.tests.map(t=>JSON.parse(run(data.code,JSON.stringify(t))))}); }
    finally {run.destroy();}
  } catch(e) {
    self.postMessage({error:String(e).split('\n').filter(Boolean).slice(-2).join(' ').slice(0,450)});
  }
};
