import { describe, expect, it } from 'vitest';
import { processAnalyzeRequest } from '../api/analyze';
import { TEST_FIXTURES } from '../src/data/samples';

describe('/api/analyze stateless handler', () => {
  it('rejects empty/whitespace input with 400', async () => {
    const res = await processAnalyzeRequest({ text: TEST_FIXTURES[5].text }, '127.0.0.1');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('rejects oversized input (>6000 chars) with 413', async () => {
    const res = await processAnalyzeRequest({ text: 'a'.repeat(6001) }, '127.0.0.2');
    expect(res.status).toBe(413);
  });

  it('falls back gracefully when no server API key is configured', async () => {
    const prevOpenAi = process.env.OPENAI_API_KEY;
    const prevGemini = process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const res = await processAnalyzeRequest(
      { text: 'Build a modern website quickly' },
      '127.0.0.3',
    );

    process.env.OPENAI_API_KEY = prevOpenAi;
    process.env.GEMINI_API_KEY = prevGemini;

    expect(res.status).toBe(200);
    expect(res.body.aiConfigured).toBe(false);
    expect(res.body.items).toEqual([]);
  });

  it('enforces per-IP rate limiting', async () => {
    const ip = '10.0.0.99';
    let lastStatus = 200;
    for (let i = 0; i < 22; i++) {
      const res = await processAnalyzeRequest({ text: 'Need a logo' }, ip);
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});
