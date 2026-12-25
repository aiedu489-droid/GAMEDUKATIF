import { isGeminiConfigured } from '../../server/geminiQuestions.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8',
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  return new Response(
    JSON.stringify({
      ok: true,
      runtime: 'netlify-function',
      geminiReady: isGeminiConfigured(),
    }),
    { status: 200, headers: CORS_HEADERS }
  );
}
