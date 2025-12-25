import React, { useState, useEffect } from 'react';
import { supabaseService } from '@/services/supabaseService';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface CustomerStatement {
  customerId: string;
  customerName: string;
  totalInstallments: number;
  totalPaid: number;
  totalRemaining: number;
  installmentCount: number;
  paidCount: number;
  pendingCount: number;
}

interface AccountStatementProps {
  onBack: () => void;
}

export default function AccountStatement({ onBack }: AccountStatementProps) {
  const [statements, setStatements] = useState<CustomerStatement[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStatements();
  }, []);

  const loadStatements = async () => {
    setLoading(true);
    try {
      const [installments, customers] = await Promise.all([
        supabaseService.getInstallments(),
        supabaseService.getCustomers(),
      ]);

      const statementMap = new Map<string, CustomerStatement>();

      installments.forEach((installment) => {
        if (!statementMap.has(installment.customerId)) {
          statementMap.set(installment.customerId, {
            customerId: installment.customerId,
            customerName: installment.customerName,
            totalInstallments: 0,
            totalPaid: 0,
            totalRemaining: 0,
            installmentCount: 0,
            paidCount: 0,
            pendingCount: 0,
          });
        }

        const statement = statementMap.get(installment.customerId)!;
        statement.totalInstallments += installment.amount;
        statement.totalPaid += installment.amount - installment.remainingAmount;
        statement.totalRemaining += installment.remainingAmount;
        statement.installmentCount++;
        
        if (installment.status === 'paid') {
          statement.paidCount++;
        } else {
          statement.pendingCount++;
        }
      });

      setStatements(Array.from(statementMap.values()));
    } catch (error: any) {
      toast.error(error.message || 'فشل تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const calculateOverallTotals = () => {
    return statements.reduce(
      (acc, statement) => ({
        totalInstallments: acc.totalInstallments + statement.totalInstallments,
        totalPaid: acc.totalPaid + statement.totalPaid,
        totalRemaining: acc.totalRemaining + statement.totalRemaining,
      }),
      { totalInstallments: 0, totalPaid: 0, totalRemaining: 0 }
    );
  };

  const totals = calculateOverallTotals();

  return (
    <div className="animate-fadeIn">
      {/* Hero Card */}
      <div
        className="card-neo mb-6 min-h-[200px] flex items-center justify-center relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1554224154-26032ffc0d07?w=1200&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-45"></div>
        <div className="relative z-10 text-center text-white">
          <h2 className="text-3xl font-black mb-2">كشف الحساب</h2>
          <p className="text-white text-opacity-90">ملخص شامل لجميع العملاء والأقساط</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-6">
        <Button variant="outline" onClick={onBack} className="border-2">
          <ArrowRight className="ml-2" size={18} />
          العودة
        </Button>
        <Button variant="outline" onClick={loadStatements} disabled={loading} className="border-2">
          <RefreshCw className={`ml-2 ${loading ? 'animate-spin' : ''}`} size={18} />
          تحديث
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card-neo bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <p className="text-sm opacity-90 mb-1">إجمالي الأقساط</p>
          <p className="text-3xl font-black">{totals.totalInstallments.toFixed(2)}</p>
        </div>
        <div className="card-neo bg-gradient-to-br from-green-500 to-green-600 text-white">
          <p className="text-sm opacity-90 mb-1">إجمالي المدفوع</p>
          <p className="text-3xl font-black">{totals.totalPaid.toFixed(2)}</p>
        </div>
        <div className="card-neo bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <p className="text-sm opacity-90 mb-1">إجمالي المتبقي</p>
          <p className="text-3xl font-black">{totals.totalRemaining.toFixed(2)}</p>
        </div>
      </div>

      {/* Statements Table */}
      <div className="card-neo overflow-hidden">
        <h3 className="text-xl font-bold mb-4">تفاصيل كشف الحساب</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100 dark:bg-gray-800">
              <tr>
                <th className="p-3 text-center font-bold">اسم العميل</th>
                <th className="p-3 text-center font-bold">عدد الأقساط</th>
                <th className="p-3 text-center font-bold">مسدد</th>
                <th className="p-3 text-center font-bold">معلق</th>
                <th className="p-3 text-center font-bold">إجمالي المبلغ</th>
                <th className="p-3 text-center font-bold">المدفوع</th>
                <th className="p-3 text-center font-bold">المتبقي</th>
              </tr>
            </thead>
            <tbody>
              {statements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-gray-500">
                    لا توجد بيانات لعرضها
                  </td>
                </tr>
              ) : (
                statements.map((statement, index) => (
                  <tr
                    key={statement.customerId}
                    className={`border-t ${
                      index % 2 === 0 ? 'bg-white dark:bg-transparent' : 'bg-gray-50 dark:bg-gray-800 dark:bg-opacity-30'
                    }`}
                  >
                    <td className="p-3 text-center font-medium">{statement.customerName}</td>
                    <td className="p-3 text-center">{statement.installmentCount}</td>
                    <td className="p-3 text-center">
                      <span className="badge-success">{statement.paidCount}</span>
                    </td>
                    <td className="p-3 text-center">
                      <span className="badge-pending">{statement.pendingCount}</span>
                    </td>
                    <td className="p-3 text-center font-bold">{statement.totalInstallments.toFixed(2)}</td>
                    <td className="p-3 text-center text-green-600 dark:text-green-400 font-bold">
                      {statement.totalPaid.toFixed(2)}
                    </td>
                    <td className="p-3 text-center text-orange-600 dark:text-orange-400 font-bold">
                      {statement.totalRemaining.toFixed(2)}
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
