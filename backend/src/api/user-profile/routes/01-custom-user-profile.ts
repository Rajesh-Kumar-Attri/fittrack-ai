export default {
  routes: [
    {
      method: 'GET',
      path: '/user-profiles/me',
      handler: 'user-profile.me',
    },
    {
      method: 'PUT',
      path: '/user-profiles/me',
      handler: 'user-profile.upsertMe',
    },
  ],
};
