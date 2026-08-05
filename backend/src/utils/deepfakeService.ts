import axios from 'axios';
import { analyzeVideoWithFaceForensics } from './faceForensicsService.js';

export interface DeepfakeDetectionResult {
  allowed: boolean;
  reason?: string;
  score?: number;
  provider?: string;
  modelScore?: number;
  modelVersion?: string;
  framesAnalyzed?: number;
  facesAnalyzed?: number;
  prediction?: 'genuine' | 'fake';
  confidenceScore?: number;
}

interface DeepfakePayload {
  score?: number;
  status?: string;
  result?: {
    score?: number;
    syntheticScore?: number;
    riskScore?: number;
  };
}

const extractScore = (payload: DeepfakePayload | null): number => {
  if (!payload) return 0;

  const candidates = [
    payload.score,
    payload.result?.score,
    payload.result?.syntheticScore,
    payload.result?.riskScore,
  ];

  return candidates.find((value): value is number => typeof value === 'number') ?? 0;
};

export const evaluateDeepfakeRisk = (
  payload: DeepfakePayload | null,
  threshold = 0.75
): DeepfakeDetectionResult => {
  const score = extractScore(payload);
  const status = payload?.status?.toLowerCase() ?? '';

  if (status === 'error') {
    return {
      allowed: false,
      reason: 'Deepfake analysis could not be completed. Please try a different file.',
    };
  }

  if (score >= threshold) {
    return {
      allowed: false,
      reason: 'This upload appears suspicious and was blocked as a possible deepfake.',
      score,
      provider: 'provider',
    };
  }

  return {
    allowed: true,
    score,
    provider: 'provider',
  };
};

export const analyzeVideoWithProvider = async (
  filePath: string,
  providerUrl = process.env.DEEPFAKE_PROVIDER_URL,
  apiKey = process.env.DEEPFAKE_PROVIDER_API_KEY
): Promise<DeepfakeDetectionResult> => {
  if (!providerUrl) {
    return analyzeVideoWithFaceForensics(filePath);
  }

  try {
    const response = await axios.post(
      providerUrl,
      {
        filePath,
      },
      {
        headers: {
          Authorization: apiKey ? `Bearer ${apiKey}` : undefined,
          'Content-Type': 'application/json',
        },
      }
    );

    const result = evaluateDeepfakeRisk(response.data as DeepfakePayload, Number(process.env.DEEPFAKE_THRESHOLD || 0.75));
    return {
      ...result,
      provider: 'external-provider',
    };
  } catch (error) {
    console.error('Deepfake provider request failed:', error);
    return {
      allowed: false,
      reason: 'Deepfake analysis service is unavailable right now.',
      provider: 'provider-error',
    };
  }
};
