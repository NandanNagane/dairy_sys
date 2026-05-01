import React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../components/ui/tooltip';
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  TrendingDown,
  DollarSign,
  Search,
  MessageCircle,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import {
  useInventoryStats,
  useInventoryItems,
  useCreateInventoryItem,
  useAdjustStock,
  useDeleteInventoryItem,
} from '../hooks/queries/useInventory';

// ==============================================
// FORM SCHEMAS
// ==============================================

const createItemSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  category: z.enum(['FEED', 'MEDICINE', 'SUPPLEMENT', 'EQUIPMENT', 'OTHER']),
  quantity: z.coerce.number().min(0, 'Quantity must be non-negative'),
  unit: z.string().min(1, 'Unit is required'),
  minQuantity: z.coerce.number().min(0).default(0),
  pricePerUnit: z.coerce.number().min(0, 'Price must be non-negative'),
  supplier: z.string().optional(),
  supplierPhone: z.string().optional(),
  expiryDate: z.string().optional(),
});

const adjustStockSchema = z.object({
  quantityChange: z.coerce.number().min(0.01, 'Enter a valid quantity'),
  actionType: z.enum(['ADD', 'CONSUME', 'ADJUST', 'EXPIRED']),
  reason: z.string().optional(),
});

// ==============================================
// HELPERS
// ==============================================

const formatCurrency = (value) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
};

const getCategoryColor = (category) => {
  const colors = {
    FEED: 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30',
    MEDICINE: 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-400 dark:border-rose-500/30',
    SUPPLEMENT: 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30',
    EQUIPMENT: 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-500/30',
    OTHER: 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-zinc-500/20 dark:text-zinc-400 dark:border-zinc-500/30',
  };
  return colors[category] || colors.OTHER;
};

const getStatusInfo = (item) => {
  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const isLowStock = item.quantity < item.minQuantity;
  const isExpiringSoon = item.expiryDate && new Date(item.expiryDate) <= thirtyDaysFromNow;

  if (isLowStock) {
    return {
      label: 'Low Stock',
      variant: 'destructive',
      className: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30'
    };
  }
  if (isExpiringSoon) {
    return {
      label: 'Expiring Soon',
      variant: 'warning',
      className: 'bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-500/20 dark:text-yellow-400 dark:border-yellow-500/30'
    };
  }
  return {
    label: 'Good',
    variant: 'success',
    className: 'bg-green-100 text-green-700 border-green-300 dark:bg-green-500/20 dark:text-green-400 dark:border-green-500/30'
  };
};

// ==============================================
// COMPONENTS
// ==============================================

const StatCard = ({ title, value, icon: Icon, iconColor, subtext }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      <Icon className={`h-4 w-4 ${iconColor}`} />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      {subtext && <p className="text-xs text-muted-foreground mt-1">{subtext}</p>}
    </CardContent>
  </Card>
);

