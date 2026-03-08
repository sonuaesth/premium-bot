import { premiumPlans } from "../data/plans";

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "fulfilled"
  | "cancelled";

export type Order = {
  id: string;
  telegramUserId: number;
  username?: string | undefined;
  planId: string;
  planTitle: string;
  months: number;
  amountLabel: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

const orders = new Map<string, Order>();

function generateOrderId(): string {
  return `ORD-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export function createOrder(params: {
  telegramUserId: number;
  username?: string;
  planId: string;
}): Order {
  const plan = premiumPlans.find((plan) => plan.id === params.planId);
  if (!plan) {
    throw new Error("Plan not found");
  }
  const now = new Date().toISOString();
  const order: Order = {
    id: generateOrderId(),
    telegramUserId: params.telegramUserId,
    username: params.username,
    planId: plan.id,
    planTitle: plan.title,
    months: plan.months,
    amountLabel: plan.priceLabel,
    status: "pending_payment",
    createdAt: now,
    updatedAt: now,
  };
  orders.set(order.id, order);
  return order;
}

export function getUserOrders(telegramUserId: number): Order[] {
  return [...orders.values()]
    .filter((order) => order.telegramUserId === telegramUserId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getOrderById(orderId: string): Order | undefined {
  return orders.get(orderId);
}

export function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Order | undefined {
  const order = orders.get(orderId);
  if (!order) return undefined;

  const updated: Order = {
    ...order,
    status,
    updatedAt: new Date().toISOString(),
  };

  orders.set(orderId, updated);
  return updated;
}
