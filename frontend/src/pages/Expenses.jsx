// FILE: frontend/src/pages/Expenses.jsx
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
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
  Receipt,
  Plus,
  Pencil,
  Trash2,
  Search,
  CalendarDays,
  TrendingDown,
  Tag,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Loader2,
  IndianRupee,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useExpenses,
  useCreateExpense,
  useUpdateExpense,
  useDeleteExpense,
} from '../hooks/queries/useExpenses';
import { cn } from '../lib/utils';

// ─── Zod schema ──────────────────────────────────────────────────────────────

const expenseSchema = z.object({
  description: z.string().min(2, 'Description must be at least 2 characters'),
  amount: z
    .string()
    .min(1, 'Amount is required')
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, 'Must be a positive number'),
  category: z.string().optional(),
  date: z.string().optional(),
});

// ─── Category config ─────────────────────────────────────────────────────────

const CATEGORIES = [
  { label: 'Feed', value: 'Feed', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  { label: 'Medicine', value: 'Medicine', color: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' },
  { label: 'Equipment', value: 'Equipment', color: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300' },
  { label: 'Labour', value: 'Labour', color: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300' },
  { label: 'Utilities', value: 'Utilities', color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300' },
  { label: 'Transport', value: 'Transport', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' },
  { label: 'Other', value: 'Other', color: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
];

const getCategoryStyle = (cat) => {
  const found = CATEGORIES.find((c) => c.value?.toLowerCase() === cat?.toLowerCase());
  return found?.color ?? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmt = (n) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n ?? 0);

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit' })
    : '—';

// ─── Stat Card ───────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub, accentClass, loading }) {
  return (
    <Card className="relative overflow-hidden border hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
      <div className={cn('absolute left-0 top-0 h-full w-1 rounded-l-xl', accentClass)} />
      <CardContent className="pl-6 pr-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
              {label}
            </p>
            {loading ? (
              <div className="h-8 w-28 animate-pulse rounded-md bg-muted" />
            ) : (
              <p className="text-3xl font-black tracking-tight">{value}</p>
            )}
            {!loading && sub && (
              <p className="mt-1.5 text-xs text-muted-foreground">{sub}</p>
            )}
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted/60">
            <Icon className={cn('h-5 w-5', accentClass.replace('bg-', 'text-'))} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Category Badge ───────────────────────────────────────────────────────────

function CategoryBadge({ category }) {
  return (
    <Badge className={cn('font-medium gap-1 border-0', getCategoryStyle(category))}>
      <Tag className="h-3 w-3" />
      {category ?? 'Uncategorized'}
    </Badge>
  );
}

// ─── Expense Form Dialog ──────────────────────────────────────────────────────

function ExpenseDialog({ open, onOpenChange, defaultValues, onSubmit, isSubmitting, mode = 'create' }) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: defaultValues ?? { description: '', amount: '', category: '', date: '' },
  });

  // Keep form in sync when defaultValues changes (edit mode)
  React.useEffect(() => {
    if (open) reset(defaultValues ?? { description: '', amount: '', category: '', date: '' });
  }, [open, defaultValues, reset]);

  const selectedCategory = watch('category');

  const onValid = (data) => {
    onSubmit({
      description: data.description,
      amount: parseFloat(data.amount),
      category: data.category || null,
      date: data.date || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-orange-500" />
            {mode === 'create' ? 'Add New Expense' : 'Edit Expense'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Record a new operational expense for the dairy.'
              : 'Update the expense details below.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onValid)} className="space-y-4 py-2">
          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="exp-desc">Description *</Label>
            <Input
              id="exp-desc"
              placeholder="e.g. Monthly feed purchase"
              {...register('description')}
              className={errors.description ? 'border-destructive' : ''}
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description.message}</p>
            )}
          </div>

          {/* Amount */}
          <div className="space-y-1.5">
            <Label htmlFor="exp-amount">Amount (₹) *</Label>
            <div className="relative">
              <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="exp-amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                {...register('amount')}
                className={cn('pl-9', errors.amount ? 'border-destructive' : '')}
              />
            </div>
            {errors.amount && (
              <p className="text-xs text-destructive">{errors.amount.message}</p>
            )}
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select
              value={selectedCategory || ''}
              onValueChange={(v) => setValue('category', v === '__none__' ? '' : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">— No category —</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="exp-date">Date</Label>
            <Input
              id="exp-date"
              type="date"
              {...register('date')}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === 'create' ? 'Add Expense' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const Expenses = () => {
  // Filters
  const [page, setPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Dialog state
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);

  // Query params
  const queryParams = {
    page,
    limit: 10,
    sortBy: 'date',
    sortOrder: 'desc',
    ...(categoryFilter !== 'ALL' && { category: categoryFilter }),
  };

  // Hooks
  const { data, isLoading } = useExpenses(queryParams);
  const createMutation = useCreateExpense();
  const updateMutation = useUpdateExpense();
  const deleteMutation = useDeleteExpense();

  const expenses = data?.expenses ?? [];
  const pagination = data?.pagination ?? {};

  // We also call without filters to get global summary
  const { data: globalData } = useExpenses({ limit: 1000, sortBy: 'date', sortOrder: 'desc' });
  const summary = {
    total: globalData?.expenses?.reduce((s, e) => s + e.amount, 0) ?? 0,
    count: globalData?.expenses?.length ?? 0,
    topCategory: (() => {
      if (!globalData?.expenses?.length) return null;
      const acc = {};
      globalData.expenses.forEach((e) => {
        const k = e.category ?? 'Uncategorized';
        acc[k] = (acc[k] || 0) + e.amount;
      });
      return Object.entries(acc).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    })(),
  };

  // Category breakdown from current filtered result
  const breakdown = (() => {
    const acc = {};
    expenses.forEach((e) => {
      const k = e.category ?? 'Uncategorized';
      if (!acc[k]) acc[k] = { amount: 0, count: 0 };
      acc[k].amount += e.amount;
      acc[k].count += 1;
    });
    return Object.entries(acc)
      .map(([cat, v]) => ({ cat, ...v }))
      .sort((a, b) => b.amount - a.amount);
  })();

  // Client-side search
  const filtered = search.trim()
    ? expenses.filter(
        (e) =>
          e.description.toLowerCase().includes(search.toLowerCase()) ||
          (e.category ?? '').toLowerCase().includes(search.toLowerCase()),
      )
    : expenses;

  // Handlers
  const handleCreate = async (data) => {
    await createMutation.mutateAsync(data);
    setAddOpen(false);
  };

  const handleEdit = async (data) => {
    await updateMutation.mutateAsync({ expenseId: selectedExpense.id, expenseData: data });
    setEditOpen(false);
    setSelectedExpense(null);
  };

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(selectedExpense.id);
    setDeleteOpen(false);
    setSelectedExpense(null);
  };

  const openEdit = (expense) => {
    setSelectedExpense(expense);
    setEditOpen(true);
  };

  const openDelete = (expense) => {
    setSelectedExpense(expense);
    setDeleteOpen(true);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 pb-10">

      {/* ── Hero Banner ── */}
      <div className="relative rounded-2xl overflow-hidden px-7 py-6 bg-gradient-to-br from-orange-500 via-rose-500 to-pink-600 shadow-xl shadow-orange-500/20">
        <div className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute right-20 bottom-0 h-32 w-32 rounded-full bg-white/5" />

        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-inner">
              <Receipt className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                Expense Tracker
              </h1>
              <p className="text-sm text-orange-100 mt-0.5">
                Record, categorize &amp; control every rupee spent on operations
              </p>
            </div>
          </div>

          <Button
            onClick={() => setAddOpen(true)}
            className="bg-white text-orange-700 hover:bg-orange-50 font-semibold gap-1.5 shadow-md"
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={TrendingDown}
          label="Total Spent"
          value={`₹${fmt(summary.total)}`}
          sub={`Across ${summary.count} expense entries`}
          accentClass="bg-rose-500"
          loading={isLoading && !globalData}
        />
        <StatCard
          icon={BarChart3}
          label="Records"
          value={fmt(pagination.totalCount ?? summary.count)}
          sub={categoryFilter !== 'ALL' ? `Filtered by "${categoryFilter}"` : 'All categories'}
          accentClass="bg-orange-500"
          loading={isLoading}
        />
        <StatCard
          icon={Tag}
          label="Top Category"
          value={summary.topCategory ?? '—'}
          sub="Highest spend category"
          accentClass="bg-amber-500"
          loading={isLoading && !globalData}
        />
      </div>

      {/* ── Category Breakdown Pills ── */}
      {breakdown.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mr-1">
            Breakdown:
          </span>
          {breakdown.map(({ cat, amount, count }) => (
            <button
              key={cat}
              onClick={() => {
                setCategoryFilter(cat === categoryFilter ? 'ALL' : cat);
                setPage(1);
              }}
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all',
                getCategoryStyle(cat),
                categoryFilter === cat && 'ring-2 ring-offset-1 ring-orange-400 scale-105',
              )}
            >
              <span>{cat}</span>
              <span className="opacity-70">₹{fmt(amount)}</span>
              <span className="opacity-50">({count})</span>
            </button>
          ))}
          {categoryFilter !== 'ALL' && (
            <button
              onClick={() => { setCategoryFilter('ALL'); setPage(1); }}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-3.5 w-3.5" /> Clear
            </button>
          )}
        </div>
      )}

      {/* ── Table Card ── */}
      <Card className="border shadow-sm">
        <CardHeader className="px-6 py-5 border-b">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="text-lg font-bold">All Expenses</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                Click a row action to edit or delete
              </p>
            </div>

            {/* Category filter */}
            <Select
              value={categoryFilter}
              onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}
            >
              <SelectTrigger className="w-40 h-9 text-sm gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Search */}
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by description or category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Table header */}
          <div className="grid grid-cols-[1fr_130px_130px_120px_88px] px-6 py-3 border-b bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Description</span>
            <span>Category</span>
            <span className="text-right">Amount</span>
            <span className="text-center">Date</span>
            <span className="text-center">Actions</span>
          </div>

          {/* Rows */}
          {isLoading ? (
            <div className="flex items-center justify-center py-16 gap-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-sm">Loading expenses…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
              <Receipt className="h-10 w-10 opacity-20" />
              <p className="text-sm">
                {search ? 'No expenses match your search.' : 'No expenses recorded yet. Add your first one!'}
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAddOpen(true)}
                className="gap-1.5"
              >
                <Plus className="h-4 w-4" /> Add Expense
              </Button>
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((expense) => (
                <div
                  key={expense.id}
                  className="grid grid-cols-[1fr_130px_130px_120px_88px] items-center px-6 py-3.5 hover:bg-accent/40 transition-colors group"
                >
                  {/* Description */}
                  <div className="min-w-0 pr-4">
                    <p className="text-sm font-medium truncate">{expense.description}</p>
                  </div>

                  {/* Category */}
                  <div>
                    <CategoryBadge category={expense.category} />
                  </div>

                  {/* Amount */}
                  <span className="text-sm font-bold text-right text-rose-600 dark:text-rose-400">
                    ₹{fmt(expense.amount)}
                  </span>

                  {/* Date */}
                  <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                    {fmtDate(expense.date)}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => openEdit(expense)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                      onClick={() => openDelete(expense)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {!isLoading && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t text-sm text-muted-foreground">
              <span>
                Page {pagination.currentPage} of {pagination.totalPages} &middot; {pagination.totalCount} records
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

      {/* ── Add Dialog ── */}
      <ExpenseDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onSubmit={handleCreate}
        isSubmitting={createMutation.isPending}
        mode="create"
      />

      {/* ── Edit Dialog ── */}
      <ExpenseDialog
        open={editOpen}
        onOpenChange={(v) => { setEditOpen(v); if (!v) setSelectedExpense(null); }}
        defaultValues={
          selectedExpense
            ? {
                description: selectedExpense.description,
                amount: String(selectedExpense.amount),
                category: selectedExpense.category ?? '',
                date: selectedExpense.date
                  ? new Date(selectedExpense.date).toISOString().slice(0, 10)
                  : '',
              }
            : undefined
        }
        onSubmit={handleEdit}
        isSubmitting={updateMutation.isPending}
        mode="edit"
      />

      {/* ── Delete Confirm ── */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-destructive" />
              Delete Expense?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{' '}
              <strong>&ldquo;{selectedExpense?.description}&rdquo;</strong> (₹
              {fmt(selectedExpense?.amount)}). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Expenses;