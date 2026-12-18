import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { saveActivity, getActivities, exportBackup, importBackup, clearAllData, saveProfile, getProfile, validateBackup } from '../src/lib/db';

describe('IndexedDB + backup', () => {
  it('salva, exporta, limpa e importa', async () => {
    await saveActivity({ id: 'a1', type: 'run', title: 'Corrida', startedAt: 1, endedAt: 2, durationSec: 60, distanceM: 200 });
    await saveProfile({ name: 'Teste', goals: [], preferences: [], footballLevel: 'iniciante' });
    const backup = JSON.parse(JSON.stringify(await exportBackup()));
    expect(backup.activities).toHaveLength(1);
    await clearAllData();
    expect(await getActivities()).toHaveLength(0);
    await importBackup(backup, 'replace');
    expect(await getActivities()).toHaveLength(1);
    expect((await getProfile())?.name).toBe('Teste');
  });
  it('rejeita arquivo inválido', () => {
    expect(() => validateBackup({ foo: 1 })).toThrow();
    expect(() => validateBackup({ app: 'quirino-fit', version: 1, activities: [{}], plans: [] })).toThrow();
  });
});
