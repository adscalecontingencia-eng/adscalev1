// Which section permission (support_users.permissions) a staff page needs.
// Collaborators (role "support") may only open pages whose permission they have;
// admins open everything. Pages not listed fall back to their first path segment.
const PATH_PERMISSION_ALIASES: Record<string, string> = {
  'central-suporte': 'support',
  'ads-dashboard': 'meta',
  'admin-marketplace': 'marketplace',
};

// Personal pages every signed-in collaborator may open.
const ALWAYS_ALLOWED = new Set(['notification-settings', 'perfil']);

export function permissionForPath(pathname: string): string {
  const seg = pathname.replace(/^\/+/, '').split('/')[0] || 'dashboard';
  return PATH_PERMISSION_ALIASES[seg] ?? seg;
}

export function canStaffOpen(
  user: { role?: string; permissions?: string[] } | null | undefined,
  pathname: string,
): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role !== 'support') return false;
  const seg = pathname.replace(/^\/+/, '').split('/')[0];
  if (ALWAYS_ALLOWED.has(seg)) return true;
  return (user.permissions ?? []).includes(permissionForPath(pathname));
}
