import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateVideoModeration } from '../src/utils/videoModeration.js';

test('blocks uploads when content is marked as AI-generated', () => {
  const req = { body: { isAiGenerated: 'true' } } as any;
  const result = evaluateVideoModeration(req);

  assert.equal(result.allowed, false);
  assert.match(result.reason ?? '', /AI-generated|deepfake/i);
});

test('allows uploads when the user confirms the content is original', () => {
  const req = { body: { isOriginalContent: 'true' } } as any;
  const result = evaluateVideoModeration(req);

  assert.equal(result.allowed, true);
});
