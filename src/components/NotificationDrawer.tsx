"use client";

import { useEffect } from "react";
import {
  Bell,
  CheckCheck,
  Flame,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { NotificationItem } from "@/types/flexpay";

interface NotificationDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onSelect: (item: NotificationItem) => void;
}

const CATEGORY_META: Record<
  NotificationItem["category"],
  { icon: React.ComponentType<{ className?: string }>; bg: string }
> = {
  payment: { icon: Wallet, bg: "bg-emerald-50 text-emerald-600" },
  request: { icon: Users, bg: "bg-amber-50 text-amber-600" },
  privacy: { icon: ShieldCheck, bg: "bg-sky-50 text-sky-600" },
  streak: { icon: Flame, bg: "bg-[#FFEDE3] text-[#FF5200]" },
  family: { icon: Users, bg: "bg-indigo-50 text-indigo-600" },
  order: { icon: ShoppingBag, bg: "bg-[#FFF2EA] text-[#D94700]" },
};

export function NotificationDrawer({
  open,
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  onSelect,
}: NotificationDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
        aria-label="Close notifications"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-sm flex-col border-l border-[#F2E6E0] bg-[#FFFDFC] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#F2E6E0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF2EA] text-[#FF5200]">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Notifications
              </h2>
              <p className="text-[11px] text-slate-500">
                {unreadCount > 0
                  ? `${unreadCount} unread · Live updates`
                  : "All caught up · Live updates"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications drawer"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-[#FFF2EA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Actions */}
        {notifications.length > 0 && (
          <div className="flex items-center justify-between border-b border-[#F2E6E0] bg-[#FFF8F5] px-5 py-2 text-[11px] font-semibold">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-[#FF5200] hover:text-[#D94700]"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF2EA] text-[#FF5200]">
                <Bell className="h-5 w-5" />
              </div>
              <div className="mt-3 text-sm font-bold text-slate-900">
                No notifications yet
              </div>
              <p className="mt-1 max-w-[220px] text-xs text-slate-500">
                Place an order, request funds, or update privacy settings to see
                live alerts here.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifications.map((item) => {
                const meta = CATEGORY_META[item.category] ?? CATEGORY_META.order;
                const Icon = meta.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onMarkRead(item.id);
                      onSelect(item);
                    }}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                      item.read
                        ? "border-[#F2E6E0] bg-white hover:bg-[#FFF8F5]"
                        : "border-[#F2D8C9] bg-[#FFF7F2] shadow-2xs hover:bg-[#FFEDE3]/70"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.bg}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {item.title}
                        </span>
                        {!item.read && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#FF5200]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                        {item.message}
                      </p>
                      <div className="mt-1.5 text-[10px] font-medium text-slate-400">
                        {item.timestamp}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
