import { useState } from "react";
import { useAppStore } from "../../store/store";

export function MonthlySetting({
  newData,
  setNewData,
  align = "left",
}: {
  newData?: boolean;
  setNewData?: React.Dispatch<React.SetStateAction<boolean>>;
  align?: "left" | "right";
}) {
  // UI — toggle antara arrow dan dropdown
  const [showDropdown, setShowDropdown] = useState(false);
  const month = useAppStore((state) => state.month);
  const year = useAppStore((state) => state.year);
  const setMonth = useAppStore((state) => state.setMonth);
  const setYear = useAppStore((state) => state.setYear);
  const now = new Date();

  const MONTH_NAMES = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];

  const prev = () => {
    if (month === 0) {
      if (year <= now.getFullYear()) return; // block ke tahun sebelumnya
      setMonth(11);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  };

  const next = () => {
    const current = new Date();
    // optional: block future month
    if (year === current.getFullYear() && month === current.getMonth()) return;
    if (month === 11) {
      setMonth(0);
      setYear(year + 1);
    } else setMonth(month + 1);
  };

  // untuk dropdown — generate list 12 bulan tahun ini
  const monthOptions = Array.from({ length: 12 }, (_, i) => ({
    label: `${MONTH_NAMES[i]} ${now.getFullYear()}`,
    year: now.getFullYear(),
    month: i,
    disabled: i > now.getMonth(),
  }));

  return (
    <div className="relative flex items-center gap-2">
      <button
        type="button"
        className="w-8 h-8 bg-surface border border-border rounded-[9px] flex items-center justify-center text-sm text-ink-2 cursor-pointer"
        onClick={() => {
          prev();
          setNewData?.((prevVal) => !prevVal);
        }}
      >
        ‹
      </button>
      <button
        type="button"
        className="text-base font-bold text-ink cursor-pointer"
        onClick={() => setShowDropdown((p) => !p)}
      >
        {MONTH_NAMES[month]} {year}
      </button>
      <button
        type="button"
        className="w-8 h-8 bg-surface border border-border rounded-[9px] flex items-center justify-center text-sm text-ink-2 cursor-pointer"
        onClick={() => {
          next();
          setNewData?.((prevVal) => !prevVal);
        }}
      >
        ›
      </button>

      {showDropdown && (
        <div
          className={`absolute top-full mt-2 ${
            align === "right" ? "right-0" : "left-0"
          } max-h-56 overflow-y-auto hide-scrollbar bg-surface border border-border rounded-[9px] shadow-lg z-20 min-w-[160px]`}
        >
          {monthOptions.map((opt) => (
            <button
              key={opt.month}
              type="button"
              disabled={opt.disabled}
              onClick={() => {
                if (opt.disabled) return;
                setYear(opt.year);
                setMonth(opt.month);
                setShowDropdown(false);
                setNewData?.(!newData);
              }}
              className={`block w-full text-left whitespace-nowrap px-4 py-2 text-sm text-ink hover:bg-ink/10 cursor-pointer ${
                opt.month === month && opt.year === year
                  ? "bg-amber-light font-bold text-amber"
                  : ""
              } ${opt.disabled ? "opacity-30 cursor-not-allowed" : ""}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
