import fs from 'fs/promises';
import type { Core } from '@strapi/strapi';
import type { Context } from 'koa';
import { AIProviderError, getNutritionAIProvider } from '../../../services/ai';
import { getAuthenticatedUserId } from '../../../utils/ownership';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

interface UploadedFileLike {
  filepath?: string;
  path?: string;
  mimetype?: string;
  type?: string;
  size?: number;
  originalFilename?: string;
  name?: string;
}

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async status(ctx: Context) {
    const userId = getAuthenticatedUserId(ctx);
    if (!userId) return ctx.unauthorized('Authentication required.');

    const provider = getNutritionAIProvider();
    ctx.body = {
      data: {
        provider: provider.name,
        model: provider.getModelName(),
        configured: provider.isConfigured(),
        maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
        allowedMimeTypes: Array.from(ALLOWED_MIME_TYPES),
      },
    };
  },

  async analyzeFood(ctx: Context) {
    const userId = getAuthenticatedUserId(ctx);
    if (!userId) return ctx.unauthorized('Authentication required.');

    const files = (ctx.request as unknown as { files?: Record<string, UploadedFileLike | UploadedFileLike[]> }).files;
    const rawFile = files?.image;
    const uploadedFile = Array.isArray(rawFile) ? rawFile[0] : rawFile;

    if (!uploadedFile) {
      ctx.status = 400;
      ctx.body = {
        data: null,
        error: {
          status: 400,
          name: 'ValidationError',
          code: 'MISSING_IMAGE',
          message: 'Please attach a food image file under the "image" field.',
        },
      };
      return;
    }

    const mimeType = (uploadedFile.mimetype || uploadedFile.type || '').toLowerCase();
    const fileSize = Number(uploadedFile.size || 0);
    const filePath = uploadedFile.filepath || uploadedFile.path;

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      ctx.status = 400;
      ctx.body = {
        data: null,
        error: {
          status: 400,
          name: 'ValidationError',
          code: 'INVALID_FILE_TYPE',
          message: 'Unsupported file type. Please upload a JPEG, PNG, WEBP, or HEIC image.',
        },
      };
      return;
    }

    if (fileSize <= 0 || fileSize > MAX_FILE_SIZE_BYTES) {
      ctx.status = 400;
      ctx.body = {
        data: null,
        error: {
          status: 400,
          name: 'ValidationError',
          code: 'FILE_TOO_LARGE',
          message: 'Image size must be between 1 byte and 5 MB.',
        },
      };
      return;
    }

    if (!filePath) {
      ctx.status = 400;
      ctx.body = {
        data: null,
        error: {
          status: 400,
          name: 'ValidationError',
          message: 'Uploaded image could not be read from temporary storage.',
        },
      };
      return;
    }

    const body = (ctx.request.body || {}) as { mealHint?: string; saveImage?: string };
    const mealHint = typeof body.mealHint === 'string' ? body.mealHint.trim() : undefined;

    try {
      const imageBuffer = await fs.readFile(filePath);
      const provider = getNutritionAIProvider();
      const analysis = await provider.analyzeFoodImage({
        imageBuffer,
        mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
        mealHint,
      });

      let imageUrl: string | null = null;
      if (body.saveImage !== 'false') {
        try {
          const uploadService = strapi.plugin('upload')?.service('upload') as {
            upload: (params: Record<string, unknown>) => Promise<Array<{ url?: string }>>;
          };
          if (uploadService) {
            const uploaded = await uploadService.upload({
              data: { fileInfo: { name: uploadedFile.originalFilename || uploadedFile.name || 'food-scan.jpg' } },
              files: uploadedFile,
            });
            imageUrl = uploaded?.[0]?.url || null;
          }
        } catch (uploadErr) {
          strapi.log.warn('Food scan image storage skipped:', uploadErr);
        }
      }

      ctx.body = {
        data: {
          ...analysis,
          imageUrl,
          requiresConfirmation: true,
        },
      };
    } catch (error: unknown) {
      if (error instanceof AIProviderError) {
        ctx.status = error.statusCode;
        ctx.body = {
          data: null,
          error: {
            status: error.statusCode,
            name: 'AIProviderError',
            code: error.code,
            message: error.message,
          },
        };
        return;
      }

      strapi.log.error('Unexpected error during AI food analysis:', error);
      ctx.status = 500;
      ctx.body = {
        data: null,
        error: {
          status: 500,
          name: 'InternalServerError',
          message: 'An unexpected error occurred while analyzing the food image.',
        },
      };
    }
  },
});
