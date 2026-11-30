import { getSupabaseRoles, saveSupabaseRoles, getSupabaseUsers, saveSupabaseUser } from './supabaseDb';

export const SUPER_ADMIN_EMAIL = (
  ((import.meta as any).env?.VITE_SUPER_ADMIN_EMAIL as string | undefined) ||
  'xmrezaul.karim998@gmail.com'
)
  .toLowerCase()
  .trim();

export function isSuperAdminEmail(email?: string | null): boolean {
  const cleanEmail = (email || '').toLowerCase().trim();
  return Boolean(cleanEmail && (cleanEmail === SUPER_ADMIN_EMAIL || cleanEmail === 'admin@raredreamsbd.com'));
}

export function isAdminOrSeller(user?: { role?: string | null; email?: string | null } | null): boolean {
  if (!user) return false;
  return user.role === 'admin' || user.role === 'seller' || isSuperAdminEmail(user.email);
}

/**
 * Checks if a given email is granted admin or seller role.
 */
export async function fetchUserRole(email: string, userUid?: string, existingRole?: string): Promise<'admin' | 'seller' | 'customer'> {
  const cleanEmail = (email || '').toLowerCase().trim();
  
  if (isSuperAdminEmail(cleanEmail)) {
    return 'admin';
  }

  // Check Supabase authorized roles list
  try {
    const roles = await getSupabaseRoles();
    const match = roles.find((r: any) => r.email && r.email.toLowerCase().trim() === cleanEmail);
    if (match && (match.role === 'admin' || match.role === 'seller')) {
      return match.role;
    }
  } catch (e) {
    console.warn("Could not check authorized roles:", e);
  }

  if (existingRole === 'admin' || existingRole === 'seller') {
    return existingRole;
  }

  // Check Supabase users list
  if (userUid || cleanEmail) {
    try {
      const users = await getSupabaseUsers();
      const u = users.find((x: any) => (userUid && x.uid === userUid) || (cleanEmail && x.email && x.email.toLowerCase() === cleanEmail));
      if (u && (u.role === 'admin' || u.role === 'seller')) {
        return u.role;
      }
    } catch (e) {
      console.warn("Could not check user role:", e);
    }
  }

  return 'customer';
}

/**
 * Assigns role to an email address in authorized roles
 */
export async function assignUserRoleByEmail(email: string, role: 'admin' | 'seller' | 'customer') {
  const cleanEmail = email.toLowerCase().trim();
  if (!cleanEmail) throw new Error("Email is required");

  const roles = await getSupabaseRoles();
  const existingIdx = roles.findIndex((r: any) => r.email && r.email.toLowerCase().trim() === cleanEmail);
  if (existingIdx !== -1) {
    roles[existingIdx].role = role;
    roles[existingIdx].updatedAt = new Date().toISOString();
  } else {
    roles.push({ email: cleanEmail, role, updatedAt: new Date().toISOString() });
  }
  await saveSupabaseRoles(roles);

  // Update matching user if found
  try {
    const users = await getSupabaseUsers();
    const userMatch = users.find((u: any) => u.email && u.email.toLowerCase().trim() === cleanEmail);
    if (userMatch) {
      await saveSupabaseUser({ ...userMatch, role });
    }
  } catch {}
}

/**
 * Revokes role from an email address
 */
export async function revokeUserRoleByEmail(email: string) {
  const cleanEmail = email.toLowerCase().trim();
  if (!cleanEmail) return;

  const roles = await getSupabaseRoles();
  const filtered = roles.filter((r: any) => r.email && r.email.toLowerCase().trim() !== cleanEmail);
  await saveSupabaseRoles(filtered);

  try {
    const users = await getSupabaseUsers();
    const userMatch = users.find((u: any) => u.email && u.email.toLowerCase().trim() === cleanEmail);
    if (userMatch) {
      await saveSupabaseUser({ ...userMatch, role: 'customer' });
    }
  } catch {}
}

