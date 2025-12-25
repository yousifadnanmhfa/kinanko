-- تعطيل RLS للجداول التي يحتاجها trigger إنشاء المستخدم
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings DISABLE ROW LEVEL SECURITY;

-- إعادة إنشاء الدالة مع تحسينات
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (
    NEW.id, 
    NEW.email, 
    COALESCE(NEW.raw_user_meta_data->>'username', NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  
  INSERT INTO user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- حذف وإعادة إنشاء الـ trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- إعادة تفعيل RLS مع سياسات جديدة محسنة
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- سياسة لجدول profiles - السماح للمستخدم برؤية وتعديل بياناته
DROP POLICY IF EXISTS "profiles_user_policy" ON profiles;
CREATE POLICY "profiles_user_policy" ON profiles 
FOR ALL USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- السماح بالإدراج للدالة
DROP POLICY IF EXISTS "profiles_insert_policy" ON profiles;
CREATE POLICY "profiles_insert_policy" ON profiles 
FOR INSERT WITH CHECK (true);

-- سياسة لجدول user_settings
DROP POLICY IF EXISTS "user_settings_user_policy" ON user_settings;
CREATE POLICY "user_settings_user_policy" ON user_settings 
FOR ALL USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- السماح بالإدراج للدالة
DROP POLICY IF EXISTS "user_settings_insert_policy" ON user_settings;
CREATE POLICY "user_settings_insert_policy" ON user_settings 
FOR INSERT WITH CHECK (true);

-- إضافة UNIQUE constraint على user_id في user_settings
ALTER TABLE user_settings DROP CONSTRAINT IF EXISTS user_settings_user_id_key;
ALTER TABLE user_settings ADD CONSTRAINT user_settings_user_id_key UNIQUE (user_id);
