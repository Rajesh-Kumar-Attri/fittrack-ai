export default {
  routes: [
    {
      method: 'GET',
      path: '/nutrition-ai/status',
      handler: 'nutrition-ai.status',
    },
    {
      method: 'POST',
      path: '/nutrition-ai/analyze-food',
      handler: 'nutrition-ai.analyzeFood',
    },
  ],
};
