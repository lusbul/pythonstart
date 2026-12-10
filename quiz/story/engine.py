import ast, io, json, math, copy, contextlib, re

_ALLOWED = set("""
Module Assign AugAssign Expr Name Load Store Constant Call Attribute keyword
Add Sub Mult Div FloorDiv Mod UnaryOp USub UAdd Not BinOp Compare Eq NotEq Lt
LtE Gt GtE In NotIn BoolOp And Or If For While Break Continue Pass Return
FunctionDef arguments arg Subscript Slice List Tuple Dict Set With withitem
Import alias JoinedStr FormattedValue IfExp
""".split())
_METHODS = set("strip capitalize title upper lower append remove join read readline ceil floor sqrt split replace".split())
_BUILTINS = {"int":int,"float":float,"str":str,"len":len,"range":range,
             "sum":sum,"min":min,"max":max,"round":round,"abs":abs,
             "print":print,"list":list,"bool":bool,"enumerate":enumerate}

def evaluate(code, tests, stage):
    if len(code)>3000:
        return {"ok":False,"message":"Залиш у редакторі лише короткий код цієї ситуації."}
    try:
        tree=ast.parse(code)
        nodes=list(ast.walk(tree))
        if len(nodes)>180:
            raise ValueError("Скороти код.")
        for n in nodes:
            if type(n).__name__ not in _ALLOWED:
                raise ValueError("У цьому завданні використовуй прості команди з підказки.")
            if isinstance(n,ast.Name) and n.id.startswith("__"):
                raise ValueError("Це ім’я тут не підтримується.")
            if isinstance(n,ast.Attribute) and n.attr not in _METHODS:
                raise ValueError("Цей метод недоступний у тренажері.")
            if isinstance(n,ast.Import) and any(x.name!="math" for x in n.names):
                raise ValueError("У вправі можна імпортувати тільки math.")
        validators={1:lambda: any(isinstance(x,ast.Name) and isinstance(x.ctx,ast.Store) and x.id=="pilot_1" for x in nodes),
                    2:lambda: any(isinstance(x,ast.Call) and isinstance(x.func,ast.Name) and x.func.id=="input" for x in nodes),
                    6:lambda:any(isinstance(x,(ast.For,ast.While)) for x in nodes),
                    9:lambda:any(isinstance(x,ast.Return) for x in nodes),
                    10:lambda:any(isinstance(x,ast.Call) and isinstance(x.func,ast.Name) and x.func.id=="open" for x in nodes),
                    12:lambda:any(isinstance(x,ast.FunctionDef) for x in nodes) and any(isinstance(x,(ast.For,ast.While)) for x in nodes)}
        if stage in validators and not validators[stage]():
            return {"ok":False,"message":"Скористайся командою або конструкцією з умови, а не готовою відповіддю."}
        compiled=compile(tree,"вправа.py","exec")
        first=""
        for j,test in enumerate(tests):
            setup,expected,*rest=test
            answers=iter(rest[0] if rest else [])
            files=rest[1] if len(rest)>1 else {}
            def local_open(name,mode="r",encoding="utf-8"):
                if mode not in ("r","rt") or name not in files:
                    raise ValueError("Для цієї вправи доступний лише навчальний файл log.txt для читання.")
                return io.StringIO(files[name])
            def import_math(name,*args,**kwargs):
                if name=="math": return math
                raise ImportError("Доступний лише модуль math.")
            out=io.StringIO()
            safe=dict(_BUILTINS,input=lambda prompt="": next(answers),open=local_open,__import__=import_math)
            scope={"__builtins__":safe,**copy.deepcopy(setup)}
            with contextlib.redirect_stdout(out):
                exec(compiled,scope)
            actual=out.getvalue().rstrip("\n")
            if j==0: first=actual
            if actual!=expected:
                return {"ok":False,"message":"Результат ще не збігається. Перевір умову й запусти знову." if j==0 else "З першим прикладом працює, але інші вхідні дані ще дають неправильний результат.","output":first[:600],"expected":expected if j==0 else None}
        return {"ok":True,"output":first,"checked":len(tests)}
    except SyntaxError as e:
        return {"ok":False,"message":f"Рядок {e.lineno}: помилка запису Python. Перевір назви, відступи, лапки й двокрапки."}
    except (TypeError,ValueError,NameError,AttributeError,ImportError,StopIteration,IndexError,KeyError,ZeroDivisionError) as e:
        msgs={"TypeError":"Типи значень не підходять для цієї дії.","NameError":"Перевір назви змінних: одна з них не визначена.","StopIteration":"Програма просить більше значень, ніж є у вхідних даних.","AttributeError":"Перевір, чи існує цей метод для твого значення."}
        return {"ok":False,"message":msgs.get(type(e).__name__,"Не вдалося виконати код. Перевір умову та підказку.")}
