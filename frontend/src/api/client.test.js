import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pullModel } from './client.js';

function mockStream(context, chunks, status = 200) {
  context.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/llm/pull');
    assert.deepEqual(JSON.parse(options.body), { model: 'qwen2.5:7b-instruct-q4_K_M', stream: true });
    return new Response(new ReadableStream({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk));
        controller.close();
      },
    }), { status });
  });
}

async function collect() {
  const events = [];
  for await (const event of pullModel('qwen2.5:7b-instruct-q4_K_M')) events.push(event);
  return events;
}

test('download parses split chunks and a final record without newline', async (context) => {
  mockStream(context, ['{"status":"pull', 'ing","completed":5,"total":10}\n\n{"status":', '"success"}']);
  const events = await collect();
  assert.equal(events.length, 2);
  assert.equal(events[0].completed, 5);
  assert.equal(events[1].status, 'success');
});

test('download surfaces Ollama stream errors', async (context) => {
  mockStream(context, ['{"status":"pulling"}\n{"error":"disk full"}\n']);
  await assert.rejects(collect(), /disk full/);
});

test('download does not report a truncated stream as success', async (context) => {
  mockStream(context, ['{"status":"pulling"}\n']);
  await assert.rejects(collect(), /before completion/);
});

test('download reports HTTP errors', async (context) => {
  mockStream(context, ['{"detail":"Model not approved"}'], 400);
  await assert.rejects(collect(), /Model not approved/);
});

test('download rejects malformed progress', async (context) => {
  mockStream(context, ['not-json\n']);
  await assert.rejects(collect(), SyntaxError);
});