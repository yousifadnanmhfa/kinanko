import React, { useState, useEffect } from 'react';
import { supabaseService } from '@/services/supabaseService';
import { ArrowRight, Plus, RefreshCw, Trash2, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { toast } from 'sonner';

interface Item {
  id: string;
  name: string;
  description: string;
  createdAt?: Date;
}

interface ItemsSectionProps {
  onBack: () => void;
}

export default function ItemsSection({ onBack }: ItemsSectionProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    setLoading(true);
    try {
      const data = await supabaseService.getItems();
      setItems(data);
    } catch (error: any) {
      toast.error(error.message || 'فشل تحميل الأصناف');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('الرجاء إدخال اسم الصنف');
      return;
    }

    setLoading(true);
    try {
      if (editingId) {
        await supabaseService.updateItem(editingId, name, description);
        toast.success('تم تحديث الصنف بنجاح');
      } else {
        await supabaseService.createItem(name, description);
        toast.success('تم إضافة الصنف بنجاح');
      }
      
      setName('');
      setDescription('');
      setEditingId(null);
      loadItems();
    } catch (error: any) {
      toast.error(error.message || 'فشلت العملية');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item: Item) => {
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الصنف؟')) return;

    setLoading(true);
    try {
      await supabaseService.deleteItem(id);
      toast.success('تم حذف الصنف بنجاح');
      loadItems();
    } catch (error: any) {
      toast.error(error.message || 'فشل حذف الصنف');
    } finally {
      setLoading(false);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setName('');
    setDescription('');
  };

  return (
    <div className="animate-fadeIn">
      {/* Hero Card */}
      <div
        className="card-neo mb-6 min-h-[200px] flex items-center justify-center relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=1200&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-45"></div>
        <div className="relative z-10 text-center text-white">
          <h2 className="text-3xl font-black mb-2">إدارة الأصناف</h2>
          <p className="text-white text-opacity-90">أضف وعدل واحذف أصنافك</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-6">
        <Button variant="outline" onClick={onBack} className="border-2">
          <ArrowRight className="ml-2" size={18} />
          العودة
        </Button>
        <Button variant="outline" onClick={loadItems} disabled={loading} className="border-2">
          <RefreshCw className={`ml-2 ${loading ? 'animate-spin' : ''}`} size={18} />
          تحديث
        </Button>
      </div>

      {/* Add/Edit Form */}
      <div className="card-neo mb-6">
        <h3 className="text-xl font-bold mb-4">{editingId ? 'تعديل الصنف' : 'إضافة صنف جديد'}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">اسم الصنف</Label>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-neo mt-1"
              placeholder="مثال: هاتف ذكي"
              required
            />
          </div>
          <div>
            <Label htmlFor="description">المبلغ الكلي (د.ع) *</Label>
            <input
              id="description"
              type="number"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-neo mt-1 w-full"
              placeholder="أدخل المبلغ الكلي بالدينار العراقي..."
              min="0"
              required
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={loading} className="btn-primary flex-1">
              <Plus className="ml-2" size={18} />
              {editingId ? 'تحديث' : 'إضافة'}
            </Button>
            {editingId && (
              <Button type="button" onClick={cancelEdit} variant="outline" className="border-2">
                إلغاء
              </Button>
            )}
          </div>
        </form>
      </div>

      {/* Items Table */}
      <div className="card-neo overflow-hidden">
        <h3 className="text-xl font-bold mb-4">قائمة الأصناف</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100 dark:bg-gray-800">
              <tr>
                <th className="p-3 text-center font-bold">الاسم</th>
                <th className="p-3 text-center font-bold">المبلغ الكلي</th>
                <th className="p-3 text-center font-bold">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-gray-500">
                    لا توجد أصناف حالياً. أضف صنفاً جديداً!
                  </td>
                </tr>
              ) : (
                items.map((item, index) => (
                  <tr
                    key={item.id}
                    className={`border-t ${
                      index % 2 === 0 ? 'bg-white dark:bg-transparent' : 'bg-gray-50 dark:bg-gray-800 dark:bg-opacity-30'
                    }`}
                  >
                    <td className="p-3 text-center font-medium">{item.name}</td>
                    <td className="p-3 text-center font-bold text-green-600 dark:text-green-400">
                      {item.description ? new Intl.NumberFormat('ar-IQ').format(parseFloat(item.description)) + ' د.ع' : '—'}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex gap-2 justify-center">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(item)}
                          className="border-2 border-blue-500 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900"
                        >
                          <Edit2 size={16} />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(item.id)}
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
