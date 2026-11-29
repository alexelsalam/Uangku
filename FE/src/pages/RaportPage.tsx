import { useEffect, useMemo } from "react";
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from "recharts";
import { formatIDR, getDateRangeParams } from "../utils/index";
import { useAppStore } from "../store/store";
import { CATEGORIES, FALLBACK_META } from "../data/catergoryMeta";
import { useShallow } from "zustand/react/shallow";
import { MonthlySetting } from "../components/ui/MonthlySetting";

export function ReportPage() {
  const {
    total,
    allTransactions,
    dataBarTransactions,
    dataPieTransactions,
    getDataPieTransactions,
    getDataBarTransactions,
    getAllTransactions,
    getTotal,
    month,
    year,
  } = useAppStore(
    useShallow((state) => ({
      total: state.total,
      allTransactions: state.allTransactions,
      dataBarTransactions: state.dataBarTransactions,
      dataPieTransactions: state.dataPieTransactions,
      getDataPieTransactions: state.getDataPieTransactions,
      getDataBarTransactions: state.getDataBarTransactions,
      getAllTransactions: state.getAllTransactions,
      getTotal: state.getTotal,
      month: state.month,
      year: state.year,
    })),
  );

  const { query } = getDateRangeParams(year, month);
  const pieQuery = `tipe=Pengeluaran&${query}`;
  useEffect(() => {
    getAllTransactions(null, query);
    getTotal(query);
    getDataBarTransactions();
    getDataPieTransactions(pieQuery);
  }, [
    getAllTransactions,
    getTotal,
    getDataBarTransactions,
    getDataPieTransactions,
    query,
    pieQuery,
  ]);

  const totalIncome = total.pemasukan;
  const totalExpense = total.pengeluaran;
  const {
    formattedTotalIncome,
    formattedTotalExpense,
    formatBalance,
    txCount,
  } = useMemo(() => {
    return {
      formattedTotalIncome: formatIDR(totalIncome),
      formattedTotalExpense: formatIDR(totalExpense),
      formatBalance: formatIDR(totalIncome - totalExpense),
      txCount: allTransactions.length,
    };
  }, [totalIncome, totalExpense, allTransactions]);
  // Category breakdown
  const catBreakdown = useMemo(() => {
    return dataPieTransactions
      .map(({ kategori, jumlah }) => ({
        catId: kategori,
        total: jumlah,
        cat: CATEGORIES.find((c) => c.id === kategori),
      }))
      .filter((x) => x.cat)
      .sort((a, b) => b.total - a.total);
  }, [dataPieTransactions]);
  // Kalau data dari props/state

  //ubah data 2026-06-01 jadi Juni, dst
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const data = useMemo(
    () =>
      dataBarTransactions.map((item) => ({
        ...item,
        date: monthNames[parseInt(item.bulan.split("-")[1], 10) - 1],
      })),
    [dataBarTransactions],
  );
  const statCards = [
    {
      label: "Pemasukan",
      value: formattedTotalIncome,
      color: "var(--color-green)",

      changeColor: "var(--color-green)",
    },
    {
      label: "Pengeluaran",
      value: formattedTotalExpense,
      color: "var(--color-red)",

      changeColor: "var(--color-red)",
    },
    {
      label: "Saldo",
      value: formatBalance,
      color: "var(--color-ink)",

      changeColor: "var(--color-green)",
    },
    {
      label: "Transaksi",
      value: `${txCount}`,
      color: "var(--color-ink)",

      changeColor: "var(--color-ink-3)",
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto hide-scrollbar h-screen">
      {/* Header */}
      <div className="flex justify-between items-center px-5 py-3">
        <h1 className="text-xl font-bold text-[var(--color-ink)]">Laporan</h1>
        <MonthlySetting align="right" />
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-2.5 px-5 mb-4">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[14px] p-3.5"
          >
            <p className="text-[10px] text-[var(--color-ink-3)] uppercase tracking-wide mb-1.5">
              {s.label}
            </p>
            <p
              className="text-xl font-bold font-mono"
              style={{ color: s.color }}
            >
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Bar Chart */}
      <div className="mx-5 mb-4 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[18px] p-4">
        <p className="text-sm font-bold text-[var(--color-ink)] mb-0.5">
          Arus Kas tahunan ini
        </p>
        <p className="text-[11px] text-[var(--color-ink-3)] mb-4">
          Pemasukan vs Pengeluaran
        </p>
        <ResponsiveContainer width="100%" height={110}>
          <BarChart data={data} barGap={3} barCategoryGap="20%">
            <XAxis
              dataKey="date"
              tick={{
                fontSize: 10,
                fill: "var(--color-ink-3)",
                fontFamily: "Space Grotesk",
              }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 10,
                border: "1px solid var(--color-border)",
                fontSize: 12,
                fontFamily: "Space Grotesk",
              }}
              formatter={(value: number) => [`Rp ${formatIDR(value)}`, ""]}
            />
            <Bar
              dataKey="pemasukan"
              fill="var(--color-green)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="pengeluaran"
              fill="var(--color-amber)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-2">
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-ink-2)] font-semibold">
            <div className="w-2.5 h-2.5 rounded-[3px] bg-[var(--color-green)]" />
            Pemasukan
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-ink-2)] font-semibold">
            <div className="w-2.5 h-2.5 rounded-[3px] bg-[var(--color-amber)]" />
            Pengeluaran
          </div>
        </div>
      </div>

      {/* Category breakdown */}
      <div className="flex justify-between items-center px-5 mb-3">
        <p className="text-[11px] font-bold text-[var(--color-ink-2)] uppercase tracking-wider">
          Per Kategori
        </p>
        <button
          // onClick={() => showToast("📂 Detail kategori")}
          className="text-xs font-semibold text-[var(--color-amber)]"
        >
          Detail
        </button>
      </div>
      <div className="px-5 pb-5 mb-20">
        {catBreakdown.length === 0 ? (
          <div className="py-6 text-center text-xs text-[var(--color-ink-3)]">
            Belum ada pengeluaran di bulan ini
          </div>
        ) : (
          catBreakdown.map(({ catId, total, cat }) => {
            const pct =
              totalExpense > 0 ? Math.round((total / totalExpense) * 100) : 0;
            const Icon = cat?.icon || FALLBACK_META.icon;
            return (
              <div key={catId} className="mb-3.5">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink)]">
                    {Icon ? (
                      <Icon size={20} color={cat?.color} strokeWidth={1.75} />
                    ) : (
                      "📦"
                    )}
                    <span>{cat!.id}</span>
                  </span>
                  <span className="text-sm font-bold font-mono text-[var(--color-amber)]">
                    {formatIDR(total, true)}
                  </span>
                </div>
                <div className="bg-[var(--color-border)] rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, backgroundColor: cat!.color }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
