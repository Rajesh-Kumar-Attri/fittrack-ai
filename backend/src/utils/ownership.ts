import type { Core } from '@strapi/strapi';
import type { Context } from 'koa';
import { z } from 'zod';

/**
 * Strips any client-supplied ownership fields so user IDs are only derived from the verified JWT.
 */
export function stripOwnershipFields<T extends Record<string, unknown>>(payload: T): Omit<T, 'user' | 'id' | 'documentId'> {
  const clone = { ...payload };
  delete clone.user;
  delete clone.id;
  delete clone.documentId;
  return clone;
}

export function getAuthenticatedUserId(ctx: Context): number | null {
  const user = ctx.state?.user as { id?: number } | undefined;
  return typeof user?.id === 'number' ? user.id : null;
}

export function sanitizeFilterObject(rawFilters: unknown): Record<string, unknown> {
  if (!rawFilters || typeof rawFilters !== 'object' || Array.isArray(rawFilters)) {
    return {};
  }
  const copy: Record<string, unknown> = { ...(rawFilters as Record<string, unknown>) };
  delete copy.user;
  return copy;
}

export function stripUserRelation<T extends Record<string, unknown>>(entry: T): Omit<T, 'user'> {
  if (!entry || typeof entry !== 'object') return entry;
  const copy = { ...entry };
  delete copy.user;
  return copy;
}

