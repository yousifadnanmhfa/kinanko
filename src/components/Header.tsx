import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { LogOut, Moon, Sun, Cloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

export default function Header() {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleDarkMode } = useTheme();

  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  return (
    <header className="card-neo mb-6 sticky top-0 z-50">
      <div className="flex items-center justify-between">
        {/* Logo and App Name */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-[#4361ee] rounded-lg flex items-center justify-center text-white text-xl font-black">
            ك
          </div>
          <div>
            <h1 className="text-xl font-black text-[#4361ee]">كنانكو</h1>
            <p className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1">
              <Cloud size={12} />
              متصل بالسحابة
            </p>
          </div>
        </div>

        {/* User Info and Actions */}
        <div className="flex items-center gap-3">
          {/* User Avatar and Name */}
          <div className="flex items-center gap-2">
            <Avatar className="w-10 h-10 bg-[#1a73e8]">
              <AvatarFallback className="bg-[#1a73e8] text-white font-bold">
                {user ? getInitials(user.username) : 'U'}
              </AvatarFallback>
            </Avatar>
            <span className="username-gradient text-lg hidden sm:inline-block">
              {user?.username}
            </span>
          </div>

          {/* Dark Mode Toggle */}
          <Button
            variant="outline"
            size="icon"
            onClick={toggleDarkMode}
            className="rounded-lg border-2"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </Button>

          {/* Logout Button */}
          <Button
            variant="outline"
            onClick={logout}
            className="btn-danger border-2"
          >
            <LogOut className="ml-2" size={18} />
            <span className="hidden sm:inline">خروج</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
