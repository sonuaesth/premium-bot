export type PremiumPlan = {
  id: string;
  title: string;
  months: number;
  priceLabel: string;
};

export const premiumPlans: PremiumPlan[] = [
  {
    id: "premium_3",
    title: "Telegram Premium - 3 месяца",
    months: 3,
    priceLabel: "1499 RUB",
  },
  {
    id: "premium_6",
    title: "Telegram Premium - 6 месяцев",
    months: 6,
    priceLabel: "2799 RUB",
  },
  {
    id: "premium_12",
    title: "Telegram Premium - 12 месяцев",
    months: 12,
    priceLabel: "4999 RUB",
  },
];
