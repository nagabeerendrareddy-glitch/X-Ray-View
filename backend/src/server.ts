import http from 'node:http';
import { analyzeRequest, runSelfTests } from './engine/analyzer.ts';
import { NEGATION_PATTERNS, PHRASE_RULES, VAGUE_RULES } from './engine/rules.ts';
import { SAMPLE_REQUESTS } from './engine/samples.ts';
import type { RuleConfig } from './engine/types.ts';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = '127.0.0.1';
const MAX_BODY_BYTES = 100_000;

const ALLOWED_ORIGINS = new Set([
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  'http://127.0.0.1:4173',
  'http://localhost:4173',
]);

function setCors(req: http.IncomingMessage, res: http.ServerResponse) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks: Buffer[] = [];

    req.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  setCors(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(req.url ?? '/', `http://${HOST}:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    sendJson(res, 200, {
      status: 'ok',
      service: 'x-ray-view-backend',
      mode: 'local-only',
      rules: {
        negationPatterns: NEGATION_PATTERNS.length,
        vagueTerms: VAGUE_RULES.length,
        phraseRules: PHRASE_RULES.length,
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/samples') {
    sendJson(res, 200, { samples: SAMPLE_REQUESTS });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/tests') {
    const results = runSelfTests();
    sendJson(res, 200, {
      total: results.length,
      passed: results.filter((t) => t.passed).length,
      results,
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/analyze') {
    try {
      const body = (await readJsonBody(req)) as {
        text?: unknown;
        ruleConfig?: Partial<RuleConfig>;
      };
      if (typeof body.text !== 'string') {
        sendJson(res, 400, { error: 'Field "text" must be a string.' });
        return;
      }
      const ruleConfig: RuleConfig = {
        customVagueTerms: Array.isArray(body.ruleConfig?.customVagueTerms)
          ? body.ruleConfig.customVagueTerms.filter((t): t is string => typeof t === 'string')
          : [],
        disabledVagueTerms: Array.isArray(body.ruleConfig?.disabledVagueTerms)
          ? body.ruleConfig.disabledVagueTerms.filter((t): t is string => typeof t === 'string')
          : [],
      };
      const result = analyzeRequest(body.text, ruleConfig);
      sendJson(res, 200, result);
      return;
    } catch (err) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        sendJson(res, 413, { error: 'Request payload exceeds 100 KB limit.' });
        return;
      }
      if (err instanceof Error && err.message === 'INVALID_JSON') {
        sendJson(res, 400, { error: 'Invalid JSON request body.' });
        return;
      }
      sendJson(res, 500, { error: 'Internal analysis error.' });
      return;
    }
  }

  sendJson(res, 404, { error: `Route not found: ${req.method} ${url.pathname}` });
});

server.listen(PORT, HOST, () => {
  console.log(`X-Ray View backend API ready at http://${HOST}:${PORT}`);
  console.log('Endpoints: GET /api/health, GET /api/samples, GET /api/tests, POST /api/analyze');
});
