import { defineApp, type Core } from '@strapi/strapi';

const AUTHENTICATED_ACTIONS = [
  // User Profile
  'api::user-profile.user-profile.find',
  'api::user-profile.user-profile.create',
  'api::user-profile.user-profile.update',
  'api::user-profile.user-profile.me',
  'api::user-profile.user-profile.upsertMe',
  // Fitness Goal
  'api::fitness-goal.fitness-goal.find',
  'api::fitness-goal.fitness-goal.findOne',
  'api::fitness-goal.fitness-goal.create',
  'api::fitness-goal.fitness-goal.update',
  'api::fitness-goal.fitness-goal.delete',
  // Food Log
  'api::food-log.food-log.find',
  'api::food-log.food-log.findOne',
  'api::food-log.food-log.create',
  'api::food-log.food-log.update',
  'api::food-log.food-log.delete',
  // Activity Log
  'api::activity-log.activity-log.find',
  'api::activity-log.activity-log.findOne',
  'api::activity-log.activity-log.create',
  'api::activity-log.activity-log.update',
  'api::activity-log.activity-log.delete',
  // Weight History
  'api::weight-history.weight-history.find',
  'api::weight-history.weight-history.findOne',
  'api::weight-history.weight-history.create',
  'api::weight-history.weight-history.update',
  'api::weight-history.weight-history.delete',
  // AI Nutrition Scanner
  'api::nutrition-ai.nutrition-ai.status',
  'api::nutrition-ai.nutrition-ai.analyzeFood',
  // Analytics
  'api::analytics.analytics.summary',
  'api::analytics.analytics.trends',
  // Users-Permissions core user actions
  'plugin::users-permissions.user.me',
  'plugin::users-permissions.auth.logout',
];

const PUBLIC_ACTIONS = [
  'plugin::users-permissions.auth.callback',
  'plugin::users-permissions.auth.register',
  'plugin::users-permissions.auth.refresh',
  'plugin::users-permissions.auth.forgotPassword',
  'plugin::users-permissions.auth.resetPassword',
];

async function ensureRolePermissions(strapi: Core.Strapi, roleType: string, actions: string[]) {
  const role = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: roleType },
  });

  if (!role) {
    strapi.log.warn(`Users-Permissions role "${roleType}" not found during bootstrap.`);
    return;
  }

  for (const action of actions) {
    const existing = await strapi.db.query('plugin::users-permissions.permission').findOne({
      where: { role: role.id, action },
    });
    if (!existing) {
      await strapi.db.query('plugin::users-permissions.permission').create({
        data: { role: role.id, action },
      });
    }
  }
}

export default defineApp({
  register(/* { strapi } */) {},

  async bootstrap({ strapi }) {
    try {
      await ensureRolePermissions(strapi, 'authenticated', AUTHENTICATED_ACTIONS);
      await ensureRolePermissions(strapi, 'public', PUBLIC_ACTIONS);
      strapi.log.info('FitTrack AI: Users-Permissions role policies verified.');
    } catch (err) {
      strapi.log.error('FitTrack AI bootstrap permission sync failed:', err);
    }
  },
});
