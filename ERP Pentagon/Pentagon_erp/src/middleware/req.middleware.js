import { logger } from "../config/logger.js";
const reqLogger = (req, res, next) => {
  logger.debug(`[${req.method}] ${req.path}`);
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info(
      `[${req.method}] ${req.path} - status: ${res.statusCode} - ${duration}ms`,
    );
  });

  next();
};

export { reqLogger };
