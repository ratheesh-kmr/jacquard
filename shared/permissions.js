export const WORKSPACE_HOME = {
  admin: '/app/admin',
  manager: '/app/manager',
  creator: '/app/creator',
};

export const PERMISSIONS = {
  dashboard: ['admin', 'manager', 'creator'],
  content: ['admin', 'manager', 'creator'],
  studio: ['admin', 'manager', 'creator'],
  blog: ['admin', 'manager', 'creator'],
  calendar: ['admin', 'manager', 'creator'],
  'calendar:schedule': ['admin', 'manager'],
  approvals: ['admin', 'manager'],
  analytics: ['admin', 'manager', 'creator'],
  integrations: ['admin', 'manager'],
  'integrations:manage': ['admin'],
  brand: ['admin', 'manager', 'creator'],
  'brand:edit': ['admin', 'manager'],
  comments: ['admin', 'manager'],
  'ab-results': ['admin', 'manager'],
  reports: ['admin', 'manager'],
  'ai-usage': ['admin'],
  team: ['admin'],
  profile: ['admin', 'manager', 'creator'],
};

export function can(role, permission) {
  if (!role || !permission) return false;
  return Boolean(PERMISSIONS[permission]?.includes(role));
}

export function getWorkspaceHome(role) {
  return WORKSPACE_HOME[role] || '/app/creator';
}
