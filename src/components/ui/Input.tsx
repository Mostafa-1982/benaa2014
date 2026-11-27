import React from 'react';

interface BaseFieldProps {
  label?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  containerClassName?: string;
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>, BaseFieldProps {
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
}

const fieldBaseClass =
  'w-full rounded-lg border border-slate-300 dark:border-[#2B3B58] bg-white dark:bg-[#0E1729] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm transition-colors duration-150 focus:outline-none focus:border-[#B48A3E] dark:focus:border-[#C9A24D] focus:ring-2 focus:ring-[#B48A3E]/15 disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-900/50';

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  required,
  startIcon,
  endIcon,
  containerClassName = '',
  className = '',
  id,
  ...props
}) => {
  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
          {required && <span className="text-rose-500 ms-1">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {startIcon && (
          <span className="pointer-events-none absolute start-3 text-slate-400 dark:text-slate-500 flex items-center">
            {startIcon}
          </span>
        )}
        <input
          id={id}
          required={required}
          className={`${fieldBaseClass} h-9.5 ${startIcon ? 'ps-9' : 'px-3'} ${endIcon ? 'pe-9' : 'px-3'} ${
            error ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/15' : ''
          } ${className}`}
          {...props}
        />
        {endIcon && (
          <span className="absolute end-3 text-slate-400 dark:text-slate-500 flex items-center">{endIcon}</span>
        )}
      </div>
      {error ? (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
      ) : null}
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement>, BaseFieldProps {}

export const Select: React.FC<SelectProps> = ({
  label,
  helperText,
  error,
  required,
  containerClassName = '',
  className = '',
  id,
  children,
  ...props
}) => {
  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
          {required && <span className="text-rose-500 ms-1">*</span>}
        </label>
      )}
      <select
        id={id}
        required={required}
        className={`${fieldBaseClass} h-9.5 px-3 ${
          error ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/15' : ''
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
      ) : null}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement>, BaseFieldProps {}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  helperText,
  error,
  required,
  containerClassName = '',
  className = '',
  id,
  ...props
}) => {
  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
          {required && <span className="text-rose-500 ms-1">*</span>}
        </label>
      )}
      <textarea
        id={id}
        required={required}
        className={`${fieldBaseClass} p-3 min-h-[84px] ${
          error ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/15' : ''
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
      ) : null}
    </div>
  );
};
