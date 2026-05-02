// Reports Page Component
import React from 'react';
import { useAuthStore } from '../stores/authStore.js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { BarChart3, TrendingUp, PieChart, FileText, Download } from 'lucide-react';
import { Button } from '../components/ui/button';

const Reports = () => {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="space-y-8 pb-10">
      {/* Premium Hero Section with Background Image */}
      <div className="relative h-[250px] w-full overflow-hidden rounded-3xl shadow-2xl">
        {/* Background Image: Modern Dairy Analytics Aesthetic */}
        <img 
          src="https://images.unsplash.com/photo-1500595046743-cd271d694d30?q=80&w=2074&auto=format&fit=crop" 
          alt="Dairy Farm" 
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Gradient Overlay for Readability and Depth */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-transparent"></div>
        
        {/* Content Overlay */}
        <div className="relative z-10 flex h-full flex-col justify-center px-10 text-white">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-emerald-500/20 backdrop-blur-md rounded-2xl border border-emerald-500/30">
              <BarChart3 className="h-8 w-8 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight">
                {isAdmin ? 'Operational Analytics' : 'Performance Insights'}
              </h1>
              <p className="text-slate-200 mt-1 max-w-lg">
                {isAdmin 
                  ? 'Real-time data visualization for enterprise-level dairy management.' 
                  : 'Detailed breakdown of your milk production and quality metrics.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         {[
           { label: 'Efficiency', val: '94%', icon: TrendingUp, color: 'text-blue-500' },
           { label: 'Reports Gen.', val: '12', icon: FileText, color: 'text-purple-500' },
           { label: 'Data Accuracy', val: '99.9%', icon: BarChart3, color: 'text-emerald-500' },
           { label: 'Forecast', val: '+5.2%', icon: PieChart, color: 'text-orange-500' }
         ].map((stat, i) => (
           <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
              <div className={`p-2 rounded-lg bg-slate-50 ${stat.color}`}>
                <stat.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase">{stat.label}</p>
                <p className="text-xl font-bold text-slate-800">{stat.val}</p>
              </div>
           </div>
         ))}
      </div>

      {/* Glassmorphism Main Content Card */}
      <Card className="border-0 shadow-xl overflow-hidden bg-white/80 backdrop-blur-md">
        <CardHeader className="border-b bg-slate-50/30 pb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <PieChart className="h-6 w-6 text-emerald-600" />
                {isAdmin ? 'System Intelligence' : 'Personal Growth Report'}
              </CardTitle>
              <CardDescription className="text-slate-500">
                {isAdmin 
                  ? 'High-level business intelligence and financial operational trends' 
                  : 'Track your collection history and quality trends over time'}
              </CardDescription>
            </div>
            <Button className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl px-6">
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent className="relative min-h-[300px] flex items-center justify-center">
          {/* Subtle Background Watermark Image */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none flex items-center justify-center">
             <img 
               src="https://cdn-icons-png.flaticon.com/512/2304/2304880.png" 
               alt="watermark" 
               className="w-64 h-64 grayscale"
             />
          </div>

          <div className="relative z-10 text-center space-y-6 max-w-md">
            <div className="mx-auto w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center border border-emerald-100">
              <BarChart3 className="h-10 w-10 text-emerald-600 animate-pulse" />
            </div>
            
            <div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">
                {isAdmin ? 'Generating Enterprise Reports...' : 'Compiling Your Data...'}
              </h3>
              <p className="text-slate-500">
                The analytics engine is currently processing real-time data from the collection centers. 
                Full visualization dashboard will sync once the backend connection is established.
              </p>
            </div>

            <div className="flex gap-3 justify-center">
                <div className="h-1.5 w-12 bg-emerald-500 rounded-full"></div>
                <div className="h-1.5 w-8 bg-emerald-200 rounded-full"></div>
                <div className="h-1.5 w-4 bg-emerald-100 rounded-full"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Reports;