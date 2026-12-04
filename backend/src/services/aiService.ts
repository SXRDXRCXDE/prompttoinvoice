import { env } from '../config/env';
import { ApiError } from '../utils/apiError';
import { calculateInvoiceTotals } from '../utils/invoiceCalculations';
import { aiGeneratedInvoiceSchema } from '../validators/aiValidator';

export interface GeneratedInvoiceDraftItem {
  description: string;
  quantity: string;
  unitPrice: string;
  amount: string;
}

export interface GeneratedInvoiceDraft {
  title: string;
  description: string | null;
  currency: string | null;
  dueDate: string | null;
  paymentTerms: string | null;
  notes: string | null;
  taxRate: string | null;
  subtotal: string;
  tax: string;
  total: string;
  items: GeneratedInvoiceDraftItem[];
}

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

const INVOICE_SYSTEM_PROMPT = `You are a strict invoice data extraction assistant.
Extract structured invoice fields from the user's description and return ONLY a valid JSON object matching this schema:
{
  "title": string,
  "description": string | null,
  "currency": string | null,
  "dueDate": string | null,
  "paymentTerms": string | null,
  "notes": string | null,
  "taxRate": number | null,
  "items": [
    {
      "description": string,
      "quantity": number,
      "unitPrice": number
    }
  ]
}

Strict rules:
1. Extract ONLY facts explicitly stated in the user's prompt.
2. NEVER invent, guess, or fabricate tax rates, currencies, due dates, payment terms, client details, bank/payment details, tax IDs, or missing values.
3. If currency, dueDate, paymentTerms, taxRate, description, or notes are NOT explicitly present in the prompt, set them to null.
4. "currency", when explicitly stated, must be a 3-letter uppercase ISO code (e.g. "USD", "EUR", "GBP").
5. "dueDate", when explicitly stated (or resolvable from an explicit timeframe relative to the provided reference date), must be formatted as "YYYY-MM-DD". Otherwise null.
6. "taxRate", when explicitly stated, must be a percentage number from 0 to 100 (e.g. 5 for 5%, 10 for 10% — NEVER a decimal fraction like 0.05). Otherwise null.
7. Every item must have a clear description, positive quantity, and non-negative unitPrice as plain numbers.
8. Do NOT include subtotal, tax, total, amount, client, or paymentDetails fields.`;

function stripMarkdownCodeFence(rawText: string): string {
  const trimmed = rawText.trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

export function parseAndRecalculateAiInvoice(rawText: string): GeneratedInvoiceDraft {
  const cleanedText = stripMarkdownCodeFence(rawText);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleanedText);
  } catch {
    throw new ApiError(
      502,
      'AI_INVALID_RESPONSE',
      'AI returned malformed JSON that could not be parsed'
    );
  }

  const validation = aiGeneratedInvoiceSchema.safeParse(parsedJson);
  if (!validation.success) {
    const details = validation.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new ApiError(
      502,
      'AI_VALIDATION_FAILED',
      'AI response did not match the expected invoice structure',
      details
    );
  }

  const validated = validation.data;

  const totals = calculateInvoiceTotals({
    items: validated.items,
    taxRate: validated.taxRate,
  });

  return {
    title: validated.title,
    description: validated.description,
    currency: validated.currency,
    dueDate: validated.dueDate,
    paymentTerms: validated.paymentTerms,
    notes: validated.notes,
    taxRate: totals.taxRate ? totals.taxRate.toFixed(2) : null,
    subtotal: totals.subtotal.toFixed(2),
    tax: totals.tax.toFixed(2),
    total: totals.total.toFixed(2),
    items: totals.items.map((item) => ({
      description: item.description,
      quantity: item.quantity.toFixed(2),
      unitPrice: item.unitPrice.toFixed(2),
      amount: item.amount.toFixed(2),
    })),
  };
}

export async function generateInvoiceDraft(
  prompt: string,
  options?: { referenceDate?: Date }
): Promise<GeneratedInvoiceDraft> {
  const apiKey = env.GEMINI_API_KEY.trim();
  if (!apiKey || apiKey === 'replace-with-your-gemini-api-key') {
    throw new ApiError(
      503,
      'AI_NOT_CONFIGURED',
      'Gemini API key is not configured on the server'
    );
  }

  const referenceDate = (options?.referenceDate ?? new Date()).toISOString().slice(0, 10);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.GEMINI_MODEL
  )}:generateContent`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: INVOICE_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Reference UTC date: ${referenceDate}\n\nInvoice description:\n${prompt}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch {
    throw new ApiError(
      503,
      'AI_SERVICE_UNAVAILABLE',
      'AI service is temporarily unavailable. Please try again.'
    );
  }

  if (!response.ok) {
    let upstreamMessage: string | undefined;
    try {
      const errBody = (await response.json()) as {
        error?: { message?: string; status?: string };
      };
      upstreamMessage = errBody.error?.message;
    } catch {
      // Ignore non-JSON error payloads.
    }

    console.error('[ai] Gemini API error:', {
      status: response.status,
      model: env.GEMINI_MODEL,
      message: upstreamMessage,
    });

    if (response.status === 429) {
      throw new ApiError(
        429,
        'AI_QUOTA_EXCEEDED',
        'AI generation quota or rate limit exceeded. Please try again later.'
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new ApiError(
        502,
        'AI_AUTH_ERROR',
        'AI provider authentication failed.'
      );
    }
    if (response.status === 404) {
      throw new ApiError(
        502,
        'AI_MODEL_UNAVAILABLE',
        `AI model "${env.GEMINI_MODEL}" is unavailable. Update GEMINI_MODEL on the server.`
      );
    }
    if (response.status >= 500) {
      throw new ApiError(
        503,
        'AI_SERVICE_UNAVAILABLE',
        'AI service is temporarily unavailable. Please try again.'
      );
    }
    throw new ApiError(
      502,
      'AI_PROVIDER_ERROR',
      'AI provider rejected the invoice generation request.'
    );
  }

  let payload: GeminiGenerateContentResponse;
  try {
    payload = (await response.json()) as GeminiGenerateContentResponse;
  } catch {
    throw new ApiError(
      502,
      'AI_INVALID_RESPONSE',
      'AI provider returned an unreadable response payload'
    );
  }

  const rawText = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim();

  if (!rawText) {
    throw new ApiError(
      502,
      'AI_INVALID_RESPONSE',
      'AI provider returned an empty invoice response'
    );
  }

  return parseAndRecalculateAiInvoice(rawText);
}
