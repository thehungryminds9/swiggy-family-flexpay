import {
  AppState,
  ContributionRequest,
  MenuItem,
  TransactionRecord,
} from "@/types/flexpay";

export const DEMO_IDS = {
  studentId: "11111111-1111-4111-8111-111111111111",
  parentId: "22222222-2222-4222-8222-222222222222",
  familyLinkId: "33333333-3333-4333-8333-333333333333",
};

export const STANDARD_DELIVERY_FEE = 40;
export const STREAK_FREE_DELIVERY_TARGET = 3;
export const STREAK_BONUS_TARGET = 5;

export const INITIAL_APP_STATE: AppState = {
  persistenceMode: "demo-local",
  familyLink: {
    id: DEMO_IDS.familyLinkId,
    status: "connected",
    invitedAt: "2026-12-05T10:00:00.000Z",
    acceptedAt: "2026-12-05T10:12:00.000Z",
    student: {
      id: DEMO_IDS.studentId,
      role: "student",
      fullName: "Aanya Mehta",
      initials: "AM",
      email: "aanya.mehta@campus.demo",
      campus: "Marwadi University",
      verifiedSwiggy: true,
    },
    parent: {
      id: DEMO_IDS.parentId,
      role: "parent",
      fullName: "Rahul Mehta",
      initials: "RM",
      email: "rahul.mehta@family.demo",
      campus: "Ahmedabad",
      verifiedSwiggy: true,
    },
  },
  budget: {
    availableBalance: 1200,
    monthlyLimit: 2000,
    weeklyLimit: 500,
    perOrderLimit: 350,
    monthlySpent: 800,
    weeklySpent: 210,
    totalContributed: 2000,
    requirePerOrderApproval: false,
    allowancePaused: false,
  },
  privacy: {
    shareRestaurantName: false,
    shareFoodItems: false,
    shareFoodCategory: false,
    shareOrderTotal: false,
    parentAcknowledged: true,
    updatedByStudentAt: "2026-12-05T10:15:00.000Z",
    parentAcknowledgedAt: "2026-12-05T10:20:00.000Z",
  },
  pendingRequests: [],
  transactions: [
    {
      id: "tx-1",
      txCode: "FLEX-2408",
      txType: "food_order",
      title: "Food order",
      restaurantName: "Campus Bowl Co.",
      itemSummary: "Paneer Tikka Rice Bowl",
      foodCategory: "Vegetarian",
      orderTotal: 350,
      familyAmount: 250,
      studentUpiAmount: 100,
      studentCashAmount: 0,
      direction: "debit",
      status: "Completed",
      refundable: true,
      displayDate: "Today, 12:42 PM",
      createdAt: "2026-12-19T07:12:00.000Z",
      paymentMode: "flexpay_upi",
      phaseTag: "MVP",
    },
    {
      id: "tx-2",
      txCode: "ADD-1182",
      txType: "parent_contribution",
      title: "Parent contribution",
      restaurantName: null,
      itemSummary: "Parent contribution",
      foodCategory: null,
      orderTotal: null,
      familyAmount: 500,
      studentUpiAmount: 0,
      studentCashAmount: 0,
      direction: "credit",
      status: "Added",
      refundable: false,
      displayDate: "Yesterday, 7:15 PM",
      createdAt: "2026-12-18T13:45:00.000Z",
    },
    {
      id: "tx-3",
      txCode: "FLEX-2371",
      txType: "food_order",
      title: "Food order",
      restaurantName: "Roll House",
      itemSummary: "Paneer Kathi Roll",
      foodCategory: "Vegetarian",
      orderTotal: 240,
      familyAmount: 180,
      studentUpiAmount: 60,
      studentCashAmount: 0,
      direction: "debit",
      status: "Completed",
      refundable: true,
      displayDate: "16 Dec, 8:10 PM",
      createdAt: "2026-12-16T14:40:00.000Z",
      paymentMode: "flexpay_upi",
      phaseTag: "MVP",
    },
  ],
  lastApprovedBanner: null,
  notificationCount: 2,
  notifications: [
    {
      id: "notif-1",
      title: "1 order away from Free Delivery",
      message:
        "You're on a 2-order streak! Fulfill 1 more order (UPI, COD, or FlexPay) to unlock Free Delivery (−₹40).",
      timestamp: "Today, 1:05 PM",
      read: false,
      category: "streak",
      audience: "both",
      targetScreen: "order",
    },
    {
      id: "notif-2",
      title: "Family link active with Rahul Mehta",
      message:
        "Weekly limit ₹500 · Monthly limit ₹2,000. Privacy controls are enabled and acknowledged.",
      timestamp: "Yesterday, 7:15 PM",
      read: false,
      category: "family",
      audience: "student",
      targetScreen: "family",
      targetRole: "student",
    },
    {
      id: "notif-3",
      title: "Parent contribution received",
      message: "₹500 was added to your Family FlexPay demo balance.",
      timestamp: "Yesterday, 7:15 PM",
      read: true,
      category: "payment",
      audience: "student",
      targetScreen: "transactions",
      targetRole: "student",
    },
    {
      id: "notif-4",
      title: "Family link connected with Aanya Mehta",
      message:
        "You are linked as Parent / Guardian. Optional food details follow student privacy consent.",
      timestamp: "Yesterday, 7:15 PM",
      read: false,
      category: "family",
      audience: "parent",
      targetScreen: "family",
      targetRole: "parent",
    },
  ],
  streak: {
    currentOrders: 2,
    freeDeliveryCredits: 0,
    totalDeliverySaved: 40,
    bonusUnlocked: false,
    lastRewardLabel: null,
  },
};

