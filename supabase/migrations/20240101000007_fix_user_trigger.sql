-- تعطيل RLS مؤقتاً للجداول المطلوبة
ALTER TABLE IF EXISTS profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_settings DISABLE ROW LEVEL SECURITY;

-- حذف الـ trigger القديم
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- حذف الدالة القديمة
DROP FUNCTION IF EXISTS handle_new_user();

-- إنشاء دالة جديدة محسنة
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- إدراج في profiles
  BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'username', NEW.raw_user_meta_data->>'full_name', '')
    );
  EXCEPTION WHEN unique_violation THEN
    NULL;
  WHEN OTHERS THEN
    NULL;
  END;

  -- إدراج في user_settings
  BEGIN
    INSERT INTO public.user_settings (user_id)
    VALUES (NEW.id);
  EXCEPTION WHEN unique_violation THEN
    NULL;
  WHEN OTHERS THEN
    NULL;
  END;

  RETURN NEW;
END;
$$;

-- إنشاء الـ trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- منح الصلاحيات للدالة
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;
