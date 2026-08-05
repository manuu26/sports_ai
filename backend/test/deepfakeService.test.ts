import assert from 'node:assert/strict';
import test from 'node:test';
import { unlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { analyzeVideoWithProvider, evaluateDeepfakeRisk } from '../src/utils/deepfakeService.js';

test('blocks uploads when the deepfake score is above the threshold', () => {
  const result = evaluateDeepfakeRisk({ score: 0.91 }, 0.75);

  assert.equal(result.allowed, false);
  assert.match(result.reason ?? '', /suspicious/i);
});

test('allows uploads when the deepfake score is below the threshold', () => {
  const result = evaluateDeepfakeRisk({ score: 0.2 }, 0.75);

  assert.equal(result.allowed, true);
});

test('parses provider payloads that return a nested risk score', () => {
  const result = evaluateDeepfakeRisk({ status: 'completed', result: { score: 0.4 } }, 0.75);

  assert.equal(result.allowed, true);
  assert.equal(result.score, 0.4);
});

test('blocks uploads when the FaceForensics++ service is unavailable', async () => {
  const tempFile = path.join(tmpdir(), `ffpp-service-${Date.now()}.bin`);
  writeFileSync(tempFile, Buffer.from('sample-video-data'));

  const previousProviderUrl = process.env.DEEPFAKE_PROVIDER_URL;
  const previousServiceUrl = process.env.FACEFORENSICS_SERVICE_URL;

  delete process.env.DEEPFAKE_PROVIDER_URL;
  process.env.FACEFORENSICS_SERVICE_URL = 'http://127.0.0.1:9/analyze';

  try {
    const result = await analyzeVideoWithProvider(tempFile);

    assert.equal(result.allowed, false);
    assert.equal(result.provider, 'faceforensics-ffpp-c23-error');
    assert.match(result.reason ?? '', /FaceForensics/i);
  } finally {
    if (previousProviderUrl === undefined) {
      delete process.env.DEEPFAKE_PROVIDER_URL;
    } else {
      process.env.DEEPFAKE_PROVIDER_URL = previousProviderUrl;
    }

    if (previousServiceUrl === undefined) {
      delete process.env.FACEFORENSICS_SERVICE_URL;
    } else {
      process.env.FACEFORENSICS_SERVICE_URL = previousServiceUrl;
    }

    unlinkSync(tempFile);
  }
});
