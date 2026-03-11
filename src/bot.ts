import { Telegraf, Markup, session, Context } from "telegraf";
import { config } from "./config";
import { premiumPlans } from "./data/plans";
import {
  createOrder,
  getUserOrders,
  getOrderById,
  updateOrderStatus,
} from "./services/orderService";
import { BotSession } from "./types/session";

type MyContext = Context & {
  session: BotSession;
};

const bot = new Telegraf<MyContext>(config.botToken);

bot.use(
  session({
    defaultSession: () => ({}),
  }),
);

function isAdmin(userId?: number): boolean {
  if (!userId) return false;
  return config.adminIds.includes(userId);
}

function mainMenu() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("⭐ Купить Telegram Premium", "open_premium_menu")],
    [Markup.button.callback("📦 Мой последний заказ", "my_last_order")],
  ]);
}

function premiumMenu() {
  return Markup.inlineKeyboard([
    ...premiumPlans.map((plan) => [
      Markup.button.callback(
        `${plan.title} — ${plan.priceLabel}`,
        `buy_${plan.id}`,
      ),
    ]),
    [Markup.button.callback("⬅️ Назад", "back_to_main")],
  ]);
}

bot.start(async (ctx) => {
  const firstName = ctx.from?.first_name ?? "друг";

  await ctx.reply(
    `Привет, ${firstName}!\n\n` +
      `Это тестовый бот продажи Telegram Premium.\n` +
      `Сейчас оплата работает как заглушка: заказ создаётся, но реальная оплата и выдача не выполняются.`,
    mainMenu(),
  );
});

bot.command("menu", async (ctx) => {
  await ctx.reply("Главное меню:", mainMenu());
});

bot.action("open_premium_menu", async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.editMessageText(
    "Выбери тариф для Telegram Premium:",
    premiumMenu(),
  );
});

bot.action("back_to_main", async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.editMessageText("Главное меню:", mainMenu());
});
for (const plan of premiumPlans) {
  bot.action(`buy_${plan.id}`, async (ctx) => {
    await ctx.answerCbQuery();

    const userId = ctx.from?.id;
    if (!userId) {
      await ctx.reply("Не удалось определить пользователя.");
      return;
    }

    const username = ctx.from?.username;
    const order = await createOrder({
      telegramUserId: userId,
      ...(username !== undefined ? { username } : {}),
      planId: plan.id,
    });

    ctx.session.lastOrderId = order.id;

    await ctx.reply(
      `🧾 Заказ создан\n\n` +
        `Номер: ${order.id}\n` +
        `Тариф: ${order.planTitle}\n` +
        `Сумма: ${order.amountLabel}\n` +
        `Статус: ${order.status}\n\n` +
        `Сейчас это тестовый режим.\n` +
        `На следующем этапе сюда можно подключить оплату.`,
      Markup.inlineKeyboard([
        [
          Markup.button.callback(
            "💳 Оплатить (заглушка)",
            `pay_stub_${order.id}`,
          ),
        ],
        [
          Markup.button.callback(
            "📦 Проверить заказ",
            `check_order_${order.id}`,
          ),
        ],
      ]),
    );
  });
}

bot.action(/pay_stub_(.+)/, async (ctx) => {
  await ctx.answerCbQuery();

  const orderId = ctx.match[1];
  if (!orderId) {
    await ctx.reply("Некорректный идентификатор заказа.");
    return;
  }
  const order = await getOrderById(orderId);

  if (!order) {
    await ctx.reply("Заказ не найден.");
    return;
  }

  await ctx.reply(
    `💳 Оплата пока не подключена.\n\n` +
      `Заказ ${order.id} остаётся в статусе: ${order.status}\n` +
      `Позже сюда можно добавить Telegram Stars, webhook или другой официальный способ оплаты.`,
  );
});

bot.action(/check_order_(.+)/, async (ctx) => {
  await ctx.answerCbQuery();

  const orderId = ctx.match[1];
  if (!orderId) {
    await ctx.reply("Некорректный идентификатор заказа.");
    return;
  }
  const order = await getOrderById(orderId);

  if (!order) {
    await ctx.reply("Заказ не найден.");
    return;
  }

  await ctx.reply(
    `📦 Статус заказа\n\n` +
      `Номер: ${order.id}\n` +
      `Тариф: ${order.planTitle}\n` +
      `Статус: ${order.status}\n` +
      `Создан: ${order.createdAt}`,
  );
});

bot.action("my_last_order", async (ctx) => {
  await ctx.answerCbQuery();

  const userId = ctx.from?.id;
  if (!userId) {
    await ctx.reply("Не удалось определить пользователя.");
    return;
  }

  const orders = await getUserOrders(userId);
  const lastOrder = orders[0];

  if (!lastOrder) {
    await ctx.reply("У тебя пока нет заказов.");
    return;
  }

  await ctx.reply(
    `📦 Последний заказ\n\n` +
      `Номер: ${lastOrder.id}\n` +
      `Тариф: ${lastOrder.planTitle}\n` +
      `Сумма: ${lastOrder.amountLabel}\n` +
      `Статус: ${lastOrder.status}`,
  );
});

// Админская команда для теста:
// /mark_paid ORD-...
bot.command("mark_paid", async (ctx) => {
  const userId = ctx.from?.id;
  console.log("FROM ID:", ctx.from?.id);
  console.log("ADMIN IDS:", config.adminIds);
  if (!isAdmin(userId)) {
    await ctx.reply("Недостаточно прав.");
    return;
  }
  const text = ctx.message && "text" in ctx.message ? ctx.message.text : "";
  const [, orderId] = text.split(" ");

  if (!orderId) {
    await ctx.reply("Использование: /mark_paid ORDER_ID");
    return;
  }

  const updated = await updateOrderStatus(orderId, "paid");
  if (!updated) {
    await ctx.reply("Заказ не найден.");
    return;
  }

  await ctx.reply(
    `✅ Заказ обновлён\n\n` +
      `Номер: ${updated.id}\n` +
      `Статус: ${updated.status}`,
  );
});
// Админская команда для теста:
// /fulfill ORD-...
bot.command("fulfill", async (ctx) => {
  const userId = ctx.from?.id;
  if (!isAdmin(userId)) {
    await ctx.reply("Недостаточно прав.");
    return;
  }

  const text = ctx.message && "text" in ctx.message ? ctx.message.text : "";
  const [, orderId] = text.split(" ");

  if (!orderId) {
    await ctx.reply("Использование: /fulfill ORDER_ID");
    return;
  }

  const order = await getOrderById(orderId);
  if (!order) {
    await ctx.reply("Заказ не найден.");
    return;
  }

  if (order.status !== "paid") {
    await ctx.reply("Сначала переведи заказ в статус paid.");
    return;
  }

  const updated = await updateOrderStatus(orderId, "fulfilled");
  if (!updated) {
    await ctx.reply("Не удалось обновить заказ.");
    return;
  }

  await ctx.reply(
    `🎁 Тестовая выдача выполнена\n\n` +
      `Номер: ${updated.id}\n` +
      `Статус: ${updated.status}`,
  );
});

bot.catch((err, ctx) => {
  console.error("Bot error:", err);
  ctx.reply("Произошла ошибка. Попробуй ещё раз.");
});

bot.launch().then(() => {
  console.log("Telegram bot started");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
