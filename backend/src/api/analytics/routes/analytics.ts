export default {
  routes: [
    {
      method: 'GET',
      path: '/analytics/summary',
      handler: 'analytics.summary',
    },
    {
      method: 'GET',
      path: '/analytics/trends',
      handler: 'analytics.trends',
    },
  ],
};
