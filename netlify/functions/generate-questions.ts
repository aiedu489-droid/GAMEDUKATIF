import {
  generateQuestionsWithServerGemini,
  type GenerateQuestionsInput,
} from '../../server/geminiQuestions.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8',
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Metode harus POST.' }), {
      status: 405,
      headers: CORS_HEADERS,
    });
  }

  let body: GenerateQuestionsInput = {};
  try {
    body = (await req.json()) as GenerateQuestionsInput;
  } catch {
    return new Response(JSON.stringify({ error: 'Payload JSON tidak valid.' }), {
      status: 400,
      headers: CORS_HEADERS,
    });
  }

  const result = await generateQuestionsWithServerGemini(body);
  if (!result.ok) {
    return new Response(JSON.stringify({ error: result.error }), {
      status: result.status,
      headers: CORS_HEADERS,
    });
  }
  return new Response(JSON.stringify(result.data), {
    status: 200,
    headers: CORS_HEADERS,
  });
}
