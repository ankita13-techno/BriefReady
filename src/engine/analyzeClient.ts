import { buildMergedAnalysis, type RawAiItem } from './mergeAnalysis';
import type { AnalysisResult } from './types';

export interface AnalyzeOptions {
  localMode: boolean;
}

export async function analyzeClientRequest(
  sourceText: string,
  options: AnalyzeOptions,
): Promise<AnalysisResult> {
  if (options.localMode) {
    return buildMergedAnalysis(sourceText, null, 'local-rules');
  }

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: sourceText }),
    });

    if (!response.ok) {
      const errData = (await response.json().catch(() => ({}))) as { error?: string };
      return buildMergedAnalysis(
        sourceText,
        null,
        'ai-fallback-local',
        errData.error || 'Server analyzer unavailable; ran deterministic local rules instead.',
      );
    }

    const data = (await response.json()) as {
      aiConfigured?: boolean;
      items?: RawAiItem[];
      notice?: string;
    };

    if (!data.aiConfigured || !Array.isArray(data.items) || data.items.length === 0) {
      return buildMergedAnalysis(
        sourceText,
        null,
        'ai-fallback-local',
        data.notice || 'No AI key configured on server; ran deterministic local rules.',
      );
    }

    return buildMergedAnalysis(sourceText, data.items, 'ai-verified');
  } catch {
    return buildMergedAnalysis(
      sourceText,
      null,
      'ai-fallback-local',
      'Offline or static preview mode; ran deterministic local rules on your device.',
    );
  }
}
