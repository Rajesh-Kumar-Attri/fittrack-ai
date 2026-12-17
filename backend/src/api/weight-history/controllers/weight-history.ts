import { factories } from '@strapi/strapi';
import { z } from 'zod';
import { createOwnedController } from '../../../utils/ownership';

const createWeightSchema = z.object({
  weightKg: z.coerce.number().min(25).max(350),
  recordedAt: z.string().datetime().or(z.string().min(8)),
  note: z.string().max(250).optional().nullable(),
});

const updateWeightSchema = createWeightSchema.partial();

const base = createOwnedController({
  uid: 'api::weight-history.weight-history',
  defaultSort: { recordedAt: 'desc' },
  createSchema: createWeightSchema,
  updateSchema: updateWeightSchema,
  afterCreate: async (created, userId, strapi) => {
    const profileDocs = strapi.documents('api::user-profile.user-profile') as any;
    const profiles = await profileDocs.findMany({
      filters: { user: { id: userId } },
      limit: 1,
    });
    if (profiles[0]) {
      await profileDocs.update({
        documentId: profiles[0].documentId,
        data: { weightKg: Number(created.weightKg) },
      });
    }
  },
});

export default factories.createCoreController('api::weight-history.weight-history', base);
