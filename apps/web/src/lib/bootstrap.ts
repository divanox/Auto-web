import {
  createUser,
  findUserByEmail,
  listSites,
  promoteUserToPlatformAdmin,
  seedSiteFromPack,
} from '@autoweb/db';
import { smartMavenOrbitSeed } from '@autoweb/seed-smart-maven-orbit';

let bootstrapPromise: Promise<void> | null = null;

/**
 * Ensures the initial Platform Super-Admin exists (and optionally seeds a demo
 * tenant pack unless AUTOWEB_SEED_DEMO=false).
 */
export async function ensureBootstrapped(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const ownerEmail =
        process.env.AUTOWEB_ADMIN_EMAIL?.trim().toLowerCase() ||
        'admin@autoweb.local';
      const ownerPassword =
        process.env.AUTOWEB_ADMIN_PASSWORD?.trim() || 'ChangeMe123!';

      let owner = await findUserByEmail(ownerEmail);
      if (!owner) {
        await createUser({
          email: ownerEmail,
          name: 'Platform Super-Admin',
          password: ownerPassword,
          isPlatformAdmin: true,
        });
        owner = await findUserByEmail(ownerEmail);
      } else if (!owner.isPlatformAdmin) {
        await promoteUserToPlatformAdmin(owner.id);
      }

      const sites = await listSites();
      if (sites.length === 0 && process.env.AUTOWEB_SEED_DEMO !== 'false') {
        await seedSiteFromPack(smartMavenOrbitSeed, owner?.id);
      }
    })().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  return bootstrapPromise;
}
