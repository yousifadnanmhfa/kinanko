import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabaseService } from '@/services/supabaseService';
import { ArrowRight, Download, Upload, User, Trash2, KeyRound, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface SettingsSectionProps {
  onBack: () => void;
}

export default function SettingsSection({ onBack }: SettingsSectionProps) {
  const { user, updateUsername, updateEmail, updatePassword } = useAuth();
  const [loading, setLoading] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleUpdateUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newUsername.trim()) {
      toast.error('الرجاء إدخال اسم المستخدم الجديد');
      return;
    }

    setLoading(true);
    try {
      await updateUsername(newUsername);
      toast.success('تم تحديث اسم المستخدم بنجاح');
      setNewUsername('');
    } catch (error: any) {
      toast.error(error.message || 'فشل تحديث اسم المستخدم');
    } finally {
      setLoading(false);
    }
  };

  const handleClearData = async () => {
    if (confirm('تحذير: سيتم حذف جميع البيانات نهائياً. هل أنت متأكد؟')) {
      setLoading(true);
      try {
        await supabaseService.clearAllData();
        toast.success('تم حذف جميع البيانات');
      } catch (error: any) {
        toast.error(error.message || 'فشل حذف البيانات');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleExportData = async () => {
    setLoading(true);
    try {
      const exportData = await supabaseService.exportData();

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `kanankoo-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('تم تصدير البيانات بنجاح');
    } catch (error: any) {
      toast.error(error.message || 'فشل تصدير البيانات');
    } finally {
      setLoading(false);
    }
  };

  const handleImportData = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('تحذير: سيتم حذف جميع البيانات الحالية واستبدالها بالبيانات المستوردة. هل تريد المتابعة؟')) {
      e.target.value = '';
      return;
    }

    setLoading(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.items || !data.customers || !data.installments) {
        throw new Error('ملف غير صالح');
      }

      // Import data to Supabase
      await supabaseService.importData(data);

      toast.success('تم استيراد البيانات بنجاح');
      setTimeout(() => window.location.reload(), 1500);
    } catch (error: any) {
      toast.error(error.message || 'فشل استيراد البيانات');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="animate-fadeIn">
      {/* Hero Card */}
      <div
        className="card-neo mb-6 min-h-[200px] flex items-center justify-center relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=1200&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-45"></div>
        <div className="relative z-10 text-center text-white">
          <h2 className="text-3xl font-black mb-2">الإعدادات</h2>
          <p className="text-white text-opacity-90">إدارة حسابك وبياناتك</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-6">
        <Button variant="outline" onClick={onBack} className="border-2">
          <ArrowRight className="ml-2" size={18} />
          العودة
        </Button>
      </div>

      {/* User Information */}
      <div className="card-neo mb-6">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <User size={24} />
          معلومات المستخدم
        </h3>
        <div className="space-y-3 mb-4">
          <div>
            <Label>الاسم الحالي</Label>
            <p className="text-lg font-bold mt-1">{user?.username}</p>
          </div>
          <div>
            <Label>البريد الإلكتروني</Label>
            <p className="text-lg font-bold mt-1">{user?.email}</p>
          </div>
        </div>

        <form onSubmit={handleUpdateUsername} className="space-y-4 pt-4 border-t">
          <div>
            <Label htmlFor="newUsername">تحديث اسم المستخدم</Label>
            <Input
              id="newUsername"
              type="text"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="input-neo mt-1"
              placeholder="اسم المستخدم الجديد"
            />
          </div>
          <Button type="submit" disabled={loading} className="btn-primary w-full">
            تحديث الاسم
          </Button>
        </form>
      </div>

      {/* Change Email */}
      <div className="card-neo mb-6">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Mail size={24} />
          تغيير البريد الإلكتروني
        </h3>
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (!newEmail.trim()) {
            toast.error('الرجاء إدخال البريد الإلكتروني الجديد');
            return;
          }
          setLoading(true);
          try {
            await updateEmail(newEmail);
            toast.success('تم إرسال رابط التأكيد إلى بريدك الإلكتروني الجديد');
            setNewEmail('');
          } catch (error: any) {
            toast.error(error.message || 'فشل تحديث البريد الإلكتروني');
          } finally {
            setLoading(false);
          }
        }} className="space-y-4">
          <div>
            <Label htmlFor="newEmail">البريد الإلكتروني الجديد</Label>
            <Input
              id="newEmail"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="input-neo mt-1"
              placeholder="example@email.com"
            />
          </div>
          <Button type="submit" disabled={loading} className="btn-primary w-full">
            تحديث البريد الإلكتروني
          </Button>
        </form>
      </div>

      {/* Change Password */}
      <div className="card-neo mb-6">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <KeyRound size={24} />
          تغيير كلمة المرور
        </h3>
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (!newPassword || !confirmPassword) {
            toast.error('الرجاء ملء جميع الحقول');
            return;
          }
          if (newPassword.length < 6) {
            toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
            return;
          }
          if (newPassword !== confirmPassword) {
            toast.error('كلمة المرور غير متطابقة');
            return;
          }
          setLoading(true);
          try {
            await updatePassword(newPassword);
            toast.success('تم تحديث كلمة المرور بنجاح');
            setNewPassword('');
            setConfirmPassword('');
          } catch (error: any) {
            toast.error(error.message || 'فشل تحديث كلمة المرور');
          } finally {
            setLoading(false);
          }
        }} className="space-y-4">
          <div>
            <Label htmlFor="newPassword">كلمة المرور الجديدة</Label>
            <Input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-neo mt-1"
              placeholder="••••••••"
              minLength={6}
            />
          </div>
          <div>
            <Label htmlFor="confirmPassword">تأكيد كلمة المرور</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-neo mt-1"
              placeholder="••••••••"
              minLength={6}
            />
          </div>
          <Button type="submit" disabled={loading} className="btn-primary w-full">
            تحديث كلمة المرور
          </Button>
        </form>
      </div>

      {/* Data Management */}
      <div className="card-neo">
        <h3 className="text-xl font-bold mb-4">إدارة البيانات</h3>
        <div className="space-y-3">
          <Button
            variant="outline"
            onClick={handleExportData}
            disabled={loading}
            className="w-full border-2 border-green-500 text-green-500 hover:bg-green-50 dark:hover:bg-green-900"
          >
            <Download className="ml-2" size={18} />
            تصدير البيانات (JSON)
          </Button>
          
          <div>
            <input
              type="file"
              accept=".json"
              onChange={handleImportData}
              disabled={loading}
              className="hidden"
              id="importFile"
            />
            <Button
              variant="outline"
              onClick={() => document.getElementById('importFile')?.click()}
              disabled={loading}
              className="w-full border-2 border-orange-500 text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900"
            >
              <Upload className="ml-2" size={18} />
              استيراد البيانات (JSON)
            </Button>
          </div>

          <p className="text-sm text-gray-600 dark:text-gray-400 pt-2">
            ⚠️ تنبيه: استيراد البيانات سيحذف جميع البيانات الحالية
          </p>

          <Button
            variant="outline"
            onClick={handleClearData}
            disabled={loading}
            className="w-full border-2 border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-900 mt-4"
          >
            <Trash2 className="ml-2" size={18} />
            حذف جميع البيانات
          </Button>
        </div>
      </div>
    </div>
  );
}
