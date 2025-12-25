import React, { useState, useEffect } from 'react';
import { supabaseService } from '@/services/supabaseService';
import { ArrowRight, Plus, RefreshCw, Trash2, Edit2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  initialPayment: number;
  monthlyInstallment: number;
  createdAt?: Date;
}

interface CustomersSectionProps {
  onBack: () => void;
}

export default function CustomersSection({ onBack }: CustomersSectionProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    initialPayment: '',
    monthlyInstallment: '',
  });

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = customers.filter((customer) =>
        customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.phone.includes(searchTerm)
      );
      setFilteredCustomers(filtered);
    } else {
      setFilteredCustomers(customers);
    }
  }, [searchTerm, customers]);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const data = await supabaseService.getCustomers();
      setCustomers(data);
      setFilteredCustomers(data);
    } catch (error: any) {
      toast.error(error.message || 'فشل تحميل العملاء');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.phone.trim()) {
      toast.error('الرجاء إدخال الاسم ورقم الهاتف على الأقل');
      return;
    }

    setLoading(true);
    try {
      const data = {
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        initialPayment: Number(formData.initialPayment) || 0,
        monthlyInstallment: Number(formData.monthlyInstallment) || 0,
      };

      if (editingId) {
        await supabaseService.updateCustomer(editingId, data);
        toast.success('تم تحديث العميل بنجاح');
      } else {
        await supabaseService.createCustomer(data);
        toast.success('تم إضافة العميل بنجاح');
      }

      resetForm();
      loadCustomers();
    } catch (error: any) {
      toast.error(error.message || 'فشلت العملية');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (customer: Customer) => {
    setEditingId(customer.id);
    setFormData({
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      initialPayment: customer.initialPayment.toString(),
      monthlyInstallment: customer.monthlyInstallment.toString(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) return;

    setLoading(true);
    try {
      await supabaseService.deleteCustomer(id);
      toast.success('تم حذف العميل بنجاح');
      loadCustomers();
    } catch (error: any) {
      toast.error(error.message || 'فشل حذف العميل');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      name: '',
      phone: '',
      address: '',
      initialPayment: '',
      monthlyInstallment: '',
    });
  };

  return (
    <div className="animate-fadeIn">
      {/* Hero Card */}
      <div
        className="card-neo mb-6 min-h-[200px] flex items-center justify-center relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1557426272-fc759fdf7a8d?w=1200&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-45"></div>
        <div className="relative z-10 text-center text-white">
          <h2 className="text-3xl font-black mb-2">إدارة العملاء</h2>
          <p className="text-white text-opacity-90">أضف وعدل واحذف بيانات عملائك</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-6">
        <Button variant="outline" onClick={onBack} className="border-2">
          <ArrowRight className="ml-2" size={18} />
          العودة
        </Button>
        <Button variant="outline" onClick={loadCustomers} disabled={loading} className="border-2">
          <RefreshCw className={`ml-2 ${loading ? 'animate-spin' : ''}`} size={18} />
          تحديث
        </Button>
      </div>

      {/* Search Bar */}
      <div className="card-neo mb-6">
        <Label htmlFor="search">بحث عن عميل</Label>
        <div className="relative mt-2">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <Input
            id="search"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-neo pr-10"
            placeholder="ابحث بالاسم أو رقم الهاتف..."
          />
        </div>
      </div>

      {/* Add/Edit Form */}
      <div className="card-neo mb-6">
        <h3 className="text-xl font-bold mb-4">{editingId ? 'تعديل العميل' : 'إضافة عميل جديد'}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">الاسم الكامل *</Label>
              <Input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-neo mt-1"
                placeholder="أحمد محمد"
                required
              />
            </div>
            <div>
              <Label htmlFor="phone">رقم الهاتف *</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input-neo mt-1"
                placeholder="0501234567"
                required
              />
            </div>
          </div>
          <div>
            <Label htmlFor="address">العنوان</Label>
            <Input
              id="address"
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="input-neo mt-1"
              placeholder="الرياض، حي النخيل"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="initialPayment">المبلغ المقدم</Label>
              <Input
                id="initialPayment"
                type="number"
                value={formData.initialPayment}
                onChange={(e) => setFormData({ ...formData, initialPayment: e.target.value })}
                className="input-neo mt-1"
                placeholder="0"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <Label htmlFor="monthlyInstallment">القسط الشهري</Label>
              <Input
                id="monthlyInstallment"
                type="number"
                value={formData.monthlyInstallment}
                onChange={(e) => setFormData({ ...formData, monthlyInstallment: e.target.value })}
                className="input-neo mt-1"
                placeholder="0"
                min="0"
                step="0.01"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={loading} className="btn-primary flex-1">
              <Plus className="ml-2" size={18} />
              {editingId ? 'تحديث' : 'إضافة'}
            </Button>
            {editingId && (
              <Button type="button" onClick={resetForm} variant="outline" className="border-2">
                إلغاء
              </Button>
            )}
          </div>
        </form>
      </div>

      {/* Customers Table */}
      <div className="card-neo overflow-hidden">
        <h3 className="text-xl font-bold mb-4">قائمة العملاء ({filteredCustomers.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100 dark:bg-gray-800">
              <tr>
                <th className="p-3 text-center font-bold">الاسم</th>
                <th className="p-3 text-center font-bold">الهاتف</th>
                <th className="p-3 text-center font-bold">العنوان</th>
                <th className="p-3 text-center font-bold">المبلغ المقدم</th>
                <th className="p-3 text-center font-bold">القسط الشهري</th>
                <th className="p-3 text-center font-bold">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-gray-500">
                    {searchTerm ? 'لا توجد نتائج مطابقة' : 'لا يوجد عملاء حالياً. أضف عميلاً جديداً!'}
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer, index) => (
                  <tr
                    key={customer.id}
                    className={`border-t ${
                      index % 2 === 0 ? 'bg-white dark:bg-transparent' : 'bg-gray-50 dark:bg-gray-800 dark:bg-opacity-30'
                    }`}
                  >
                    <td className="p-3 text-center font-medium">{customer.name}</td>
                    <td className="p-3 text-center">{customer.phone}</td>
                    <td className="p-3 text-center text-sm text-gray-600 dark:text-gray-400">
                      {customer.address || '—'}
                    </td>
                    <td className="p-3 text-center">{customer.initialPayment.toFixed(2)}</td>
                    <td className="p-3 text-center">{customer.monthlyInstallment.toFixed(2)}</td>
                    <td className="p-3 text-center">
                      <div className="flex gap-2 justify-center">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(customer)}
                          className="border-2 border-blue-500 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900"
                        >
                          <Edit2 size={16} />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(customer.id)}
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
