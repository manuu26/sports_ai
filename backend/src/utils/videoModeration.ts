export interface VideoModerationResult {
  allowed: boolean;
  reason?: string;
}

export const evaluateVideoModeration = (req: { body?: Record<string, unknown> }): VideoModerationResult => {
  const body = req.body ?? {};
  const isAiGenerated = String(body.isAiGenerated ?? '').toLowerCase() === 'true';
  const isOriginalContent = String(body.isOriginalContent ?? '').toLowerCase() === 'true';

  if (isAiGenerated) {
    return {
      allowed: false,
      reason: 'AI-generated or deepfake-style content is not allowed in this platform.',
    };
  }

  if (!isOriginalContent && process.env.ENFORCE_ORIGINAL_CONTENT === 'true') {
    return {
      allowed: false,
      reason: 'Please confirm that the uploaded content is original and not AI-generated.',
    };
  }

  return { allowed: true };
};