export function parseZodOrThrow<T>(schema: z.ZodSchema<T>, data: unknown, ctx: Context): T | null {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = {
      data: null,
      error: {
        status: 400,
        name: 'ValidationError',
        message: parsed.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`).join('; '),
        details: parsed.error.issues,
      },
    };
    return null;
  }
  return parsed.data;
}

interface OwnedControllerOptions<TCreate extends Record<string, unknown>, TUpdate extends Record<string, unknown>> {
  uid: Parameters<Core.Strapi['documents']>[0];
  defaultSort?: Record<string, 'asc' | 'desc'> | string;
  createSchema?: z.ZodSchema<TCreate>;
  updateSchema?: z.ZodSchema<TUpdate>;
  transformCreate?: (data: TCreate, userId: number, strapi: Core.Strapi) => Promise<Record<string, unknown>>;
  transformUpdate?: (data: TUpdate, existing: Record<string, unknown>, userId: number, strapi: Core.Strapi) => Promise<Record<string, unknown>>;
  afterCreate?: (created: Record<string, unknown>, userId: number, strapi: Core.Strapi) => Promise<void>;
  afterUpdate?: (updated: Record<string, unknown>, existing: Record<string, unknown>, userId: number, strapi: Core.Strapi) => Promise<void>;
}

/**
 * Factory for owner-scoped Strapi v5 CRUD controllers.
 * Ensures every read, write, update, and delete strictly enforces `entry.user.id === ctx.state.user.id`.
 */
export function createOwnedController<
  TCreate extends Record<string, unknown> = Record<string, unknown>,
  TUpdate extends Record<string, unknown> = Record<string, unknown>,
>(options: OwnedControllerOptions<TCreate, TUpdate>) {
  return ({ strapi }: { strapi: Core.Strapi }) => ({
    async find(ctx: Context) {
      const userId = getAuthenticatedUserId(ctx);
      if (!userId) return ctx.unauthorized('Authentication required.');

      const query = ctx.query as Record<string, unknown>;
      const pagination = (query.pagination as Record<string, unknown> | undefined) || {};
      const page = Math.max(1, Number(pagination.page || 1));
      const pageSize = Math.min(100, Math.max(1, Number(pagination.pageSize || 25)));
      const safeFilters = sanitizeFilterObject(query.filters);
      const filters = {
        ...safeFilters,
        user: { id: userId },
      };

      const docs = strapi.documents(options.uid) as unknown as {
        findMany: (params: Record<string, unknown>) => Promise<Record<string, unknown>[]>;
        count: (params: Record<string, unknown>) => Promise<number>;
      };

      const [entries, total] = await Promise.all([
        docs.findMany({
          filters,
          sort: (query.sort as string | Record<string, string>) || options.defaultSort || { createdAt: 'desc' },
          start: (page - 1) * pageSize,
          limit: pageSize,
        }),
        docs.count({ filters }),
      ]);

      ctx.body = {
        data: entries.map(stripUserRelation),
        meta: {
          pagination: {
            page,
            pageSize,
            pageCount: Math.max(1, Math.ceil(total / pageSize)),
            total,
          },
        },
      };
    },

    async findOne(ctx: Context) {
      const userId = getAuthenticatedUserId(ctx);
      if (!userId) return ctx.unauthorized('Authentication required.');

      const documentId = ctx.params.id;
      const docs = strapi.documents(options.uid) as unknown as {
        findOne: (params: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
      };

      const entry = await docs.findOne({
        documentId,
        populate: { user: { fields: ['id'] } },
      });

      const owner = entry?.user as { id?: number } | undefined;
      if (!entry || owner?.id !== userId) {
        return ctx.notFound('Record not found.');
      }

      ctx.body = { data: stripUserRelation(entry) };
    },

    async create(ctx: Context) {
      const userId = getAuthenticatedUserId(ctx);
      if (!userId) return ctx.unauthorized('Authentication required.');

      const rawBody = (ctx.request.body as { data?: unknown })?.data ?? ctx.request.body;
      const sanitized = stripOwnershipFields((rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>);

      let payload: Record<string, unknown> = sanitized;
      if (options.createSchema) {
        const validated = parseZodOrThrow(options.createSchema, sanitized, ctx);
        if (!validated) return;
        payload = validated;
      }

      if (options.transformCreate) {
        payload = await options.transformCreate(payload as TCreate, userId, strapi);
      }

      const docs = strapi.documents(options.uid) as unknown as {
        create: (params: Record<string, unknown>) => Promise<Record<string, unknown>>;
      };

      const created = await docs.create({
        data: {
          ...payload,
          user: userId,
        },
      });

      if (options.afterCreate) {
        await options.afterCreate(created, userId, strapi);
      }

      ctx.status = 201;
      ctx.body = { data: stripUserRelation(created) };
    },

    async update(ctx: Context) {
      const userId = getAuthenticatedUserId(ctx);
      if (!userId) return ctx.unauthorized('Authentication required.');

      const documentId = ctx.params.id;
      const docs = strapi.documents(options.uid) as unknown as {
        findOne: (params: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
        update: (params: Record<string, unknown>) => Promise<Record<string, unknown>>;
      };

      const existing = await docs.findOne({
        documentId,
        populate: { user: { fields: ['id'] } },
      });

      const owner = existing?.user as { id?: number } | undefined;
      if (!existing || owner?.id !== userId) {
        return ctx.notFound('Record not found.');
      }

      const rawBody = (ctx.request.body as { data?: unknown })?.data ?? ctx.request.body;
      const sanitized = stripOwnershipFields((rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>);

      let payload: Record<string, unknown> = sanitized;
      if (options.updateSchema) {
        const validated = parseZodOrThrow(options.updateSchema, sanitized, ctx);
        if (!validated) return;
        payload = validated;
      }

      if (options.transformUpdate) {
        payload = await options.transformUpdate(payload as TUpdate, existing, userId, strapi);
      }

      const updated = await docs.update({
        documentId,
        data: payload,
      });

      if (options.afterUpdate) {
        await options.afterUpdate(updated, existing, userId, strapi);
      }

      ctx.body = { data: stripUserRelation(updated) };
    },

    async delete(ctx: Context) {
      const userId = getAuthenticatedUserId(ctx);
      if (!userId) return ctx.unauthorized('Authentication required.');

      const documentId = ctx.params.id;
      const docs = strapi.documents(options.uid) as unknown as {
        findOne: (params: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
        delete: (params: Record<string, unknown>) => Promise<unknown>;
      };

      const existing = await docs.findOne({
        documentId,
        populate: { user: { fields: ['id'] } },
      });

      const owner = existing?.user as { id?: number } | undefined;
      if (!existing || owner?.id !== userId) {
        return ctx.notFound('Record not found.');
      }

      await docs.delete({ documentId });
      ctx.body = { data: { documentId, deleted: true } };
    },
  });
}
