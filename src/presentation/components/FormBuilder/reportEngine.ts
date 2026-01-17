// @ts-nocheck
// reportEngine.ts
type Section = {
  id: string;
  title: string;
  questions: { id: string; questionNumber: number; key?: string; label?: string }[];
  subSections?: Section[];
};

type Variable = {
  id: string;
  type: 'standard' | 'calculated' | 'function';
  name: string;
  value: string; // expression or literal
};

type DataDisplayConfig = {
  format: 'table' | 'shortText' | 'longText' | 'graph';
  graphType?: 'bar' | 'line' | 'pie' | 'scatter';
};

type DisplayedData = {
  id: string;
  name: string;
  reference: string; // variable or expression
  displayConfig: DataDisplayConfig;
};

export type ReportConfig = {
  variables?: Variable[];
  displayedData?: DisplayedData[];
  // ... autres champs non utilisés par le moteur
};

type EngineResult = {
  variables: Record<string, number | string | any>;
  displayedData: Record<string, any>;
  errors: string[];
};

/**
 * answers: mapping question reference -> value.
 * - keys can be question ids OR the Q<number> notation (ex: 'Q1' or 'question-abc')
 * - values: number | string | array
 */
export function ReportEngine(
  sections: Section[],
  reportConfig: ReportConfig,
  answers: Record<string, any>
): EngineResult {
  const errors: string[] = [];
  const variablesMap: Record<string, Variable> = {};
  const variablesResult: Record<string, any> = {};
  const displayedResult: Record<string, any> = {};

  // helper: flatten sections -> questions map (by questionNumber and by id)
  const allQuestions = sectionsFlatQuestions(sections);

  // build quick lookup for Qn (questionNumber) -> question id
  const qNumberToId: Record<string, string> = {};
  for (const q of allQuestions) {
    qNumberToId[`Q${q.questionNumber}`] = q.id;
  }

  // register variables
  (reportConfig.variables || []).forEach((v) => (variablesMap[v.name] = v));

  // helper to get value for ${Qn} or ${<questionId>}
  function resolveQuestionToken(token: string): any {
    // token e.g. Q1 or questionId or maybe keys in answers
    if (token.startsWith('Q')) {
      const id = qNumberToId[token];
      if (!id) {
        errors.push(`Question token ${token} introuvable.`);
        return undefined;
      }
      return answers[id] ?? answers[token] ?? undefined;
    }
    // fallback: direct answer key
    return answers[token];
  }

  // resolve ${sectionN} -> returns array of numeric values for that section
  function resolveSectionToken(token: string): any {
    // token like section1 (we'll accept both section1 or section-<id>)
    const m = token.match(/^section(\d+)$/i);
    if (m) {
      const idx = Number(m[1]) - 1;
      const sec = sections[idx];
      if (!sec) {
        errors.push(`Section ${token} introuvable.`);
        return [];
      }
      // collect numeric answers from that section (flat)
      const qs = sectionsFlatQuestions([sec]);
      return qs.map((q) => {
        const val = answers[q.id] ?? answers[`Q${q.questionNumber}`] ?? answers[q.key || ''];
        return tryParseNumber(val);
      }).filter((v) => v !== null);
    }

    // if token is an id
    const secById = findSectionById(sections, token);
    if (secById) {
      const qs = sectionsFlatQuestions([secById]);
      return qs.map((q) => tryParseNumber(answers[q.id] ?? answers[`Q${q.questionNumber}`] ?? answers[q.key || '']))
        .filter((v) => v !== null);
    }

    errors.push(`Impossible de résoudre le token section: ${token}`);
    return [];
  }

  // utility: try convert to number or null
  function tryParseNumber(v: any): number | null {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return v;
    if (Array.isArray(v)) return null;
    const n = Number(String(v).replace(/\s+/g, ''));
    return isNaN(n) ? null : n;
  }

  // Evaluate an expression string.
  // Supported:
  // - tokens ${Q1}, ${Q2}, ${section1}, ${varName}
  // - functions: sum(...), average(...), max(...), min(...), count(...), if(cond, a, b), concat(...), round(val, digits)
  // - basic arithmetic using + - * / and parentheses
  function evaluateExpression(exprRaw: string): any {
    if (exprRaw == null) return undefined;
    let expr = String(exprRaw).trim();

    // Replace ${...} tokens first
    expr = expr.replace(/\$\{\s*([^\}]+)\s*\}/g, (_m, token) => {
      token = token.trim();
      // section?
      if (/^section/i.test(token)) {
        const arr = resolveSectionToken(token.toLowerCase());
        // return JSON placeholder; functions will accept arrays via special handling
        return JSON.stringify({ __SECTION__: arr });
      }
      // Qn or question id or variable
      if (/^Q\d+$/i.test(token) || /^[\w\-]+$/i.test(token)) {
        // try variables by name first
        if (variablesMap[token]) {
          // variable might not be evaluated yet -> evaluate lazily
          const v = variablesResult[token];
          if (v !== undefined) return JSON.stringify({ __VAR__: v });
          // if not evaluated yet, evaluate now
          const vDef = variablesMap[token];
          if (vDef) {
            const ev = evaluateExpression(vDef.value);
            variablesResult[token] = ev;
            return JSON.stringify({ __VAR__: ev });
          }
        }
        // else it's a question
        const qv = resolveQuestionToken(token);
        // if it's an array (e.g. multiselect), return JSON
        return JSON.stringify({ __Q__: qv });
      }
      // fallback: return as-is
      return token;
    });

    // Function evaluator that handles sum(...), average(...), etc, recursively.
    const fnHandlers: Record<string, (...args: any[]) => any> = {
      sum: (...args: any[]) => {
        const flat = flattenArgs(args);
        const nums = flat.map((x) => tryParseNumber(x)).filter((n) => n !== null) as number[];
        return nums.reduce((a, b) => a + b, 0);
      },
      average: (...args: any[]) => {
        const flat = flattenArgs(args).map((x) => tryParseNumber(x)).filter((n) => n !== null) as number[];
        if (flat.length === 0) return 0;
        return flat.reduce((a, b) => a + b, 0) / flat.length;
      },
      max: (...args: any[]) => {
        const flat = flattenArgs(args).map((x) => tryParseNumber(x)).filter((n) => n !== null) as number[];
        return flat.length ? Math.max(...flat) : null;
      },
      min: (...args: any[]) => {
        const flat = flattenArgs(args).map((x) => tryParseNumber(x)).filter((n) => n !== null) as number[];
        return flat.length ? Math.min(...flat) : null;
      },
      count: (...args: any[]) => {
        const flat = flattenArgs(args);
        return flat.filter((x) => x !== null && x !== undefined && x !== '').length;
      },
      concat: (...args: any[]) => {
        return flattenArgs(args).map((x) => (x === null || x === undefined ? '' : String(x))).join('');
      },
      round: (v: any, digits = 0) => {
        const n = tryParseNumber(v);
        if (n === null) return null;
        const p = Math.pow(10, Number(digits) || 0);
        return Math.round(n * p) / p;
      },
      if: (cond: any, a: any, b: any) => {
        try {
          const c = evaluateCondition(String(cond));
          return c ? a : b;
        } catch (e) {
          return b;
        }
      },
      // simple countif: (arrayOrList, conditionString e.g. ">10")
      countif: (collection: any, condStr: string) => {
        const flat = flattenArgs([collection]).map((x) => tryParseNumber(x)).filter((n) => n !== null) as number[];
        if (!condStr) return flat.length;
        return flat.filter((n) => evaluateSimpleCondition(n, condStr)).length;
      },
      sumif: (collection: any, condStr: string) => {
        const flat = flattenArgs([collection]).map((x) => tryParseNumber(x)).filter((n) => n !== null) as number[];
        if (!condStr) return flat.reduce((a, b) => a + b, 0);
        return flat.filter((n) => evaluateSimpleCondition(n, condStr)).reduce((a, b) => a + b, 0);
      },
      stdev: (...args: any[]) => {
        const arr = flattenArgs(args).map((x) => tryParseNumber(x)).filter((n) => n !== null) as number[];
        if (arr.length === 0) return 0;
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        const variance = arr.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / arr.length;
        return Math.sqrt(variance);
      },
      variance: (...args: any[]) => {
        const arr = flattenArgs(args).map((x) => tryParseNumber(x)).filter((n) => n !== null) as number[];
        if (arr.length === 0) return 0;
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        return arr.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / arr.length;
      },
      median: (...args: any[]) => {
        const arr = flattenArgs(args).map((x) => tryParseNumber(x)).filter((n) => n !== null) as number[];
        if (!arr.length) return 0;
        arr.sort((a, b) => a - b);
        const mid = Math.floor(arr.length / 2);
        return arr.length % 2 === 0 ? (arr[mid - 1] + arr[mid]) / 2 : arr[mid];
      },
    };

    // recursive function call parsing: find innermost function call name(args)
    function evalFunctions(s: string): any {
      // base: if s is a JSON placeholder from earlier (like {"__SECTION__": [...]})
      try {
        const p = JSON.parse(s);
        if (p && typeof p === 'object' && ('__SECTION__' in p || '__VAR__' in p || '__Q__' in p)) {
          if ('__SECTION__' in p) return p.__SECTION__;
          if ('__VAR__' in p) return p.__VAR__;
          if ('__Q__' in p) return p.__Q__;
        }
      } catch (_) {
        // not JSON
      }

      // if plain number or string literal
      if (/^\d+(\.\d+)?$/.test(s.trim())) return Number(s.trim());
      // if string wrapped in quotes
      const quoted = s.trim().match(/^["'`](.*)["'`]$/);
      if (quoted) return quoted[1];

      // handle parentheses grouping (no function name) - evaluate arithmetic inside
      if (s.includes('(')) {
        // find innermost parentheses and evaluate
        const innermost = s.match(/\([^()]*\)/);
        if (innermost) {
          const inner = innermost[0].slice(1, -1);
          const val = evalFunctions(inner);
          const replaced = s.replace(innermost[0], JSON.stringify(val));
          return evalFunctions(replaced);
        }
      }

      // detect function call like name(arg1, arg2, ...)
      const fnCall = s.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*\((.*)\)$/s);
      if (fnCall) {
        const name = fnCall[1];
        const argsRaw = fnCall[2];
        const args = splitArgs(argsRaw).map((a) => {
          const trimmed = a.trim();
          // if it's a JSON placeholder
          try {
            const p = JSON.parse(trimmed);
            if (p && typeof p === 'object' && ('__SECTION__' in p || '__VAR__' in p || '__Q__' in p)) {
              if ('__SECTION__' in p) return p.__SECTION__;
              if ('__VAR__' in p) return p.__VAR__;
              if ('__Q__' in p) return p.__Q__;
            }
          } catch (_){ }
          // If it looks like a nested function, evaluate recursively
          if (/^[a-zA-Z_][a-zA-Z0-9_]*\s*\(.*\)$/.test(trimmed)) {
            return evalFunctions(trimmed);
          }
          // numeric?
          if (/^\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
          // quoted string
          const q = trimmed.match(/^["'`](.*)["'`]$/);
          if (q) return q[1];
          // may be a bare token (like variable name) -> try parse as JSON placeholder or answers
          try {
            const p = JSON.parse(trimmed);
            if (p && typeof p === 'object') return p;
          } catch (_) {}
          // fallback: return as string
          return trimmed;
        });

        const handler = fnHandlers[name.toLowerCase()];
        if (!handler) {
          errors.push(`Fonction inconnue: ${name}`);
          return null;
        }
        try {
          return handler(...args);
        } catch (err) {
          errors.push(`Erreur fonction ${name}: ${(err as Error).message}`);
          return null;
        }
      }

      // finally: try arithmetic evaluation (safe)
      try {
        return safeEvalArithmetic(s);
      } catch (err) {
        errors.push(`Impossible d'évaluer l'expression: "${s}" - ${(err as Error).message}`);
        return null;
      }
    }

    // Start evaluating. If expression contains commas at top-level (list), return array of eval of each element
    if (/,/.test(expr) && !/^[a-zA-Z_][a-zA-Z0-9_]*\s*\(.*\)$/.test(expr)) {
      // split top-level commas
      const parts = splitArgs(expr);
      return parts.map((p) => evalFunctions(p));
    }

    return evalFunctions(expr);
  }

  // Evaluate variables in order (naive: iterate until stable or max loops)
  const vars = Object.values(variablesMap);
  const maxLoops = vars.length * 3 + 5;
  let loop = 0;
  while (loop < maxLoops) {
    let changed = false;
    for (const v of vars) {
      if (variablesResult[v.name] !== undefined) continue;
      try {
        const val = v.type === 'standard' ? (isNumericString(v.value) ? Number(v.value) : v.value) : evaluateExpression(v.value);
        variablesResult[v.name] = val;
        changed = true;
      } catch (e) {
        errors.push(`Erreur variable ${v.name}: ${(e as Error).message}`);
      }
    }
    if (!changed) break;
    loop++;
  }

  // Evaluate displayedData
  for (const d of reportConfig.displayedData || []) {
    try {
      // First attempt: if reference equals an existing variable name -> return that
      if (d.reference in variablesResult) {
        displayedResult[d.id] = variablesResult[d.reference];
      } else {
        displayedResult[d.id] = evaluateExpression(d.reference);
      }
    } catch (e) {
      errors.push(`Erreur displayedData ${d.name}: ${(e as Error).message}`);
      displayedResult[d.id] = null;
    }
  }

  return { variables: variablesResult, displayedData: displayedResult, errors };

  // ----------------- helpers -----------------
  function sectionsFlatQuestions(secs: Section[]): { id: string; questionNumber: number; key?: string }[] {
    const out: { id: string; questionNumber: number; key?: string }[] = [];
    function walk(slist: Section[]) {
      for (const s of slist) {
        for (const q of s.questions || []) out.push({ id: q.id, questionNumber: q.questionNumber, key: (q as any).key });
        if (s.subSections) walk(s.subSections);
      }
    }
    walk(secs);
    return out;
  }

  function findSectionById(secs: Section[], id: string): Section | null {
    for (const s of secs) {
      if (s.id === id) return s;
      if (s.subSections) {
        const f = findSectionById(s.subSections, id);
        if (f) return f;
      }
    }
    return null;
  }

  function isNumericString(s: any) {
    return typeof s === 'string' && /^[+-]?\d+(\.\d+)?$/.test(s.trim());
  }

  // split args at top level (handles nested parentheses and quoted strings)
  function splitArgs(str: string): string[] {
    const res: string[] = [];
    let cur = '';
    let depth = 0;
    let inQuote = false;
    let quoteChar = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (!inQuote && (ch === '"' || ch === "'" || ch === '`')) {
        inQuote = true; quoteChar = ch; cur += ch; continue;
      }
      if (inQuote) {
        cur += ch;
        if (ch === quoteChar) { inQuote = false; quoteChar = ''; }
        continue;
      }
      if (ch === '(') { depth++; cur += ch; continue; }
      if (ch === ')') { depth--; cur += ch; continue; }
      if (ch === ',' && depth === 0) { res.push(cur); cur = ''; continue; }
      cur += ch;
    }
    if (cur !== '') res.push(cur);
    return res.map((r) => r.trim()).filter(Boolean);
  }

  // flatten arrays and single values
  function flattenArgs(args: any[]): any[] {
    const out: any[] = [];
    for (const a of args) {
      if (Array.isArray(a)) out.push(...a);
      else if (typeof a === 'object' && a !== null && '__SECTION__' in a) out.push(...(a.__SECTION__ ?? []));
      else out.push(a);
    }
    return out;
  }

  // Evaluate simple condition string like ">10", "<=5", "==3"
  function evaluateSimpleCondition(n: number, condStr: string): boolean {
    const m = condStr.trim().match(/^(>=|<=|>|<|==|!=)\s*(-?\d+(\.\d+)?)$/);
    if (!m) return false;
    const op = m[1], val = Number(m[2]);
    switch (op) {
      case '>': return n > val;
      case '<': return n < val;
      case '>=': return n >= val;
      case '<=': return n <= val;
      case '==': return n == val;
      case '!=': return n != val;
      default: return false;
    }
  }

  // Evaluate a boolean condition string with limited operators (>,<,>=,<=,==,!=, &&, ||)
  function evaluateCondition(cond: string): boolean {
    // sanitize: allow only digits, spaces, parentheses, comparison operators, && ||, !, decimals, tokens Qn etc
    // Replace tokens like JSON placeholders, variables, Qn, section[...] earlier; here we attempt a safe evaluation by replacing known tokens with numbers
    // For simplicity: allow using evaluateExpression on tokens inside cond that look like expressions wrapped in {...}
    // We'll replace any ${...} occurrences (should already be replaced) and JSON placeholders
    // final fallback: use Function in a restricted manner after check
    // Replace JSON placeholders in cond
    const processed = cond.replace(/\{[^}]*\}/g, (m) => {
      try {
        const p = JSON.parse(m);
        if ('__VAR__' in p) return String(p.__VAR__);
        if ('__Q__' in p) return String(p.__Q__);
        if ('__SECTION__' in p) return String((p.__SECTION__ || []).map((n: any)=> tryParseNumber(n) ?? 0).join(','));
      } catch (_) {}
      return m;
    });
    // Prevent letters except allowed logical words
    if (/[^0-9<>=!&|()\s\.\,\-+*/%]/.test(processed)) {
      // allow 'true'/'false'
      if (!/^(.*(true|false).*)$/.test(processed)) throw new Error('Condition contient des caractères non autorisés');
    }
    // As a practical path: evaluate simple comparisons with regex
    // Support combined with && and ||
    // Replace comparisons with true/false via regex
    // We'll implement very small parser: split by || then &&
    const orParts = processed.split('||').map((p) => p.trim());
    for (const orPart of orParts) {
      const andParts = orPart.split('&&').map((p) => p.trim());
      let andOk = true;
      for (const andPart of andParts) {
        // compare: a op b
        const cmp = andPart.match(/(-?\d+(\.\d+)?|\w+)\s*(>=|<=|>|<|==|!=)\s*(-?\d+(\.\d+)?|\w+)/);
        if (!cmp) {
          // fallback: try boolean literal
          if (andPart === 'true') continue;
          if (andPart === 'false') { andOk = false; break; }
          throw new Error(`Condition non prise en charge: ${andPart}`);
        }
        const left = Number(cmp[1]);
        const op = cmp[3];
        const right = Number(cmp[4]);
        let res = false;
        switch (op) {
          case '>': res = left > right; break;
          case '<': res = left < right; break;
          case '>=': res = left >= right; break;
          case '<=': res = left <= right; break;
          case '==': res = left == right; break;
          case '!=': res = left != right; break;
        }
        if (!res) { andOk = false; break; }
      }
      if (andOk) return true;
    }
    return false;
  }

  // safe arithmetic: allow only digits, operators + - * / %, parentheses, decimals and JSON placeholders
  function safeEvalArithmetic(s: string): number | string {
    // replace JSON placeholders with their numeric value where possible
    let t = s.trim();
    // JSON placeholders
    t = t.replace(/({[^}]+})/g, (m) => {
      try {
        const p = JSON.parse(m);
        if (p && typeof p === 'object') {
          if ('__VAR__' in p) return String(p.__VAR__);
          if ('__Q__' in p) return String(p.__Q__);
          if ('__SECTION__' in p) {
            // if array, return comma-separated; but arithmetic expects single value, so use first numeric
            const arr = p.__SECTION__;
            const nums = (arr || []).map((z: any) => tryParseNumber(z)).filter((z: any) => z !== null);
            return nums.length ? String(nums[0]) : '0';
          }
        }
      } catch (_) {}
      return m;
    });

    // disallow letters
    if (/[A-Za-z]/.test(t)) {
      // if it's a quoted string, return as string
      const q = t.match(/^["'`](.*)["'`]$/);
      if (q) return q[1];
      throw new Error('Expression arithmétique invalide (caractères non autorisés).');
    }

    // Safety: allow only digits, operators, parentheses, decimals, spaces
    if (!/^[0-9+\-*/%().,\s]+$/.test(t)) throw new Error('Expression contient des caractères non autorisés.');

    // Evaluate using Function but sanitized input (only allowed characters)
    // This is a pragmatic choice for a client-side tool; for server-side untrusted input replace with expression parser.
    // Replace commas with decimal separators? Keep as is.
    // eslint-disable-next-line no-new-func
    const fn = new Function(`return (${t});`);
    const val = fn();
    if (typeof val === 'number' && !Number.isFinite(val)) throw new Error('Résultat non fini');
    return val;
  }
}
