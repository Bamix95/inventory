import "dotenv/config";

const requireEnv = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;

  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }

  return value;
};

export const env = {
  port: Number(requireEnv("PORT", "4000")),
  nodeEnv: requireEnv("NODE_ENV"),
  databaseUrl: requireEnv("DATABASE_URL"),
};