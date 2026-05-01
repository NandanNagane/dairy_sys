// Milk Collections Page Component
import { useState } from "react";
import { useAuthStore } from "../stores/authStore.js";
import { useMilkCollections } from "../hooks/queries/useMilkCollections";
import { useFarmers } from "../hooks/queries/useUsers";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Milk,
  Calendar,
  TrendingUp,
  Droplets,
  Filter,
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  X,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { toast } from "sonner";
import { format, startOfDay, endOfDay, subDays } from "date-fns";
import AddMilkCollectionDialog from "../components/dialogs/AddMilkCollectionDialog";

const MilkCollections = () => {
  const { user } = useAuthStore();

  const isAdmin = user?.role === "ADMIN";
  const isFarmer = user?.role === "FARMER";

  const [currentPage, setCurrentPage] = useState(1);
  const [dateFilter, setDateFilter] = useState("today");

  const getDateRange = () => {
    const now = new Date();

    switch (dateFilter) {
      case "today":
        return {
          startDate: startOfDay(now).toISOString(),
          endDate: endOfDay(now).toISOString(),
        };
      case "yesterday":
        const yesterday = subDays(now, 1);
        return {
          startDate: startOfDay(yesterday).toISOString(),
          endDate: endOfDay(yesterday).toISOString(),
        };
      case "week":
        return {
          startDate: startOfDay(subDays(now, 7)).toISOString(),
          endDate: endOfDay(now).toISOString(),
        };
      case "month":
        return {
          startDate: startOfDay(subDays(now, 30)).toISOString(),
          endDate: endOfDay(now).toISOString(),
        };
      case "all":
      default:
        return {};
    }
  };

  const [statusFilter, setStatusFilter] = useState("all"); // "all", "billed", "pending"
  const [shiftFilter, setShiftFilter] = useState("all"); // "all", "morning", "evening"
  const [farmerFilter, setFarmerFilter] = useState("all"); // "all" or userId

  // Fetch farmers list for the filter (only if admin)
  const { data: farmers = [] } = useFarmers({ enabled: isAdmin });

  // Query params
  const dateRange = getDateRange(); // Get the date range from the function
  const params = {
    page: currentPage,
    limit: 10,
    sortBy: "createdAt",
    sortOrder: "desc",
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
    isBilled: statusFilter === "all" ? undefined : statusFilter === "billed",
    shift: shiftFilter !== "all" ? shiftFilter : undefined,
    userId: farmerFilter !== "all" ? farmerFilter : undefined,
  };

  // Use single hook for all users (backend handles role-based filtering)
  const { data, isLoading, error, isRefetching, refetch } = useMilkCollections(params);

  // Extract data
  const collections = data?.collections || [];
  const summary = data?.summary || null;
  const pagination = data?.pagination || null;

  const handleRefresh = async () => {

    refetch()


  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  const handleDateFilterChange = (value) => {
    setDateFilter(value);
    setCurrentPage(1); // Reset to first page
  };

  const handleShiftFilterChange = (value) => {
    setShiftFilter(value);
    setCurrentPage(1); // Reset to first page
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
    setCurrentPage(1); // Reset to first page
  };

  const handleFarmerFilterChange = (value) => {
    setFarmerFilter(value);
    setCurrentPage(1); // Reset to first page
  };

  const getShiftDisplay = (shiftValue) => {
    // shiftValue comes from database as 'MORNING' or 'EVENING'
    if (shiftValue === "MORNING") {
      return {
        label: "Morning",
        icon: Sun,
        color: "text-orange-500",
        bg: "bg-orange-100",
      };
    }
    return {
      label: "Evening",
      icon: Moon,
      color: "text-indigo-500",
      bg: "bg-indigo-100",
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {isAdmin ? "Milk Collections Management" : "My Milk Collections"}
            </h1>
            <p className="text-muted-foreground mt-1">
              {isAdmin
                ? "Record and manage daily milk collections from all farmers."
                : "View your daily milk collection records and quality parameters."}
            </p>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <AddMilkCollectionDialog
                trigger={
                  <Button variant="outline" size="sm">
                    <Milk className="h-6 w-6 " />
                    <span className="font-semibold">Record Collection</span>
                  </Button>
                }
              />
            )}
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className={`h-4 w-4  ${isRefetching ? 'animate-spin' : ''}`} />
              {isRefetching ? "Refreshing..." : "Refresh"}
            </Button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      {isLoading || isRefetching ? (
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-20 mb-1" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : summary ? (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Quantity
              </CardTitle>
              <Milk className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.totalQuantity?.toFixed(1) || 0} L
              </div>
              <p className="text-xs text-muted-foreground">
                {summary.totalRecords || 0} collections
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Fat</CardTitle>
              <Droplets className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.averageFat?.toFixed(2) || 0}%
              </div>
              <p className="text-xs text-muted-foreground">
                Average fat content
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg SNF</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.averageSnf?.toFixed(2) || 0}%
              </div>
              <p className="text-xs text-muted-foreground">
                Average SNF content
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Records
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.totalRecords || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Collection entries
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Filter and Table Section */}
      <Card className="border-0 shadow-none bg-transparent">
        <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Date Range Filter */}
            <Select value={dateFilter} onValueChange={handleDateFilterChange}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Date Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="week">Past 7 Days</SelectItem>
                <SelectItem value="month">Past 30 Days</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>

            {/* Farmer Filter (Admin Only) */}
            {isAdmin && (
              <Select
                value={farmerFilter}
                onValueChange={handleFarmerFilterChange}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Farmers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Farmers</SelectItem>
                  {farmers.map((farmer) => (
                    <SelectItem key={farmer.id} value={farmer.id}>
                      {farmer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}




            {/* Shift Filter */}
            <Select value={shiftFilter} onValueChange={handleShiftFilterChange}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="Shift" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Shifts</SelectItem>
                <SelectItem value="morning">Morning</SelectItem>
                <SelectItem value="evening">Evening</SelectItem>
              </SelectContent>
            </Select>

            {/* Payment Status Filter */}
            <Select
              value={statusFilter}
              onValueChange={handleStatusFilterChange}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="billed">Billed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear All Button (only show if filters are active) */}
            {(dateFilter !== "today" || farmerFilter !== "all" || shiftFilter !== "all" || statusFilter !== "all") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDateFilter("today");
                  setFarmerFilter("all");
                  setShiftFilter("all");
                  setStatusFilter("all");
                  setCurrentPage(1);

                }}
              >
                <X className="h-4 w-4 mr-1" />
                Clear Filters
              </Button>
            )}

          </div>
        </div>

        <div className="rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Shift</TableHead>
                {isAdmin && <TableHead>Farmer</TableHead>}
                <TableHead className="text-right">Quantity (L)</TableHead>
                <TableHead className="text-right">Fat (%)</TableHead>
                <TableHead className="text-right">SNF (%)</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading || isRefetching ? (
                // Table Loading Skeletons
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-16 rounded-full" />
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </TableCell>
                    )}
                    <TableCell className="text-right">
                      <Skeleton className="h-4 w-12 ml-auto" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Skeleton className="h-4 w-12 ml-auto" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Skeleton className="h-4 w-12 ml-auto" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-16 rounded-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : collections.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={isAdmin ? 7 : 6}
                    className="h-24 text-center"
                  >
                    <div className="text-center py-6 text-muted-foreground">
                      <Milk className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
                      <p className="text-base font-medium">
                        No collections found
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                collections.map((collection) => {
                  const shift = getShiftDisplay(collection.shift);
                  return (
                    <TableRow key={collection.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {format(
                              new Date(collection.createdAt),
                              "MMM dd, yyyy"
                            )}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(collection.createdAt), "hh:mm a")}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`${shift.color} ${shift.bg} border-0`}
                        >
                          <shift.icon className="h-3 w-3 mr-1" />
                          {shift.label}
                        </Badge>
                      </TableCell>
                      {isAdmin && (
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {collection.user?.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {collection.user?.email}
                            </span>
                          </div>
                        </TableCell>
                      )}
                      <TableCell className="text-right font-medium">
                        {collection.quantity.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        {collection.fatPercentage.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        {collection.snf.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            collection.isBilled ? "success" : "secondary"
                          }
                        >
                          {collection.isBilled ? "Billed" : "Pending"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-muted-foreground">
              Page {pagination.currentPage} of {pagination.totalPages}
              {" • "}
              {pagination.totalCount} total records
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={!pagination.hasPrevPage || isLoading}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={!pagination.hasNextPage || isLoading}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default MilkCollections;
