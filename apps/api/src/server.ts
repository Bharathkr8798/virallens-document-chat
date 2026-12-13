import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { migrate } from "./db/migrate.js";
import { startDocumentWorker } from "./jobs/documentProcessor.js";
import { ensureStorageRoot } from "./services/storage/index.js";

async function main() {
  await ensureStorageRoot();
  await migrate();
  startDocumentWorker();

  const app = createApp();
  app.listen(env.port, env.host, () => {
    console.log(`API listening on http://${env.host}:${env.port}`);
  });
}

main().catch((error) => {
  console.error("Failed to start API", error);
  process.exit(1);
});
