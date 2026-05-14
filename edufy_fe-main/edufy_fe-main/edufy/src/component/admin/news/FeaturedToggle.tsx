"use client";

interface FeaturedToggleProps {
  value: boolean;
  onChange: (isFeatured: boolean) => void;
  disabled?: boolean;
}

const FeaturedToggle = ({ value, onChange, disabled }: FeaturedToggleProps) => {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-200">
      <input
        type="checkbox"
        checked={value}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-60"
      />
      <span>{value ? "Nổi bật" : "Thường"}</span>
    </label>
  );
};

export default FeaturedToggle;
