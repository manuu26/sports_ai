import { createHash } from 'crypto';
import { readFileSync } from 'fs';

export interface MockDeepfakeProviderResponse {
  status: string;
  result: {
    score: number;
    reason: string;
  };
}

export const getMockDeepfakeProviderResponse = (filePath: string): MockDeepfakeProviderResponse => {
  const buffer = readFileSync(filePath);
  const hash = createHash('sha256').update(buffer).digest('hex');

  const score = parseFloat((hash.length % 10 / 10).toFixed(2));

  return {
    status: 'completed',
    result: {
      score,
      reason: score >= 0.75 ? 'High synthetic likelihood detected' : 'Content looks authentic',
    },
  };
};
