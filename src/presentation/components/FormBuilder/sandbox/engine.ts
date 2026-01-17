// sandbox/Engine.ts
// Moteur d'exécution léger pour sandbox de questionnaire
// - Exécute un script JS en injectant un contexte (variables réponses, utils, sections...)
// - Retourne resultat, logs, events, error
// - WARNING: This is a client-side light sandbox. For production, use server-side sandboxing.

export type EngineOptions = {
  timeoutMs?: number; // délai max (note: ne pourra pas interrompre du JS synch bloquant)
  allowAsync?: boolean; // autoriser les await / Promise
  extraUtils?: Record<string, any>; // utilitaires custom à injecter
};

export type EngineResult = {
  success: boolean;
  returnValue?: any;
  error?: string;
  logs: any[]; // console logs
  events: { name: string; payload?: any }[]; // emitted events via emit()
  durationMs: number;
};

type ExecContext = Record<string, any>;

/**
 * Utilitaires fournis au script de la sandbox.
 * Ces utilitaires sont puristes (ne mutent pas d'objets globaux).
 */
function makeBuiltinUtils() {
  return Object.freeze({
    sum: (arr: any) => {
      if (!Array.isArray(arr)) return Number(arr) || 0;
      return arr.map((v: any) => Number(v) || 0).reduce((a: number, b: number) => a + b, 0);
    },
    average: (arr: any) => {
      if (!Array.isArray(arr)) return Number(arr) || 0;
      const nums = arr.map((v: any) => Number(v) || 0);
      return nums.length === 0 ? 0 : nums.reduce((a: number, b: number) => a + b, 0) / nums.length;
    },
    count: (arr: any) => {
      if (Array.isArray(arr)) return arr.length;
      return arr ? 1 : 0;
    },
    max: (...args: any[]) => Math.max(...args.map((v) => Number(v) || 0)),
    min: (...args: any[]) => Math.min(...args.map((v) => Number(v) || 0)),
    round: (v: any, d = 0) => {
      const m = Math.pow(10, Number(d));
      return Math.round(Number(v) * m) / m;
    },
    clamp: (v: number, a: number, b: number) => Math.min(Math.max(v, a), b),
    // small helpers for arrays
    sumBy: (arr: any[], mapFn: (x: any) => number) => {
      if (!Array.isArray(arr)) return 0;
      return arr.map(mapFn).reduce((a, b) => a + (Number(b) || 0), 0);
    },
  });
}

/**
 * Construire le scope isolé et la fonction exécutable.
 * - keys: noms des variables injectées
 * - values: valeurs correspondantes
 *
 * On masque les identifiants dangereux en les définissant dans le scope: window, document, eval, Function, globalThis, self.
 */
function buildExecutable(script: string, context: ExecContext) {
  // Always mask common globals to reduce risk
  const maskNames = [
    'window', 'document', 'globalThis', 'self', 'frames', 'parent', 'top',
    'eval', 'Function', 'arguments'
  ];
  const masked: ExecContext = {};
  for (const n of maskNames) masked[n] = undefined;

  // Sécurité : neutraliser "eval" et "arguments" dans le code avant exécution
  const sanitizedScript = script
    .replace(/\beval\s*\(/g, '/*eval_removed*/(')
    .replace(/\bFunction\s*\(/g, '/*Function_removed*/(')
    .replace(/\barguments\b/g, '/*arguments_removed*/');

  const consoleProxy = {
    logs: [] as any[],
    log: (...args: any[]) => consoleProxy.logs.push({ level: 'log', args }),
    info: (...args: any[]) => consoleProxy.logs.push({ level: 'info', args }),
    warn: (...args: any[]) => consoleProxy.logs.push({ level: 'warn', args }),
    error: (...args: any[]) => consoleProxy.logs.push({ level: 'error', args }),
  };

  const fullContext = { ...masked, console: consoleProxy, ...context };
  const keys = Object.keys(fullContext);
  const values = keys.map((k) => (fullContext as any)[k]);
  
  const body = `return (async function __sandbox_runner(){\n${sanitizedScript}\n})();`;
  
  const fn = new Function(...keys, body);
  console.log(values)

  return { fn, values, consoleProxy };
}


/**
 * Execute script with context and options.
 *
 * Usage:
 * const res = await executeScript(`
 *   const x = Number(Q1) + Number(Q2);
 *   emit('score', { x });
 *   return x;
 * `, { Q1: '3', Q2: 4 }, { timeoutMs: 2000 });
 */
export async function executeScript(
  script: string,
  context: ExecContext = {},
  opts: EngineOptions = {}
): Promise<EngineResult> {
  const start = Date.now();
  const timeoutMs = opts.timeoutMs ?? 3000;
  const allowAsync = opts.allowAsync ?? true;

  // Prepare event capture
  const events: { name: string; payload?: any }[] = [];

  // Prepare utils and builtins
  const builtinUtils = makeBuiltinUtils();
  const extraUtils = opts.extraUtils || {};

  // Provide emit function to script
  const emit = (name: string, payload?: any) => {
    events.push({ name, payload });
  };

  // Provide safe context (inject responses variables if provided)
  // If `context.responses` is provided, also create Q1..Qn shorthand
  const safeContext: ExecContext = { ...context };

  if (context && (context as any).responses && typeof (context as any).responses === 'object') {
    const responses = (context as any).responses as Record<string, any>;
    // copy Q1, Q2, ... but only numeric keys from responses like Q1
    for (const key of Object.keys(responses)) {
      // Allow both 'Q1' style and numeric indexes
      safeContext[key] = responses[key];
    }
  }

  // merge common injectable names
  safeContext.utils = builtinUtils;
  safeContext.emit = emit;
  safeContext.events = events; // read-only view if needed
  safeContext.__engine = { now: () => Date.now() }; // small helper

  // include extra utils if provided
  for (const k of Object.keys(extraUtils)) {
    safeContext[k] = extraUtils[k];
  }

  // Build executable function
  const { fn, values, consoleProxy } = buildExecutable(script, safeContext);

  // Run function (with timeout wrapper)
  let timeoutHandle: any = null;
  try {
    const execPromise = (async () => {
      // Execute script
      const result = fn(...values);
      // if result is a Promise (async function), await it only if allowAsync
      if (result && typeof (result as any).then === 'function') {
        if (!allowAsync) {
          throw new Error('Async execution is disabled in engine options.');
        }
        return await result;
      }
      return result;
    })();

    const raced = await Promise.race([
      execPromise,
      new Promise((_, rej) => {
        timeoutHandle = setTimeout(() => rej(new Error(`Execution timed out after ${timeoutMs} ms`)), timeoutMs);
      }),
    ]);

    if (timeoutHandle) clearTimeout(timeoutHandle);

    const durationMs = Date.now() - start;
    return {
      success: true,
      returnValue: raced,
      logs: consoleProxy.logs,
      events,
      durationMs,
    };
  } catch (err: any) {
    if (timeoutHandle) clearTimeout(timeoutHandle);
    const durationMs = Date.now() - start;
    return {
      success: false,
      error: err?.message ?? String(err),
      logs: consoleProxy.logs,
      events,
      durationMs,
    };
  }
}