export const DEMO_MENU_ITEMS: MenuItem[] = [
  {
    id: "item-paneer-bowl",
    restaurantId: "rest-campus-bowl",
    restaurantName: "Campus Bowl Co.",
    restaurantRating: 4.4,
    deliveryTime: "24 mins",
    cuisine: "Healthy Bowls · North Indian",
    name: "Paneer Tikka Rice Bowl",
    description:
      "A filling rice bowl with paneer tikka, fresh vegetables and house dressing.",
    price: 350,
    category: "Vegetarian",
    emoji: "🥗",
    featured: true,
    source: "demo",
  },
  {
    id: "item-kathi-roll",
    restaurantId: "rest-roll-house",
    restaurantName: "Roll House",
    restaurantRating: 4.2,
    deliveryTime: "19 mins",
    cuisine: "Rolls · Fast Bites",
    name: "Paneer Kathi Roll Combo",
    description:
      "Smoky tandoori paneer wrapped in flaky paratha with mint chutney & masala chaas.",
    price: 240,
    category: "Vegetarian",
    emoji: "🌯",
    source: "demo",
  },
  {
    id: "item-dal-thali",
    restaurantId: "rest-ghar-ka-tadka",
    restaurantName: "Ghar Ka Tadka",
    restaurantRating: 4.5,
    deliveryTime: "28 mins",
    cuisine: "Home-style · Thalis",
    name: "Homestyle Dal Makhani Thali",
    description:
      "Slow-cooked dal makhani, jeera rice, 3 phulkas, salad and gulab jamun.",
    price: 280,
    category: "Vegetarian",
    emoji: "🍛",
    source: "demo",
  },
  {
    id: "item-chicken-biryani",
    restaurantId: "rest-hostel-spice",
    restaurantName: "Hostel Spice Kitchen",
    restaurantRating: 4.3,
    deliveryTime: "31 mins",
    cuisine: "Biryani · Mughlai",
    name: "Hyderabadi Chicken Dum Biryani",
    description:
      "Aromatic basmati rice layered with spiced chicken, served with raita and salan.",
    price: 320,
    category: "Non-vegetarian",
    emoji: "🍲",
    source: "demo",
  },
  {
    id: "item-cold-coffee",
    restaurantId: "rest-campus-bowl",
    restaurantName: "Campus Bowl Co.",
    restaurantRating: 4.4,
    deliveryTime: "24 mins",
    cuisine: "Beverages · Café",
    name: "Classic Cold Coffee",
    description: "Chilled espresso blend with creamy milk and cocoa dust.",
    price: 110,
    category: "Vegetarian",
    emoji: "🥤",
    source: "demo",
  },
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTimestampLabel(): string {
  const now = new Date();
  return `Today, ${now.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })}`;
}

export function formatSignedINR(
  amount: number,
  direction: TransactionRecord["direction"],
  status?: TransactionRecord["status"]
): string {
  if (amount === 0 || status === "Declined" || direction === "neutral") {
    return `${formatINR(amount)}`;
  }
  return `${direction === "credit" ? "+" : "−"}${formatINR(amount)}`;
}

export function getParentVisibleRequestNote(
  req: ContributionRequest,
  privacy: AppState["privacy"]
): string {
  if (req.requestType !== "order_payment" || !req.orderSummary) {
    return "One-time food budget support";
  }
  if (!privacy.parentAcknowledged) {
    return "Order payment request · Details hidden per student privacy";
  }
  const parts: string[] = [];
  if (privacy.shareRestaurantName && req.orderSummary.restaurantName) {
    parts.push(req.orderSummary.restaurantName);
  }
  if (privacy.shareFoodItems && req.orderSummary.itemSummary) {
    parts.push(req.orderSummary.itemSummary);
  }
  if (privacy.shareOrderTotal && req.orderSummary.orderTotal) {
    parts.push(`Order total ${formatINR(req.orderSummary.orderTotal)}`);
  }
  return parts.length > 0
    ? parts.join(" · ")
    : "Order payment request · Details hidden per student privacy";
}

export function getParentVisibleDetail(
  tx: TransactionRecord,
  privacy: AppState["privacy"]
): string {
  if (tx.txType === "parent_contribution") return "Parent contribution";
  if (tx.txType === "request_approved") return "Approved top-up request";
  if (tx.txType === "request_declined" || tx.status === "Declined") {
    return "Contribution request declined (no money added)";
  }
  if (tx.txType === "refund") return "Simulated refund credited";

  // Both `food_order` and `parent_paid_order` strictly honor student privacy consent
  if (!privacy.parentAcknowledged) {
    return tx.txType === "parent_paid_order"
      ? "Parent-paid order · Optional details hidden"
      : "Optional food details hidden";
  }

  const parts: string[] = [];
  if (privacy.shareRestaurantName && tx.restaurantName) {
    parts.push(tx.restaurantName);
  }
  if (privacy.shareFoodItems && tx.itemSummary) {
    parts.push(tx.itemSummary);
  }
  if (privacy.shareFoodCategory && tx.foodCategory) {
    parts.push(tx.foodCategory);
  }
  if (privacy.shareOrderTotal && tx.orderTotal !== null) {
    parts.push(`Order total ${formatINR(tx.orderTotal)}`);
  }

  if (parts.length === 0) {
    return tx.txType === "parent_paid_order"
      ? "Parent-paid order · Optional details hidden"
      : "Optional food details hidden";
  }
  return parts.join(" · ");
}

export function getStudentVisibleDetail(tx: TransactionRecord): string {
  if (tx.txType === "parent_contribution") return "Parent contribution";
  if (tx.txType === "request_approved") return "Approved top-up request";
  if (tx.txType === "request_declined" || tx.status === "Declined") {
    return "Contribution request declined";
  }
  if (tx.txType === "refund") return "Simulated refund credited";

  const parts = [tx.restaurantName, tx.itemSummary, tx.foodCategory].filter(
    Boolean
  );
  return (
    parts.join(" · ") ||
    (tx.txType === "parent_paid_order" ? "Parent-paid order" : "Food order")
  );
}

export function makeCode(prefix: string): string {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `${prefix}-${num}`;
}
