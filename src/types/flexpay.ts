export type UserRole = "student" | "parent";

export type ScreenId =
  | "overview"
  | "order"
  | "transactions"
  | "family"
  | "privacy"
  | "pilot";

export type PaymentMode =
  | "flexpay_full"
  | "flexpay_upi"
  | "flexpay_cod"
  | "flexpay_upi_cash"
  | "upi_cash"
  | "parent_pay_order"
  | "personal_upi"
  | "cod";

export type PhaseTag = "MVP" | "Phase 2" | "Phase 3" | "Standard";

export interface Profile {
  id: string;
  role: UserRole;
  fullName: string;
  initials: string;
  email: string;
  campus: string;
  verifiedSwiggy: boolean;
}

export interface FamilyBudget {
  availableBalance: number;
  monthlyLimit: number;
  weeklyLimit: number;
  perOrderLimit: number;
  monthlySpent: number;
  weeklySpent: number;
  totalContributed: number;
  requirePerOrderApproval: boolean;
  allowancePaused: boolean;
}

export interface PrivacySettings {
  shareRestaurantName: boolean;
  shareFoodItems: boolean;
  shareFoodCategory: boolean;
  shareOrderTotal: boolean;
  parentAcknowledged: boolean;
  updatedByStudentAt: string;
  parentAcknowledgedAt: string | null;
}

export interface ContributionRequest {
  id: string;
  refCode: string;
  requestType: "top_up" | "order_payment";
  amount: number;
  note: string;
  status: "pending" | "approved" | "declined";
  createdAt: string;
  orderSummary?: {
    restaurantName: string;
    itemSummary: string;
    orderTotal: number;
  };
}

export interface TransactionRecord {
  id: string;
  txCode: string;
  txType:
    | "food_order"
    | "parent_contribution"
    | "request_approved"
    | "request_declined"
    | "parent_paid_order"
    | "refund";
  title: string;
  restaurantName: string | null;
  itemSummary: string | null;
  foodCategory: "Vegetarian" | "Non-vegetarian" | "Mixed" | null;
  orderTotal: number | null;
  familyAmount: number;
  studentUpiAmount: number;
  studentCashAmount: number;
  direction: "debit" | "credit" | "neutral";
  status: "Completed" | "Added" | "Pending" | "Refunded" | "Declined";
  refundable: boolean;
  displayDate: string;
  createdAt: string;
  paymentMode?: PaymentMode;
  phaseTag?: PhaseTag;
  swiggyTrackUrl?: string | null;
}

export interface FamilyLinkInfo {
  id: string;
  status: "connected" | "paused" | "pending";
  invitedAt: string;
  acceptedAt: string | null;
  student: Profile;
  parent: Profile;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  category: "payment" | "request" | "privacy" | "streak" | "family" | "order";
  audience: UserRole | "both";
  targetScreen?: ScreenId;
  targetRole?: UserRole;
}

export interface AuthSession {
  userId: string;
  fullName: string;
  initials: string;
  email: string;
  role: UserRole;
  campus: string;
  provider: "supabase" | "demo";
  signedInAt: string;
}

export interface StreakState {
  currentOrders: number;
  freeDeliveryCredits: number;
  totalDeliverySaved: number;
  bonusUnlocked: boolean;
  lastRewardLabel: string | null;
}

export interface AppState {
  persistenceMode: "supabase" | "demo-local";
  familyLink: FamilyLinkInfo;
  budget: FamilyBudget;
  privacy: PrivacySettings;
  pendingRequests: ContributionRequest[];
  transactions: TransactionRecord[];
  lastApprovedBanner: {
    amount: number;
    requestType: "top_up" | "order_payment";
    refCode: string;
  } | null;
  notificationCount: number;
  notifications: NotificationItem[];
  streak: StreakState;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantRating: number;
  deliveryTime: string;
  cuisine: string;
  name: string;
  description: string;
  price: number;
  category: "Vegetarian" | "Non-vegetarian";
  emoji: string;
  featured?: boolean;
  source: "demo" | "swiggy_mcp";
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export interface SwiggyMcpStatus {
  connected: boolean;
  endpoint: string;
  userLabel?: string;
  expiresAt?: string;
  configuredClientId: boolean;
  mode: "live" | "demo_fallback";
}
