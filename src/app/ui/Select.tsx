import clsx from 'clsx';

interface SelectOption {
  label: string;
  value: string;
  title?: string;
  disabled?: boolean;
}

interface SelectProps {
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  value: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  emptyMessage?: string;
  options: SelectOption[];
}

export const Select = ({
  onChange,
  id,
  name,
  value,
  options,
  ariaLabel,
  placeholder,
  className = '',
  disabled = false,
}: SelectProps) => {
  const combinedClasses = clsx(
    'px-2 py-[6px] text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors',
    {
      'bg-gray-100 text-gray-500 cursor-not-allowed opacity-50': disabled,
    },
    className,
  );

  return (
    <select
      id={id}
      name={name}
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={combinedClasses}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((option) => (
        <option
          key={option.value}
          disabled={option.disabled}
          title={option.title}
          value={option.value}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
};