const AddItemDialog = ({ open, onOpenChange }) => {
  const createMutation = useCreateInventoryItem();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createItemSchema),
    defaultValues: {
      category: 'FEED',
      quantity: 0,
      minQuantity: 0,
      pricePerUnit: 0,
    },
  });

  const onSubmit = async (data) => {
    try {
      await createMutation.mutateAsync(data);
      reset();
      onOpenChange(false);
    } catch (error) {
      // Error handled by mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Item</DialogTitle>
          <DialogDescription>
            Add a new item to your inventory
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Item Name</Label>
              <Input
                id="name"
                {...register('name')}
                placeholder="e.g., Cattle Feed"
              />
              {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FEED">Feed</SelectItem>
                      <SelectItem value="MEDICINE">Medicine</SelectItem>
                      <SelectItem value="SUPPLEMENT">Supplement</SelectItem>
                      <SelectItem value="EQUIPMENT">Equipment</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
                type="number"
                step="0.01"
                {...register('quantity')}
              />
            </div>
            <div className="space-y-2">
              <Label>Unit</Label>
              <Input
                {...register('unit')}
                placeholder="kg, liters, bags"
              />
            </div>
            <div className="space-y-2">
              <Label>Min Quantity</Label>
              <Input
                type="number"
                step="0.01"
                {...register('minQuantity')}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Price per Unit (₹)</Label>
              <Input
                type="number"
                step="0.01"
                {...register('pricePerUnit')}
              />
            </div>
            <div className="space-y-2">
              <Label>Expiry Date</Label>
              <Input
                type="date"
                {...register('expiryDate')}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Supplier Name</Label>
              <Input
                {...register('supplier')}
                placeholder="Optional"
              />
            </div>
            <div className="space-y-2">
              <Label>Supplier Phone</Label>
              <Input
                {...register('supplierPhone')}
                placeholder="e.g., 919876543210"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Item
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const AdjustStockDialog = ({ item, open, onOpenChange }) => {
  const [mode, setMode] = React.useState('ADD');
  const adjustMutation = useAdjustStock();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: {
      quantityChange: '',
      actionType: 'ADD',
      reason: '',
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({ quantityChange: '', actionType: mode, reason: '' });
    }
  }, [open, mode, reset]);

  const onSubmit = async (data) => {
    const finalChange = mode === 'ADD' ? data.quantityChange : -data.quantityChange;

    try {
      await adjustMutation.mutateAsync({
        itemId: item.id,
        adjustData: {
          quantityChange: finalChange,
          actionType: data.actionType,
          reason: data.reason || undefined,
        },
      });
      reset();
      onOpenChange(false);
    } catch (error) {
      // Handled by mutation
    }
  };

  if (!item) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Adjust Stock: {item.name}</DialogTitle>
          <DialogDescription>
            Current stock: <span className="font-medium">{item.quantity} {item.unit}</span>
          </DialogDescription>
        </DialogHeader>

        <Tabs value={mode} onValueChange={(v) => setMode(v)} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="ADD" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              Add Stock
            </TabsTrigger>
            <TabsTrigger value="CONSUME" className="data-[state=active]:bg-amber-600 data-[state=active]:text-white">
              Reduce Stock
            </TabsTrigger>
          </TabsList>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>
                Quantity to {mode === 'ADD' ? 'Add' : 'Remove'}
              </Label>
              <Input
                type="number"
                step="0.01"
                {...register('quantityChange')}
                placeholder="Enter quantity"
              />
              {errors.quantityChange && (
                <p className="text-destructive text-xs">{errors.quantityChange.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Action Type</Label>
              <Controller
                name="actionType"
                control={control}
                render={({ field }) => (
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {mode === 'ADD' && <SelectItem value="ADD">Purchase/Add</SelectItem>}
                      {mode !== 'ADD' && (
                        <>
                          <SelectItem value="CONSUME">Daily Usage</SelectItem>
                          <SelectItem value="ADJUST">Correction</SelectItem>
                          <SelectItem value="EXPIRED">Spoilage/Expired</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label>Reason (Optional)</Label>
              <Input
                {...register('reason')}
                placeholder="e.g., Morning feeding"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={adjustMutation.isPending}
                className={mode === 'ADD' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-amber-600 hover:bg-amber-700 text-white'}
              >
                {adjustMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {mode === 'ADD' ? 'Add Stock' : 'Remove Stock'}
              </Button>
            </DialogFooter>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

// ==============================================
// MAIN PAGE
// ==============================================

const InventoryPage = () => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterType, setFilterType] = React.useState('all');
  const [addDialogOpen, setAddDialogOpen] = React.useState(false);
  const [adjustDialogOpen, setAdjustDialogOpen] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);

  const { data: stats, isLoading: statsLoading } = useInventoryStats();
  const { data: inventoryData, isLoading: itemsLoading, refetch } = useInventoryItems({
    search: searchQuery || undefined,
    lowStock: filterType === 'low-stock' ? 'true' : undefined,
    expiringSoon: filterType === 'expiring' ? 'true' : undefined,
  });
  const deleteMutation = useDeleteInventoryItem();

  const items = inventoryData?.items || [];

  const handleReorder = (item) => {
    const phone = item.supplierPhone || '';
    const supplier = item.supplier || 'Supplier';
    const msg = encodeURIComponent(
      `Hi ${supplier}, We are running low on ${item.name}. Please send ${item.minQuantity} ${item.unit} to the farm.`
    );
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const handleAdjust = (item) => {
    setSelectedItem(item);
    setAdjustDialogOpen(true);
  };

  const handleDelete = async (item) => {
    if (window.confirm(`Delete "${item.name}"? This cannot be undone.`)) {
      deleteMutation.mutate(item.id);
    }
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Inventory Management
            </h1>
            <p className="text-muted-foreground">
              Track stock, monitor value, and manage procurement
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => refetch()}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              onClick={() => setAddDialogOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            title="Capital Tied in Stock"
            value={statsLoading ? '...' : formatCurrency(stats?.totalValue || 0)}
            icon={DollarSign}
            iconColor="text-emerald-500"
            subtext={`${stats?.totalItems || 0} total items`}
          />
          <StatCard
            title="Restock Needed"
            value={statsLoading ? '...' : stats?.lowStockCount || 0}
            icon={TrendingDown}
            iconColor="text-amber-500"
            subtext="Items below minimum"
          />
          <StatCard
            title="Expiry Risk (30 Days)"
            value={statsLoading ? '...' : formatCurrency(stats?.expiryRiskValue || 0)}
            icon={AlertTriangle}
            iconColor="text-red-500"
            subtext="Value at risk"
          />
        </div>

        {/* Table Card */}
        <Card>
          <CardHeader>
            <CardTitle>Inventory Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Search and Filters */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search items..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={filterType === 'all' ? 'default' : 'outline'}
                    onClick={() => setFilterType('all')}
                    size="sm"
                  >
                    All
                  </Button>
                  <Button
                    variant={filterType === 'low-stock' ? 'default' : 'outline'}
                    onClick={() => setFilterType('low-stock')}
                    size="sm"
                    className={filterType === 'low-stock' ? 'bg-amber-600 hover:bg-amber-700 text-white' : ''}
                  >
                    Low Stock
                  </Button>
                  <Button
                    variant={filterType === 'expiring' ? 'default' : 'outline'}
                    onClick={() => setFilterType('expiring')}
                    size="sm"
                    className={filterType === 'expiring' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
                  >
                    Expiring Soon
                  </Button>
                </div>
              </div>

              {/* Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {itemsLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mx-auto" />
                        </TableCell>
                      </TableRow>
                    ) : items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                          <p className="text-muted-foreground">No items found</p>
                          <Button
                            variant="link"
                            onClick={() => setAddDialogOpen(true)}
                            className="text-emerald-600"
                          >
                            Add your first item
                          </Button>
                        </TableCell>
                      </TableRow>
                    ) : (
                      items.map((item) => {
                        const status = getStatusInfo(item);
                        const itemValue = item.quantity * item.pricePerUnit;

                        return (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">
                              {item.name}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={getCategoryColor(item.category)}
                              >
                                {item.category}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div>
                                {item.quantity} {item.unit}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {formatCurrency(itemValue)}
                              </div>
                            </TableCell>
                            <TableCell>
                              {formatCurrency(item.pricePerUnit)}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {item.supplier || '–'}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={status.className}>
                                {status.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0"
                                      onClick={() => handleAdjust(item)}
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Adjust Stock</TooltipContent>
                                </Tooltip>

                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 text-green-600 hover:text-green-700"
                                      onClick={() => handleReorder(item)}
                                    >
                                      <MessageCircle className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Order via WhatsApp</TooltipContent>
                                </Tooltip>

                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                      onClick={() => handleDelete(item)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Delete</TooltipContent>
                                </Tooltip>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dialogs */}
        <AddItemDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} />
        <AdjustStockDialog
          item={selectedItem}
          open={adjustDialogOpen}
          onOpenChange={setAdjustDialogOpen}
        />
      </div>
    </TooltipProvider>
  );
};

export default InventoryPage;
