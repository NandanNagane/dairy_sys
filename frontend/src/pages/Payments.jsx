// FILE: frontend/src/pages/Payments.jsx
import React, { useState } from 'react';
import { useAuthStore } from '../stores/authStore.js';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import {
  IndianRupee,
  Users,
  Clock,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  Zap,
  Search,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
  Circle,
  SlidersHorizontal,
  History,
  Loader2,
  Wallet,
  BadgeCheck,
  Timer,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  usePayments,
  useFinanceSummary,
  useProcessBulkPayout,
  useUpdatePayment,
  useMyPayments,
  useMyPaymentSummary,
} from '../hooks/queries/usePayments';
import { cn } from '../lib/utils';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmt = (n) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n ?? 0);

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
      })
    : '—';

// ─── Shared: Stat Card ────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub, subPositive, accent, loading }) {
  return (
    <Card className="relative overflow-hidden border transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <div className={cn('absolute left-0 top-0 h-full w-1 rounded-l-xl', accent)} />
      <CardContent className="pl-6 pr-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
              {label}
            </p>
            {loading ? (
              <div className="h-8 w-32 animate-pulse rounded-md bg-muted" />
            ) : (
              <p className="text-3xl font-black tracking-tight text-foreground">{value}</p>
            )}
            {!loading && sub && (
              <p
                className={cn(
                  'mt-1.5 text-xs font-medium flex items-center gap-1',
                  subPositive === true
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : subPositive === false
                    ? 'text-rose-500 dark:text-rose-400'
                    : 'text-muted-foreground',
                )}
              >
                {subPositive === true && <TrendingUp className="h-3 w-3" />}
                {subPositive === false && <TrendingDown className="h-3 w-3" />}
                {sub}
              </p>
            )}
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted/60">
            <Icon className={cn('h-5 w-5', accent.replace('bg-', 'text-'))} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Shared: Status Badge ─────────────────────────────────────────────────────

function StatusBadge({ status }) {
  if (status === 'PAID') {
    return (
      <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 gap-1 font-medium">
        <CheckCircle2 className="h-3 w-3" />
        Completed
      </Badge>
    );
  }
  return (
    <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800 gap-1 font-medium">
      <Circle className="h-3 w-3" />
      Pending
    </Badge>
  );
}

// ─── FARMER VIEW ──────────────────────────────────────────────────────────────

function FarmerPaymentsView({ user }) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const queryParams = {
    page,
    limit: 10,
    sortBy: 'createdAt',
    sortOrder: 'desc',
    ...(statusFilter !== 'ALL' && { status: statusFilter }),
  };

  const { data: summaryData, isLoading: summaryLoading, refetch: refetchSummary } =
    useMyPaymentSummary();
  const { data: paymentsData, isLoading: paymentsLoading, refetch: refetchPayments } =
    useMyPayments(queryParams);

  const payments = paymentsData?.payments ?? [];
  const pagination = paymentsData?.pagination ?? {};
  const summary = summaryData ?? {};

  const filtered = search.trim()
    ? payments.filter((p) =>
        p.displayId?.toLowerCase().includes(search.toLowerCase()),
      )
    : payments;

  const handleRefresh = () => {
    refetchSummary();
    refetchPayments();
    toast.info('Refreshed');
  };

  return (
    <div className="space-y-6 pb-10">
      {/* ── Farmer Hero ── */}
      <div className="relative rounded-2xl overflow-hidden px-7 py-6 bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-700 shadow-xl shadow-violet-500/20">
        <div className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute right-24 bottom-0 h-28 w-28 rounded-full bg-white/5" />

        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-inner">
              <Wallet className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                My Payments
              </h1>
              <p className="text-sm text-violet-100 mt-0.5">
                Welcome, <strong>{user?.name ?? 'Farmer'}</strong> — your personal earning history
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="bg-white/10 border-white/30 text-white hover:bg-white/20 backdrop-blur-sm gap-1.5"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* ── Farmer Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={IndianRupee}
          label="Total Earned"
          value={`₹${fmt(summary.totalEarned)}`}
          sub={`${fmt(summary.paidCount)} completed payment${summary.paidCount !== 1 ? 's' : ''}`}
          accent="bg-violet-500"
          loading={summaryLoading}
        />
        <StatCard
          icon={Timer}
          label="Pending Amount"
          value={`₹${fmt(summary.pendingAmount)}`}
          sub={
            summary.pendingCount > 0
              ? `${summary.pendingCount} settlement${summary.pendingCount !== 1 ? 's' : ''} awaiting`
              : 'All settled!'
          }
          subPositive={summary.pendingCount > 0 ? false : true}
          accent="bg-amber-500"
          loading={summaryLoading}
        />
        <StatCard
          icon={BadgeCheck}
          label="Last Payment"
          value={summary.lastPaymentAmt ? `₹${fmt(summary.lastPaymentAmt)}` : '—'}
          sub={summary.lastPaymentDate ? fmtDate(summary.lastPaymentDate) : 'No payments yet'}
          accent="bg-emerald-500"
          loading={summaryLoading}
        />
      </div>

      {/* ── Farmer Transactions Table ── */}
      <Card className="border shadow-sm">
        <CardHeader className="px-6 py-5 border-b">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="text-lg font-bold">My Transaction History</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                All your payment records from the dairy
              </p>
            </div>

            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-36 h-9 text-sm gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="PAID">Completed</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by payment ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Table header */}
          <div className="grid grid-cols-[90px_1fr_130px_120px] px-6 py-3 border-b bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>ID</span>
            <span>Period</span>
            <span className="text-right">Amount</span>
            <span className="text-center">Status</span>
          </div>

          {paymentsLoading ? (
            <div className="flex items-center justify-center py-16 gap-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-sm">Loading payments…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
              <Wallet className="h-10 w-10 opacity-20" />
              <p className="text-sm">
                {search ? 'No payments match your search.' : 'No payment records found yet.'}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((payment) => (
                <div
                  key={payment.id}
                  className="grid grid-cols-[90px_1fr_130px_120px] items-center px-6 py-4 hover:bg-accent/40 transition-colors"
                >
                  <span className="text-sm font-mono font-semibold text-violet-600 dark:text-violet-400">
                    {payment.displayId ?? payment.id.slice(0, 7).toUpperCase()}
                  </span>

                  <div className="flex items-center gap-1 text-xs text-muted-foreground pr-4">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                    {payment.periodStartDate
                      ? `${fmtDate(payment.periodStartDate)} – ${fmtDate(payment.periodEndDate)}`
                      : fmtDate(payment.createdAt)}
                  </div>

                  <span className="text-sm font-bold text-right text-emerald-600 dark:text-emerald-400">
                    ₹{fmt(payment.amount)}
                  </span>

                  <div className="flex justify-center">
                    <StatusBadge status={payment.status} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!paymentsLoading && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t text-sm text-muted-foreground">
              <span>
                Page {pagination.currentPage} of {pagination.totalPages} &middot;{' '}
                {pagination.totalCount} records
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── ADMIN VIEW ───────────────────────────────────────────────────────────────

function AdminPaymentsView() {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);

  const queryParams = {
    page,
    limit,
    ...(statusFilter !== 'ALL' && { status: statusFilter }),
    sortBy: 'createdAt',
    sortOrder: 'desc',
  };

  const { data: summaryData, isLoading: summaryLoading, refetch: refetchSummary } =
    useFinanceSummary();
  const { data: paymentsData, isLoading: paymentsLoading, refetch: refetchPayments } =
    usePayments(queryParams);

  const bulkPayoutMutation = useProcessBulkPayout();
  const updatePaymentMutation = useUpdatePayment();

  const payments = paymentsData?.payments ?? [];
  const pagination = paymentsData?.pagination ?? {};
  const summary = summaryData ?? {};

  const pctChange = summary.paidVsLastMonth;
  const pctPositive = pctChange !== null && pctChange >= 0;

  const filtered = search.trim()
    ? payments.filter((p) =>
        p.user?.name?.toLowerCase().includes(search.toLowerCase()),
      )
    : payments;

  const handleRefresh = () => {
    refetchSummary();
    refetchPayments();
    toast.info('Data refreshed');
  };

  const handleBulkPayout = async () => {
    setBulkConfirmOpen(false);
    await bulkPayoutMutation.mutateAsync([]);
    refetchSummary();
    refetchPayments();
  };

  const handleStatusToggle = async (payment) => {
    const newStatus = payment.status === 'PAID' ? 'PENDING' : 'PAID';
    await updatePaymentMutation.mutateAsync({
      paymentId: payment.id,
      paymentData: { status: newStatus },
    });
    refetchSummary();
  };

  return (
    <div className="space-y-6 pb-10">
      {/* ── Admin Hero ── */}
      <div
        className={cn(
          'relative rounded-2xl overflow-hidden px-7 py-6',
          'bg-gradient-to-br from-teal-600 via-emerald-600 to-cyan-700',
          'shadow-xl shadow-teal-500/20',
        )}
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute right-24 bottom-0 h-28 w-28 rounded-full bg-white/5" />

        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-inner">
              <IndianRupee className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                Payment Management
              </h1>
              <p className="text-sm text-teal-100 mt-0.5">
                Manage farmer payouts, billing cycles &amp; financial overview
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="bg-white/10 border-white/30 text-white hover:bg-white/20 backdrop-blur-sm gap-1.5"
          >
            <History className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* ── Admin Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={IndianRupee}
          label="Total Paid (Month)"
          value={`₹${fmt(summary.totalPaidThisMonth)}`}
          sub={
            pctChange !== null
              ? `${pctPositive ? '+' : ''}${pctChange}% vs last month`
              : 'No prior month data'
          }
          subPositive={pctChange !== null ? pctPositive : undefined}
          accent="bg-teal-500"
          loading={summaryLoading}
        />
        <StatCard
          icon={Users}
          label="Farmers Paid"
          value={fmt(summary.farmersPaidThisMonth)}
          sub="Successfully processed"
          accent="bg-sky-500"
          loading={summaryLoading}
        />
        <StatCard
          icon={Clock}
          label="Pending Payouts"
          value={`₹${fmt(summary.pendingAmount)}`}
          sub={
            summary.pendingCount > 0
              ? `For ${summary.pendingCount} pending settlement${summary.pendingCount !== 1 ? 's' : ''}`
              : 'All settled!'
          }
          subPositive={summary.pendingCount > 0 ? false : true}
          accent="bg-amber-500"
          loading={summaryLoading}
        />
      </div>

      {/* ── Admin Transactions Table ── */}
      <Card className="border shadow-sm">
        <CardHeader className="px-6 py-5 border-b">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="text-lg font-bold">All Transactions</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                Click a status badge to toggle it · Admin only actions
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
                <SelectTrigger className="w-36 h-9 text-sm gap-2">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="PAID">Completed</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                </SelectContent>
              </Select>

              <Button
                size="sm"
                onClick={() => setBulkConfirmOpen(true)}
                disabled={bulkPayoutMutation.isPending || summaryLoading || summary.pendingCount === 0}
                className="bg-teal-600 hover:bg-teal-700 text-white gap-1.5 font-semibold shadow"
              >
                {bulkPayoutMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
                Process Bulk Payout
              </Button>
            </div>
          </div>

          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by farmer name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="grid grid-cols-[90px_1fr_120px_130px_120px] px-6 py-3 border-b bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>ID</span>
            <span>Farmer</span>
            <span className="text-right">Amount</span>
            <span className="text-center">Date</span>
            <span className="text-center">Status</span>
          </div>

          {paymentsLoading ? (
            <div className="flex items-center justify-center py-16 gap-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-sm">Loading transactions…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
              <IndianRupee className="h-10 w-10 opacity-20" />
              <p className="text-sm">
                {search ? 'No transactions match your search.' : 'No payment records found.'}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((payment) => (
                <div
                  key={payment.id}
                  className="grid grid-cols-[90px_1fr_120px_130px_120px] items-center px-6 py-4 hover:bg-accent/40 transition-colors group"
                >
                  <span className="text-sm font-mono font-semibold text-teal-600 dark:text-teal-400">
                    {payment.displayId ?? payment.id.slice(0, 7).toUpperCase()}
                  </span>

                  <span className="text-sm font-medium truncate pr-4">
                    {payment.user?.name ?? '—'}
                  </span>

                  <span className="text-sm font-bold text-right text-emerald-600 dark:text-emerald-400">
                    ₹{fmt(payment.amount)}
                  </span>

                  <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                    {fmtDate(payment.createdAt)}
                  </div>

                  <div className="flex justify-center">
                    <button
                      onClick={() => handleStatusToggle(payment)}
                      disabled={updatePaymentMutation.isPending}
                      className="focus:outline-none disabled:opacity-60 group-hover:scale-105 transition-transform"
                      title="Click to toggle status"
                    >
                      <StatusBadge status={payment.status} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!paymentsLoading && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t text-sm text-muted-foreground">
              <span>
                Page {pagination.currentPage} of {pagination.totalPages} &middot;{' '}
                {pagination.totalCount} records
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Bulk Payout Confirm Dialog ── */}
      <AlertDialog open={bulkConfirmOpen} onOpenChange={setBulkConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-teal-600" />
              Process Bulk Payout?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will mark all{' '}
              <strong className="text-amber-600">
                {summary.pendingCount} pending payment
                {summary.pendingCount !== 1 ? 's' : ''}
              </strong>{' '}
              (totalling{' '}
              <strong>₹{fmt(summary.pendingAmount)}</strong>) as{' '}
              <strong className="text-emerald-600">PAID</strong>. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkPayout}
              className="bg-teal-600 hover:bg-teal-700 text-white"
            >
              {bulkPayoutMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Yes, Process All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ─── Root Component: Role Gate ────────────────────────────────────────────────

const Payments = () => {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  return isAdmin ? <AdminPaymentsView /> : <FarmerPaymentsView user={user} />;
};

export default Payments;