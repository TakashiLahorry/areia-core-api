import { UserRole } from '../enums/user-role.enum';

/** Ações por recurso do painel administrativo */
export type PanelAction = 'view' | 'create' | 'edit' | 'delete';

/** Chaves alinhadas às áreas do painel (rotas /admin/...) */
export type PanelFeatureKey =
  | 'dashboard'
  | 'categories'
  | 'products'
  | 'clients'
  | 'orders'
  | 'pdv'
  | 'finance'
  | 'payments'
  | 'receipts'
  | 'settings';

export type PanelPermissions = Partial<
  Record<PanelFeatureKey, Partial<Record<PanelAction, boolean>>>
>;

export const PANEL_FEATURE_KEYS: PanelFeatureKey[] = [
  'dashboard',
  'categories',
  'products',
  'clients',
  'orders',
  'pdv',
  'finance',
  'payments',
  'receipts',
  'settings',
];

export function isTenantAdminRole(role: UserRole | string | undefined | null): boolean {
  return role === UserRole.TENANT_ADMIN || role === 'tenant_admin';
}

export function sanitizePanelPermissions(
  input: unknown,
): PanelPermissions | null {
  if (input == null || typeof input !== 'object') return null;
  const out: PanelPermissions = {};
  for (const key of PANEL_FEATURE_KEYS) {
    const block = (input as Record<string, unknown>)[key];
    if (block == null || typeof block !== 'object') continue;
    const actions: Partial<Record<PanelAction, boolean>> = {};
    for (const a of ['view', 'create', 'edit', 'delete'] as PanelAction[]) {
      if (typeof (block as Record<string, unknown>)[a] === 'boolean') {
        actions[a] = (block as Record<string, boolean>)[a];
      }
    }
    if (Object.keys(actions).length > 0) {
      out[key] = actions;
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}
