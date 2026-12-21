export default [
  {
    path: '/',
    component: () => import('../layouts/MainLayout.vue'),
    children: [
      {
        path: '',
        name: 'home',
        component: () => import('../pages/IndexPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: 'publications',
        name: 'publications',
        component: () => import('../pages/PublicationsPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: 'publications/:id',
        name: 'publication',
        component: () => import('../pages/PublicationPage.vue'),
        meta: { requiresAuth: true },
      },
      { path: 'login', name: 'login', component: () => import('../pages/LoginPage.vue') },
      {
        path: ':catchAll(.*)*',
        name: 'not-found',
        component: () => import('../pages/ErrorNotFound.vue'),
      },
    ],
  },
]
