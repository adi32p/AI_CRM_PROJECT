import { createApp } from "./app";
import { assertRequiredEnv, env } from "./config/env";
import { logger } from "./utils/logger";

assertRequiredEnv();

const app = createApp();

app.listen(env.port, () => {
  logger.info(`AI CRM Importer backend listening on port ${env.port}`, {
    env: env.nodeEnv,
  });
});
