import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, LogIn, UserPlus, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

type AuthMode = 'login' | 'register' | 'reset';

export default function AuthScreen() {
  const { login, register, resetPassword } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [loading, setLoading] = useState(false);
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        toast.success('تم تسجيل الدخول بنجاح!');
      } else if (mode === 'register') {
        if (!username) {
          toast.error('الرجاء إدخال اسم المستخدم');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
          setLoading(false);
          return;
        }
        await register(username, email, password);
        toast.success('تم التسجيل بنجاح! يرجى التحقق من بريدك الإلكتروني');
      } else if (mode === 'reset') {
        await resetPassword(email);
        toast.success('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني');
        setMode('login');
      }
    } catch (error: any) {
      const errorMsg = error.message || 'حدث خطأ ما';
      if (errorMsg.includes('502') || errorMsg.includes('Bad Gateway') || errorMsg.includes('network') || errorMsg.includes('fetch')) {
        toast.error('مشكلة في الاتصال بالخادم. يرجى المحاولة مرة أخرى بعد قليل.');
      } else {
        toast.error(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="card-neo animate-fadeIn" style={{ boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)' }}>
          {/* Logo/Title */}
          <div className="text-center mb-6">
            <h1 className="text-3xl font-black text-[#4361ee] mb-2">كنانكو</h1>
            <p className="text-gray-600 dark:text-gray-400">نظام إدارة الأقساط والمحاسبة</p>
            <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">
              سجل دخولك للوصول إلى بياناتك
            </p>
          </div>

          {/* Auth Mode Tabs */}
          <div className="flex gap-2 mb-6">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${
                mode === 'login'
                  ? 'bg-[#4361ee] text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
              }`}
            >
              <LogIn className="inline-block ml-2" size={16} />
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${
                mode === 'register'
                  ? 'bg-[#4361ee] text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
              }`}
            >
              <UserPlus className="inline-block ml-2" size={16} />
              تسجيل جديد
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <Label htmlFor="username">اسم المستخدم</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-neo mt-1"
                  placeholder="أدخل اسم المستخدم"
                  required
                />
              </div>
            )}

            <div>
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-neo mt-1"
                placeholder="example@email.com"
                required
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <Label htmlFor="password">كلمة المرور</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-neo mt-1"
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? (
                <Loader2 className="animate-spin mx-auto" size={20} />
              ) : mode === 'login' ? (
                'تسجيل الدخول'
              ) : mode === 'register' ? (
                'إنشاء حساب'
              ) : (
                'إرسال رابط الاستعادة'
              )}
            </Button>

            {mode === 'login' && (
              <button
                type="button"
                onClick={() => setMode('reset')}
                className="w-full text-center text-sm text-[#4361ee] hover:underline mt-2"
              >
                <KeyRound className="inline-block ml-1" size={14} />
                نسيت كلمة المرور؟
              </button>
            )}

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-center text-sm text-gray-600 dark:text-gray-400 hover:underline mt-2"
              >
                العودة لتسجيل الدخول
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
