import "dotenv/config";

const botToken = process.env.BOT_TOKEN;
if (!botToken) {
  throw new Error("BOT_TOKEN is missing in .env");
}

export const config = {
  botToken,
  adminIds: (process.env.ADMIN_IDS ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .map(Number),
};
