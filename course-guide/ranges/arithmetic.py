"""Exact independent oracle for varying one operand in the guide's arithmetic examples."""
import ast
from fractions import Fraction
import json
import re
import sys

def exact(text):
    def visit(node):
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return Fraction(ast.get_source_segment(text, node))
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
            x = visit(node.operand)
            return -x if isinstance(node.op, ast.USub) else x
        if isinstance(node, ast.BinOp):
            a, b = visit(node.left), visit(node.right)
            if isinstance(node.op, ast.Add): return a + b
            if isinstance(node.op, ast.Sub): return a - b
            if isinstance(node.op, ast.Mult): return a * b
            if isinstance(node.op, ast.Div): return a / b
            if isinstance(node.op, ast.Pow) and b.denominator == 1 and abs(b) <= 128:
                if a == 0 and b == 0: raise ValueError()
                return a ** int(b)
        raise ValueError()
    return visit(ast.parse(text, mode="eval").body)

out = {}
for key, code in json.load(sys.stdin).items():
    match = re.fullmatch(r"R`([0-9+\-*/^().\s]+)`", code.strip())
    if not match: continue
    expr = match[1].strip()
    token = re.search(r"\d+(?:\.\d+)?", expr)
    if not token: continue
    values = ["0","1","5","10","20","100"] if key[:2] == "01" else ["0","1","2","7","12","100","1000"]
    if key[:2] >= "03": values += ["-3","1/2"]
    cases = []
    for value in values:
        changed = expr[:token.start()] + "(" + value + ")" + expr[token.end():]
        try:
            expected = exact(changed.replace("^","**"))
        except (SyntaxError, ValueError, ZeroDivisionError, OverflowError):
            continue
        cases.append(dict(value=value,expr=changed,expected=str(expected)))
    if cases: out[key] = dict(original=token[0], cases=cases)
json.dump(out, sys.stdout)
