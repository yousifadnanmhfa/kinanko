import React, { useState, useEffect } from 'react';
import { supabaseService } from '@/services/supabaseService';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface CustomerStats {
  customerId: string;
  customerName: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentPercentage: number;
}

interface StatisticsSectionProps {
  onBack: () => void;
}

export default function StatisticsSection({ onBack }: StatisticsSectionProps) {
  const [stats, setStats] = useState<CustomerStats[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    setLoading(true);
    try {
      const [installments, customers] = await Promise.all([
        supabaseService.getInstallments(),
        supabaseService.getCustomers(),
      ]);

      const statsMap = new Map<string, CustomerStats>();

      installments.forEach((installment) => {
        if (!statsMap.has(installment.customerId)) {
          statsMap.set(installment.customerId, {
            customerId: installment.customerId,
            customerName: installment.customerName,
            totalAmount: 0,
            paidAmount: 0,
            remainingAmount: 0,
            paymentPercentage: 0,
          });
        }

        const stat = statsMap.get(installment.customerId)!;
        stat.totalAmount += installment.amount;
        stat.paidAmount += installment.amount - installment.remainingAmount;
        stat.remainingAmount += installment.remainingAmount;
      });

      // Calculate percentages
      statsMap.forEach((stat) => {
        stat.paymentPercentage = stat.totalAmount > 0 ? (stat.paidAmount / stat.totalAmount) * 100 : 0;
      });

      const statsArray = Array.from(statsMap.values()).sort((a, b) => b.totalAmount - a.totalAmount);
      setStats(statsArray);
    } catch (error: any) {
      toast.error(error.message || 'فشل تحميل الإحصائيات');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotals = () => {
    return stats.reduce(
      (acc, stat) => ({
        total: acc.total + stat.totalAmount,
        paid: acc.paid + stat.paidAmount,
        remaining: acc.remaining + stat.remainingAmount,
        customerCount: acc.customerCount + 1,
      }),
      { total: 0, paid: 0, remaining: 0, customerCount: 0 }
    );
  };

  const totals = calculateTotals();
  const overallPercentage = totals.total > 0 ? (totals.paid / totals.total) * 100 : 0;

  // Chart data
  const chartData = {
    labels: stats.slice(0, 10).map((s) => s.customerName),
    datasets: [
      {
        label: 'المبلغ المدفوع',
        data: stats.slice(0, 10).map((s) => s.paidAmount),
        backgroundColor: '#4cc9f0',
      },
      {
        label: 'المبلغ المتبقي',
        data: stats.slice(0, 10).map((s) => s.remainingAmount),
        backgroundColor: '#f9c74f',
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          font: {
            family: 'Cairo',
            size: 14,
          },
        },
      },
      title: {
        display: true,
        text: 'أعلى 10 عملاء حسب المبالغ',
        font: {
          family: 'Cairo',
          size: 18,
          weight: 'bold' as const,
        },
      },
    },
    scales: {
      x: {
        ticks: {
          font: {
            family: 'Cairo',
          },
        },
      },
      y: {
        ticks: {
          font: {
            family: 'Cairo',
          },
        },
      },
    },
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-green-500';
    if (percentage >= 50) return 'bg-blue-500';
    return 'bg-orange-500';
  };

  return (
    <div className="animate-fadeIn">
      {/* Hero Card */}
      <div
        className="card-neo mb-6 min-h-[200px] flex items-center justify-center relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-45"></div>
        <div className="relative z-10 text-center text-white">
          <h2 className="text-3xl font-black mb-2">الإحصائيات والتقارير</h2>
          <p className="text-white text-opacity-90">تحليل شامل للأداء والمدفوعات</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-6">
        <Button variant="outline" onClick={onBack} className="border-2">
          <ArrowRight className="ml-2" size={18} />
          العودة
        </Button>
        <Button variant="outline" onClick={loadStatistics} disabled={loading} className="border-2">
          <RefreshCw className={`ml-2 ${loading ? 'animate-spin' : ''}`} size={18} />
          تحديث
        </Button>
      </div>

      {/* Summary Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card-neo bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <p className="text-sm opacity-90 mb-1">عدد العملاء</p>
          <p className="text-3xl font-black">{totals.customerCount}</p>
        </div>
        <div className="card-neo bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <p className="text-sm opacity-90 mb-1">إجمالي المبالغ</p>
          <p className="text-3xl font-black">{totals.total.toFixed(2)}</p>
        </div>
        <div className="card-neo bg-gradient-to-br from-green-500 to-green-600 text-white">
          <p className="text-sm opacity-90 mb-1">إجمالي المدفوع</p>
          <p className="text-3xl font-black">{totals.paid.toFixed(2)}</p>
        </div>
        <div className="card-neo bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <p className="text-sm opacity-90 mb-1">إجمالي المتبقي</p>
          <p className="text-3xl font-black">{totals.remaining.toFixed(2)}</p>
        </div>
      </div>

      {/* Chart */}
      {stats.length > 0 && (
        <div className="card-neo mb-6">
          <div style={{ height: '400px' }}>
            <Bar data={chartData} options={chartOptions} />
          </div>
        </div>
      )}

      {/* Detailed Report */}
      <div className="card-neo overflow-hidden">
        <h3 className="text-xl font-bold mb-4">التقرير المفصل</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100 dark:bg-gray-800">
              <tr>
                <th className="p-3 text-center font-bold">اسم العميل</th>
                <th className="p-3 text-center font-bold">إجمالي المبلغ</th>
                <th className="p-3 text-center font-bold">المدفوع</th>
                <th className="p-3 text-center font-bold">المتبقي</th>
                <th className="p-3 text-center font-bold">نسبة التسديد</th>
              </tr>
            </thead>
            <tbody>
              {stats.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-gray-500">
                    لا توجد بيانات لعرضها
                  </td>
                </tr>
              ) : (
                stats.map((stat, index) => (
                  <tr
                    key={stat.customerId}
                    className={`border-t ${
                      index % 2 === 0 ? 'bg-white dark:bg-transparent' : 'bg-gray-50 dark:bg-gray-800 dark:bg-opacity-30'
                    }`}
                  >
                    <td className="p-3 text-center font-medium">{stat.customerName}</td>
                    <td className="p-3 text-center font-bold">{stat.totalAmount.toFixed(2)}</td>
                    <td className="p-3 text-center text-green-600 dark:text-green-400">
                      {stat.paidAmount.toFixed(2)}
                    </td>
                    <td className="p-3 text-center text-orange-600 dark:text-orange-400">
                      {stat.remainingAmount.toFixed(2)}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span className="font-bold">{stat.paymentPercentage.toFixed(1)}%</span>
                        <div className="w-full max-w-[120px] h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${getProgressColor(stat.paymentPercentage)} transition-all duration-300`}
                            style={{ width: `${Math.min(stat.paymentPercentage, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
