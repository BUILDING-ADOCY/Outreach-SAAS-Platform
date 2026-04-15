import AppDataSource from './data-source';

async function revertMigration(): Promise<void> {
  await AppDataSource.initialize();
  await AppDataSource.undoLastMigration();
  await AppDataSource.destroy();
}

void revertMigration().catch(async (error: unknown) => {
  console.error(
    `Failed to revert migration: ${error instanceof Error ? error.message : String(error)}`,
  );

  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }

  process.exit(1);
});
