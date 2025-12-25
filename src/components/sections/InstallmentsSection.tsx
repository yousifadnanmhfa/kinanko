import React, { useState, useEffect } from 'react';
import { supabaseService } from '@/services/supabaseService';
import { ArrowRight, Plus, RefreshCw, Trash2, DollarSign, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

interface Customer {
  id: string;
  name: string;
}

interface Item {
  id: string;
  name: string;
  description: string;
  price?: number;
}

interface Installment {
  id: string;
  customerId: string;
  customerName: string;
  itemId?: string;
  itemName?: string;
  amount: number;
  remainingAmount: number;
  status: 'pending' | 'paid';
  paymentDate?: Date;
  createdAt?: Date;
}

interface InstallmentsSectionProps {
  onBack: () => void;
  onUpdate: () => void;
}

// تنسيق العملة العراقية
const formatIQD = (amount: number) => {
  return new Intl.NumberFormat('ar-IQ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount) + ' د.ع';
};

export default function InstallmentsSection({ onBack, onUpdate }: InstallmentsSectionProps) {
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedItemPrice, setSelectedItemPrice] = useState<number>(0);

  // حساب المبلغ الغير مسدد
  const totalUnpaid = installments
    .filter(i => i.status === 'pending')
    .reduce((sum, i) => sum + i.remainingAmount, 0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [installmentsData, customersData, itemsData] = await Promise.all([
        supabaseService.getInstallments(),
        supabaseService.getCustomers(),
        supabaseService.getItems(),
      ]);
      setInstallments(installmentsData);
      setCustomers(customersData);
      setItems(itemsData);
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || 'فشل تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  // عند اختيار صنف، نضع السعر تلقائياً
  const handleItemChange = (itemId: string) => {
    setSelectedItemId(itemId);
    const item = items.find(i => i.id === itemId);
    if (item) {
      // استخدام الوصف كسعر (المبلغ الكلي)
      const price = parseFloat(item.description) || item.price || 0;
      setSelectedItemPrice(price);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCustomerId || !selectedItemId) {
      toast.error('الرجاء اختيار العميل والصنف');
      return;
    }

    if (selectedItemPrice <= 0) {
      toast.error('لا يوجد سعر للصنف المحدد');
      return;
    }

    setLoading(true);
    try {
      const item = items.find(i => i.id === selectedItemId);
      await supabaseService.createInstallment(
        selectedCustomerId, 
        selectedItemPrice,
        selectedItemId,
        item?.name
      );
      toast.success('تم إضافة القسط بنجاح');
      setSelectedCustomerId('');
      setSelectedItemId('');
      setSelectedItemPrice(0);
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'فشلت العملية');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (installmentId: string, currentRemaining: number) => {
    const paymentAmount = prompt(`المبلغ المتبقي: ${formatIQD(currentRemaining)}\nأدخل مبلغ التسديد:`);
    
    if (!paymentAmount) return;
    
    const amountToPay = Number(paymentAmount);
    if (isNaN(amountToPay) || amountToPay <= 0) {
      toast.error('الرجاء إدخال مبلغ صحيح');
      return;
    }

    if (amountToPay > currentRemaining) {
      toast.error('المبلغ المدخل أكبر من المبلغ المتبقي');
      return;
    }

    setLoading(true);
    try {
      await supabaseService.makePayment(installmentId, amountToPay);
      toast.success('تم تسديد القسط بنجاح');
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'فشل تسديد القسط');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا القسط؟')) return;

    setLoading(true);
    try {
      await supabaseService.deleteInstallment(id);
      toast.success('تم حذف القسط بنجاح');
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'فشل حذف القسط');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fadeIn">
      {/* Hero Card */}
      <div
        className="card-neo mb-6 min-h-[200px] flex items-center justify-center relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=1200&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-45"></div>
        <div className="relative z-10 text-center text-white">
          <h2 className="text-3xl font-black mb-2">إدارة الأقساط</h2>
          <p className="text-white text-opacity-90">أضف الأقساط وسددها وتابع حالتها</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <Button variant="outline" onClick={onBack} className="border-2">
          <ArrowRight className="ml-2" size={18} />
          العودة
        </Button>
        <Button variant="outline" onClick={loadData} disabled={loading} className="border-2">
          <RefreshCw className={`ml-2 ${loading ? 'animate-spin' : ''}`} size={18} />
          تحديث
        </Button>
        
        {/* أيقونة إشعارات المبلغ الغير مسدد */}
        {totalUnpaid > 0 && (
          <div className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-orange-500 text-white px-4 py-2 rounded-lg border-2 border-red-600 shadow-lg animate-pulse">
            <Bell size={20} />
            <span className="font-bold">غير مسدد:</span>
            <span className="font-black">{formatIQD(totalUnpaid)}</span>
          </div>
        )}
      </div>

      {/* Add Form */}
      <div className="card-neo mb-6">
        <h3 className="text-xl font-bold mb-4">إضافة قسط جديد</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="customer">اختر العميل *</Label>
            <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId} required>
              <SelectTrigger className="input-neo mt-1">
                <SelectValue placeholder="اختر عميلاً..." />
              </SelectTrigger>
              <SelectContent>
                {customers.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id}>
                    {customer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="item">اختر الصنف *</Label>
            <Select value={selectedItemId} onValueChange={handleItemChange} required>
              <SelectTrigger className="input-neo mt-1">
                <SelectValue placeholder="اختر صنفاً..." />
              </SelectTrigger>
              <SelectContent>
                {items.map((item) => {
                  const price = parseFloat(item.description) || item.price || 0;
                  return (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name} - {formatIQD(price)}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          {selectedItemPrice > 0 && (
            <div className="p-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg border-2 border-blue-600">
              <div className="flex justify-between items-center">
                <span className="font-bold">المبلغ الكلي:</span>
                <span className="font-black text-xl">{formatIQD(selectedItemPrice)}</span>
              </div>
            </div>
          )}
          <Button type="submit" disabled={loading || customers.length === 0 || items.length === 0} className="btn-primary w-full">
            <Plus className="ml-2" size={18} />
            إضافة القسط
          </Button>
        </form>
      </div>

      {/* Installments Table */}
      <div className="card-neo overflow-hidden">
        <h3 className="text-xl font-bold mb-4">قائمة الأقساط ({installments.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100 dark:bg-gray-800">
              <tr>
                <th className="p-3 text-center font-bold">اسم العميل</th>
                <th className="p-3 text-center font-bold">الصنف</th>
                <th className="p-3 text-center font-bold">المبلغ الإجمالي</th>
                <th className="p-3 text-center font-bold">المبلغ المتبقي</th>
                <th className="p-3 text-center font-bold">الحالة</th>
                <th className="p-3 text-center font-bold">تاريخ التسديد</th>
                <th className="p-3 text-center font-bold">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {installments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-gray-500">
                    لا توجد أقساط حالياً. أضف قسطاً جديداً!
                  </td>
                </tr>
              ) : (
                installments.map((installment, index) => (
                  <tr
                    key={installment.id}
                    className={`border-t ${
                      index % 2 === 0 ? 'bg-white dark:bg-transparent' : 'bg-gray-50 dark:bg-gray-800 dark:bg-opacity-30'
                    }`}
                  >
                    <td className="p-3 text-center font-medium">{installment.customerName}</td>
                    <td className="p-3 text-center text-sm">{installment.itemName || '—'}</td>
                    <td className="p-3 text-center">{formatIQD(installment.amount)}</td>
                    <td className="p-3 text-center font-bold text-red-600 dark:text-red-400">{formatIQD(installment.remainingAmount)}</td>
                    <td className="p-3 text-center">
                      {installment.status === 'paid' ? (
                        <span className="badge-success">مسدد</span>
                      ) : (
                        <span className="badge-pending">قيد الدفع</span>
                      )}
                    </td>
                    <td className="p-3 text-center text-sm">
                      {installment.paymentDate
                        ? format(new Date(installment.paymentDate), 'dd/MM/yyyy', { locale: ar })
                        : '—'}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex gap-2 justify-center">
                        {installment.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handlePayment(installment.id, installment.remainingAmount)}
                            className="border-2 border-green-500 text-green-500 hover:bg-green-50 dark:hover:bg-green-900"
                          >
                            <DollarSign size={16} />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(installment.id)}
                          className="border-2 border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-900"
                        >
                          <Trash2 size={16} />
                        </Button>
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
