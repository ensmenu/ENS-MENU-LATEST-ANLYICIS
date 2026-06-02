"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import type { ColDef, ICellRendererParams } from "ag-grid-community";
import {
  IoArrowBack,
  IoRefreshOutline,
  IoSearchOutline,
} from "react-icons/io5";
import {
  FaCheckCircle,
  FaClock,
  FaCreditCard,
  FaTimesCircle,
  FaWallet,
} from "react-icons/fa";
import CardDashBoard from "@/components/Card/CardDashBoard";
import DataTable from "@/components/Custom/DataTable";
import { DemoDataBanner } from "@/components/Admin/AdminAnalyticsWidgets";
import {
  fetchAdminPayments,
  formatPaymentAmount,
  formatPaymentDate,
} from "@/lib/fetchAdminPayments";
import type {
  AdminPaymentsPeriod,
  AdminPaymentStatus,
  AdminPaymentStatusFilter,
  AdminPaymentTransaction,
} from "@/types/AdminPayment";

const STATUS_FILTERS: AdminPaymentStatusFilter[] = [
  "all",
  "success",
  "pending",
  "failed",
  "cancelled",
  "refunded",
];

const PERIODS: AdminPaymentsPeriod[] = ["7d", "30d", "90d", "all"];

function statusTone(status: AdminPaymentStatus): string {
  switch (status) {
    case "success":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300";
    case "pending":
      return "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300";
    case "failed":
    case "cancelled":
      return "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300";
    case "refunded":
      return "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

export default function AdminPaymentsPage() {
  const locale = useLocale();
  const t = useTranslations("adminPayments");
  const router = useRouter();
  const textDir = locale === "ar" ? "rtl" : "ltr";

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] =
    useState<AdminPaymentStatusFilter>("all");
  const [period, setPeriod] = useState<AdminPaymentsPeriod>("30d");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [transactions, setTransactions] = useState<AdminPaymentTransaction[]>(
    [],
  );
  const [statistics, setStatistics] = useState<
    Awaited<ReturnType<typeof fetchAdminPayments>>["statistics"] | null
  >(null);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminPayments(locale, {
      page,
      limit: 10,
      status: statusFilter,
      period,
      search: searchQuery,
    });
    setTransactions(data.transactions);
    setStatistics(data.statistics);
    setTotalPages(data.pagination.totalPages);
    setIsDemo(Boolean(data._isDemoData));
    setLoading(false);
  }, [locale, page, period, searchQuery, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearch = () => {
    setPage(1);
    setSearchQuery(searchInput.trim());
  };

  const handleReset = () => {
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
  };

  const columnDefs = useMemo<ColDef<AdminPaymentTransaction>[]>(
    () => [
      {
        headerName: t("columns.orderId"),
        field: "orderId",
        minWidth: 150,
        cellRenderer: (params: ICellRendererParams<AdminPaymentTransaction>) => (
          <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
            {params.value}
          </span>
        ),
      },
      {
        headerName: t("columns.customer"),
        flex: 1,
        minWidth: 160,
        cellRenderer: (params: ICellRendererParams<AdminPaymentTransaction>) => {
          const row = params.data;
          if (!row) return null;
          return (
            <button
              type="button"
              className="text-start"
              onClick={() => router.push(`/admin/users/${row.userId}`)}
            >
              <span className="block font-medium text-primary hover:underline">
                {row.userName}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                {row.userEmail}
              </span>
            </button>
          );
        },
      },
      {
        headerName: t("columns.plan"),
        field: "planName",
        width: 80,
      },
      {
        headerName: t("columns.billing"),
        field: "billingCycle",
        width: 100,
        cellRenderer: (params: ICellRendererParams<AdminPaymentTransaction>) =>
          t(`billing.${params.value as string}`),
      },
      {
        headerName: t("columns.amount"),
        field: "amount",
        width: 120,
        cellRenderer: (params: ICellRendererParams<AdminPaymentTransaction>) => {
          const row = params.data;
          if (!row) return null;
          return (
            <span className="font-semibold tabular-nums">
              {formatPaymentAmount(row.amount, row.currency)}
            </span>
          );
        },
      },
      {
        headerName: t("columns.method"),
        field: "method",
        width: 120,
        cellRenderer: (params: ICellRendererParams<AdminPaymentTransaction>) => {
          const method = params.value as string | undefined;
          if (!method || method === "unknown") {
            return <span className="text-slate-400">—</span>;
          }
          return t(`method.${method}`);
        },
      },
      {
        headerName: t("columns.status"),
        field: "status",
        width: 110,
        cellRenderer: (params: ICellRendererParams<AdminPaymentTransaction>) => {
          const status = params.value as AdminPaymentStatus;
          return (
            <span
              className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${statusTone(status)}`}
            >
              {t(`status.${status}`)}
            </span>
          );
        },
      },
      {
        headerName: t("columns.gateway"),
        field: "gateway",
        width: 100,
        hide: true,
      },
      {
        headerName: t("columns.date"),
        field: "createdAt",
        width: 150,
        cellRenderer: (params: ICellRendererParams<AdminPaymentTransaction>) =>
          formatPaymentDate(params.value as string, locale),
      },
    ],
    [locale, router, t],
  );

  const statCards = statistics
    ? [
        {
          id: "revenue",
          label: t("stats.totalRevenue"),
          value: formatPaymentAmount(
            statistics.totalRevenue,
            statistics.currency,
          ),
          icon: FaWallet,
          color: "emerald",
        },
        {
          id: "month",
          label: t("stats.revenueThisMonth"),
          value: formatPaymentAmount(
            statistics.revenueThisMonth,
            statistics.currency,
          ),
          icon: FaCreditCard,
          color: "primary",
        },
        {
          id: "success",
          label: t("stats.successful"),
          value: statistics.successfulCount.toLocaleString(),
          icon: FaCheckCircle,
          color: "green",
        },
        {
          id: "pending",
          label: t("stats.pending"),
          value: statistics.pendingCount.toLocaleString(),
          icon: FaClock,
          color: "amber",
        },
        {
          id: "failed",
          label: t("stats.failed"),
          value: statistics.failedCount.toLocaleString(),
          icon: FaTimesCircle,
          color: "red",
        },
      ]
    : [];

  const colorMap: Record<string, { bg: string; text: string; border: string }> =
    {
      emerald: {
        bg: "bg-emerald-50 dark:bg-emerald-500/10",
        text: "text-emerald-600 dark:text-emerald-400",
        border: "border-emerald-200 dark:border-emerald-500/20",
      },
      primary: {
        bg: "bg-primary/10 dark:bg-primary/20",
        text: "text-primary",
        border: "border-primary/20",
      },
      green: {
        bg: "bg-green-50 dark:bg-green-500/10",
        text: "text-green-600 dark:text-green-400",
        border: "border-green-200 dark:border-green-500/20",
      },
      amber: {
        bg: "bg-amber-50 dark:bg-amber-500/10",
        text: "text-amber-600 dark:text-amber-400",
        border: "border-amber-200 dark:border-amber-500/20",
      },
      red: {
        bg: "bg-red-50 dark:bg-red-500/10",
        text: "text-red-600 dark:text-red-400",
        border: "border-red-200 dark:border-red-500/20",
      },
    };

  return (
    <div className="space-y-6 py-5 animate-fadeIn" dir={textDir}>
      <div>
        <button
          type="button"
          onClick={() => router.push("/admin")}
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary mb-2"
        >
          <IoArrowBack
            className={`text-base ${locale === "ar" ? "rotate-180" : ""}`}
          />
          {t("backToAdmin")}
        </button>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
          {t("title")}
        </h1>
        <p className="text-slate-500 dark:text-slate-400">{t("subtitle")}</p>
      </div>

      {isDemo && <DemoDataBanner message={t("demoDataBanner")} dir={textDir} />}

      {statCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            const colors = colorMap[card.color] ?? colorMap.primary;
            return (
              <CardDashBoard
                key={card.id}
                borderColor={colors.border}
                className="p-5"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${colors.bg}`}
                  >
                    <Icon className={`text-lg ${colors.text}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {card.label}
                    </p>
                    <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums truncate">
                      {card.value}
                    </p>
                  </div>
                </div>
              </CardDashBoard>
            );
          })}
        </div>
      )}

      <CardDashBoard className="p-4">
        <div
          className={`flex flex-wrap items-center gap-3 ${textDir === "rtl" ? "flex-row-reverse" : ""}`}
        >
          <div className="flex-1 min-w-[200px] relative">
            <IoSearchOutline
              className={`absolute top-1/2 -translate-y-1/2 text-slate-400 text-lg ${textDir === "rtl" ? "right-3" : "left-3"}`}
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder={t("searchPlaceholder")}
              className={`w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm ${textDir === "rtl" ? "pr-10 pl-3 text-right" : "pl-10 pr-3"}`}
            />
          </div>
          <button
            type="button"
            onClick={handleSearch}
            className="h-11 px-5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90"
          >
            {t("search")}
          </button>
          {(searchQuery || searchInput) && (
            <button
              type="button"
              onClick={handleReset}
              className="h-11 inline-flex items-center gap-2 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
            >
              <IoRefreshOutline />
              {t("reset")}
            </button>
          )}
        </div>
      </CardDashBoard>

      <CardDashBoard className="p-4 space-y-4">
        <div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            {t("filters.status")}
          </p>
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === status
                    ? "bg-primary text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {t(`filters.${status}`)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            {t("filters.period")}
          </p>
          <div className="flex flex-wrap gap-2">
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPeriod(p);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  period === p
                    ? "bg-primary text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {t(`period.${p}`)}
              </button>
            ))}
          </div>
        </div>
      </CardDashBoard>

      <CardDashBoard className="p-4">
        <DataTable
          rowData={transactions}
          columnDefs={columnDefs}
          loading={loading}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          pagination
          paginationPageSize={10}
          locale={locale}
          height={480}
        />
      </CardDashBoard>
    </div>
  );
}
