import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartConfiguration,
} from 'chart.js';
import {useEffect, useRef} from 'react';
import type {CategoryBreakdownItem} from '../types/finance';
import {formatCompactRupiah, formatRupiah} from '../utils/format';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
);

function getThemeColors(isDark: boolean) {
  return {
    grid: isDark ? 'rgba(248, 250, 252, 0.08)' : 'rgba(15, 23, 42, 0.07)',
    tick: isDark ? '#94A3B8' : '#475569',
    text: isDark ? '#F8FAFC' : '#0F172A',
    tooltipBg: isDark ? '#0F172A' : '#0F172A',
    expense: isDark ? '#F87171' : '#DC2626',
    income: isDark ? '#34D399' : '#059669',
  };
}

export function ExpenseBarChart({
  data,
  isDark,
  currency = 'Rp',
  height = 220,
}: {
  data: Array<{label: string; expense: number}>;
  isDark: boolean;
  currency?: string;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) chartRef.current.destroy();
    const colors = getThemeColors(isDark);

    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            label: 'Pengeluaran',
            data: data.map((d) => d.expense),
            backgroundColor: colors.expense,
            borderRadius: 6,
            maxBarThickness: 28,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {display: false},
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => ` ${formatRupiah(Number(ctx.parsed.y ?? 0), {currency})}`,
            },
          },
        },
        scales: {
          x: {
            grid: {display: false},
            ticks: {color: colors.tick, font: {size: 11}, maxRotation: 0, autoSkip: true},
          },
          y: {
            beginAtZero: true,
            grid: {color: colors.grid},
            border: {display: false},
            ticks: {
              color: colors.tick,
              font: {size: 11},
              maxTicksLimit: 5,
              callback: (v) => formatCompactRupiah(Number(v)),
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, config);
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data, isDark, currency]);

  return (
    <div style={{height}} className="relative w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

export function IncomeExpenseChart({
  data,
  isDark,
  currency = 'Rp',
  height = 220,
}: {
  data: Array<{label: string; income: number; expense: number}>;
  isDark: boolean;
  currency?: string;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) chartRef.current.destroy();
    const colors = getThemeColors(isDark);

    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            label: 'Pemasukan',
            data: data.map((d) => d.income),
            backgroundColor: colors.income,
            borderRadius: 5,
            maxBarThickness: 20,
          },
          {
            label: 'Pengeluaran',
            data: data.map((d) => d.expense),
            backgroundColor: colors.expense,
            borderRadius: 5,
            maxBarThickness: 20,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: colors.tick,
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              font: {size: 11},
            },
          },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${formatRupiah(Number(ctx.parsed.y ?? 0), {currency})}`,
            },
          },
        },
        scales: {
          x: {
            grid: {display: false},
            ticks: {color: colors.tick, font: {size: 11}},
          },
          y: {
            beginAtZero: true,
            grid: {color: colors.grid},
            border: {display: false},
            ticks: {
              color: colors.tick,
              font: {size: 11},
              maxTicksLimit: 5,
              callback: (v) => formatCompactRupiah(Number(v)),
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, config);
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data, isDark, currency]);

  return (
    <div style={{height}} className="relative w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

export function TrendLineChart({
  data,
  isDark,
  currency = 'Rp',
  height = 220,
  mode = 'both',
}: {
  data: Array<{label: string; income: number; expense: number}>;
  isDark: boolean;
  currency?: string;
  height?: number;
  mode?: 'both' | 'expense' | 'income';
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) chartRef.current.destroy();
    const colors = getThemeColors(isDark);

    const datasets: ChartConfiguration<'line'>['data']['datasets'] = [];
    if (mode === 'both' || mode === 'income') {
      datasets.push({
        label: 'Pemasukan',
        data: data.map((d) => d.income),
        borderColor: colors.income,
        backgroundColor: isDark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(5, 150, 105, 0.12)',
        fill: mode === 'income',
        tension: 0.35,
        pointRadius: data.length > 18 ? 0 : 3,
        pointHoverRadius: 5,
        borderWidth: 2,
      });
    }
    if (mode === 'both' || mode === 'expense') {
      datasets.push({
        label: 'Pengeluaran',
        data: data.map((d) => d.expense),
        borderColor: colors.expense,
        backgroundColor: isDark ? 'rgba(248, 113, 113, 0.14)' : 'rgba(220, 38, 38, 0.12)',
        fill: mode === 'expense',
        tension: 0.35,
        pointRadius: data.length > 18 ? 0 : 3,
        pointHoverRadius: 5,
        borderWidth: 2,
      });
    }

    const config: ChartConfiguration<'line'> = {
      type: 'line',
      data: {labels: data.map((d) => d.label), datasets},
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {mode: 'index', intersect: false},
        plugins: {
          legend: {
            display: mode === 'both',
            position: 'bottom',
            labels: {
              color: colors.tick,
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              font: {size: 11},
            },
          },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${formatRupiah(Number(ctx.parsed.y ?? 0), {currency})}`,
            },
          },
        },
        scales: {
          x: {
            grid: {display: false},
            ticks: {color: colors.tick, font: {size: 11}, maxRotation: 0, autoSkip: true},
          },
          y: {
            beginAtZero: true,
            grid: {color: colors.grid},
            border: {display: false},
            ticks: {
              color: colors.tick,
              font: {size: 11},
              maxTicksLimit: 5,
              callback: (v) => formatCompactRupiah(Number(v)),
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, config);
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data, isDark, currency, mode]);

  return (
    <div style={{height}} className="relative w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

export function CategoryDoughnutChart({
  data,
  isDark,
  currency = 'Rp',
  height = 220,
}: {
  data: CategoryBreakdownItem[];
  isDark: boolean;
  currency?: string;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) chartRef.current.destroy();
    const colors = getThemeColors(isDark);

    const config: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: data.map((d) => d.name),
        datasets: [
          {
            data: data.map((d) => d.amount),
            backgroundColor: data.map((d) => d.color),
            borderColor: isDark ? '#131C2E' : '#FFFFFF',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {display: false},
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => {
                const idx = ctx.dataIndex;
                const item = data[idx];
                return ` ${formatRupiah(Number(ctx.parsed ?? 0), {currency})} (${item?.percentage ?? 0}%)`;
              },
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, config);
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data, isDark, currency]);

  return (
    <div style={{height}} className="relative w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}
