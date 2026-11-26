'use client';

import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'success' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  fullWidth?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading,
      fullWidth,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]';

    const variants = {
      primary:
        'bg-gradient-to-b from-sky-500 via-blue-600 to-blue-800 text-white hover:from-sky-600 hover:via-blue-700 hover:to-blue-900 shadow-sm focus:ring-blue-500',

      success:
        'bg-gradient-to-b from-emerald-500 to-green-700 text-white hover:from-emerald-600 hover:to-green-800 shadow-sm focus:ring-green-500',

      danger:
        'bg-gradient-to-b from-rose-500 to-red-700 text-white hover:from-rose-600 hover:to-red-800 shadow-sm focus:ring-red-500',

      ghost:
        'text-gray-700 bg-transparent hover:bg-gray-100 active:bg-gray-200 focus:ring-gray-400',

      outline:
        'border-2 border-gray-300 text-gray-800 bg-white hover:bg-gray-50 active:bg-gray-100 focus:ring-gray-400',
    };

    const sizes = {
      sm: 'px-3.5 py-2 text-sm min-h-[38px]',
      md: 'px-4 py-3 text-sm sm:text-base min-h-[44px]',
      lg: 'px-6 py-3.5 text-base sm:text-lg min-h-[52px]',
    };

    return (
      <button
        ref={ref}
        className={cn(
          baseStyles,
          variants[variant],
          sizes[size],
          fullWidth && 'w-full',
          className
        )}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <span className="mr-2 inline-flex h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
        )}

        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;