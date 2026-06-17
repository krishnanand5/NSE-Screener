const BETWEEN_RE = /^(\w+)\.between\(([^,]+),\s*([^)]+)\)$/;
const COMPARE_RE = /^(\w+)\s*(>=|<=|!=|==|>|<)\s*([\w.\-]+)$/;

function cast(val: string): number | boolean | string {
  const v = val.trim();
  if (v === "true") return true;
  if (v === "false") return false;
  const n = Number(v);
  if (!isNaN(n)) return n;
  return v;
}

export function evaluateRow(row: Record<string, any>, rules: string[]): { passed: boolean; failed: string[] } {
  const failed: string[] = [];
  for (const expr of rules) {
    if (!evalOne(row, expr)) failed.push(expr);
  }
  return { passed: failed.length === 0, failed };
}

function evalOne(row: Record<string, any>, expr: string): boolean {
  const bm = BETWEEN_RE.exec(expr);
  if (bm) {
    const [, col, loStr, hiStr] = bm;
    const lo = cast(loStr) as number;
    const hi = cast(hiStr) as number;
    const val = row[col];
    if (val === null || val === undefined) return false;
    return lo <= val && val <= hi;
  }

  const cm = COMPARE_RE.exec(expr);
  if (cm) {
    const [, col, op, rhs] = cm;
    const val = row[col];
    if (val === null || val === undefined) return false;
    let rhsVal: any = cast(rhs);
    if (typeof rhsVal === "string") {
      rhsVal = row[rhs];
      if (rhsVal === null || rhsVal === undefined) return false;
    }
    switch (op) {
      case ">": return val > rhsVal;
      case "<": return val < rhsVal;
      case ">=": return val >= rhsVal;
      case "<=": return val <= rhsVal;
      case "==": return val == rhsVal;
      case "!=": return val != rhsVal;
    }
  }

  throw new Error(`unrecognised rule expression: ${expr}`);
}
