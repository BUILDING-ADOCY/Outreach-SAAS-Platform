import AppDataSource from './data-source';

async function runMigrations(): Promise<void> {
  await AppDataSource.initialize();
  await AppDataSource.runMigrations();
  await AppDataSource.destroy();
}

void runMigrations().catch(async (error: unknown) => {
  console.error(
    `Failed to run migrations: ${error instanceof Error ? error.message : String(error)}`,
  );

  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }

  process.exit(1);
});
