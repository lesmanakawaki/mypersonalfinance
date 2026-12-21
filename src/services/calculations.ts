import type {
  BudgetRecord,
  BudgetUsageItem,
  CategoryBreakdownItem,
  CategoryRecord,
  ReportPreset,
  ReportSummary,
  TransactionRecord,
  TransferRecord,
  WalletBalanceSummary,
  WalletRecord,
} from '../types/finance';
import {
  addDays,
  daysBetweenInclusive,
  formatDate,
  formatDayShort,
  formatMonthLabel,
  formatRupiah,
  getMonthBounds,
  getPresetRange,
  getPreviousMonthKey,
  getWeekBounds,
  listDatesInRange,
  pct,
  toDateKey,
  toMonthKey,
} from '../utils/format';

/**
 * Saldo = Saldo Awal + Total Pemasukan - Total Pengeluaran + Transfer Masuk - Transfer Keluar
 */
export function calculateWalletBalances(
  wallets: WalletRecord[],
  transactions: TransactionRecord[],
  transfers: TransferRecord[],
): WalletBalanceSummary[] {
  const map = new Map<string, WalletBalanceSummary>();
  for (const w of wallets) {
    map.set(w.id, {
      wallet: w,
      income: 0,
      expense: 0,
      transferIn: 0,
      transferOut: 0,
      balance: Math.round(w.initialBalance || 0),
    });
  }

  for (const tx of transactions) {
    const entry = map.get(tx.walletId);
    if (!entry) continue;
    if (tx.type === 'income') {
      entry.income += tx.amount;
      entry.balance += tx.amount;
    } else {
      entry.expense += tx.amount;
      entry.balance -= tx.amount;
    }
  }

  for (const tr of transfers) {
    const from = map.get(tr.fromWalletId);
    const to = map.get(tr.toWalletId);
    if (from) {
      from.transferOut += tr.amount;
      from.balance -= tr.amount;
    }
    if (to) {
      to.transferIn += tr.amount;
      to.balance += tr.amount;
    }
  }

  return Array.from(map.values());
}

export function calculateTotalBalance(walletBalances: WalletBalanceSummary[]): number {
  return walletBalances.reduce((acc, w) => acc + w.balance, 0);
}

export function buildCategoryBreakdown(
  transactions: TransactionRecord[],
  categories: CategoryRecord[],
  type: 'expense' | 'income',
): CategoryBreakdownItem[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, CategoryBreakdownItem>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== type) continue;
    grandTotal += tx.amount;
    const cat = catMap.get(tx.categoryId);
    const existing = totals.get(tx.categoryId);
    if (existing) {
      existing.amount += tx.amount;
      existing.count += 1;
    } else {
      totals.set(tx.categoryId, {
        categoryId: tx.categoryId,
        name: cat?.name ?? tx.categoryNameSnapshot ?? 'Lainnya',
        color: cat?.color ?? tx.categoryColorSnapshot ?? '#64748B',
        icon: cat?.icon ?? tx.categoryIconSnapshot ?? 'MoreHorizontal',
        amount: tx.amount,
        count: 1,
        percentage: 0,
      });
    }
  }

  const list = Array.from(totals.values());
  for (const item of list) {
    item.percentage = pct(item.amount, grandTotal);
  }
  list.sort((a, b) => b.amount - a.amount);
  return list;
}

export function calculateBudgetUsage(
  budgets: BudgetRecord[],
  transactions: TransactionRecord[],
  categories: CategoryRecord[],
  referenceDate: string = toDateKey(),
): BudgetUsageItem[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const currentMonthKey = referenceDate.slice(0, 7);
  const monthBounds = getMonthBounds(currentMonthKey);
  const weekBounds = getWeekBounds(referenceDate);

  return budgets
    .filter((b) => b.period === 'weekly' || b.monthKey === currentMonthKey || b.monthKey === 'default')
    .map((b) => {
      const bounds = b.period === 'weekly' ? weekBounds : monthBounds;
      let spent = 0;
      for (const tx of transactions) {
        if (tx.type !== 'expense') continue;
        if (tx.transactionDate < bounds.start || tx.transactionDate > bounds.end) continue;
        if (b.categoryId === null || tx.categoryId === b.categoryId) {
          spent += tx.amount;
        }
      }
      const remaining = b.amount - spent;
      const percentage = b.amount > 0 ? Math.round((spent / b.amount) * 1000) / 10 : 0;
      const status: BudgetUsageItem['status'] =
        percentage > 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'safe';
      const cat = b.categoryId ? catMap.get(b.categoryId) : null;
      return {
        budget: b,
        categoryName: b.categoryId === null ? 'Total Semua Pengeluaran' : (cat?.name ?? 'Kategori Dihapus'),
        categoryColor: b.categoryId === null ? '#059669' : (cat?.color ?? '#64748B'),
        categoryIcon: b.categoryId === null ? 'Wallet' : (cat?.icon ?? 'MoreHorizontal'),
        spent,
        remaining,
        percentage,
        status,
      };
    })
    .sort((a, b) => {
      if (a.budget.categoryId === null && b.budget.categoryId !== null) return -1;
      if (b.budget.categoryId === null && a.budget.categoryId !== null) return 1;
      return b.percentage - a.percentage;
    });
}

export interface DashboardSummary {
  totalBalance: number;
  monthIncome: number;
  monthExpense: number;
  monthNet: number;
  monthBudgetTotal: number;
  monthBudgetRemaining: number | null;
  expenseToIncomePct: number;
  todayExpense: number;
  weekExpense: number;
  avgDailyExpense: number;
  last7Days: Array<{date: string; label: string; expense: number; income: number}>;
  monthlySeries: Array<{monthKey: string; label: string; income: number; expense: number}>;
  topCategories: CategoryBreakdownItem[];
  recentTransactions: TransactionRecord[];
}

export function calculateDashboardSummary(
  transactions: TransactionRecord[],
  categories: CategoryRecord[],
  wallets: WalletRecord[],
  transfers: TransferRecord[],
  budgets: BudgetRecord[],
): DashboardSummary {
  const today = toDateKey();
  const thisMonth = toMonthKey();
  const monthBounds = getMonthBounds(thisMonth);
  const weekBounds = getWeekBounds(today);

  const walletBalances = calculateWalletBalances(wallets, transactions, transfers);
  const totalBalance = calculateTotalBalance(walletBalances);

  let monthIncome = 0;
  let monthExpense = 0;
  let todayExpense = 0;
  let weekExpense = 0;
  const monthTx: TransactionRecord[] = [];

  for (const tx of transactions) {
    if (tx.transactionDate >= monthBounds.start && tx.transactionDate <= monthBounds.end) {
      monthTx.push(tx);
      if (tx.type === 'income') monthIncome += tx.amount;
      else monthExpense += tx.amount;
    }
    if (tx.type === 'expense') {
      if (tx.transactionDate === today) todayExpense += tx.amount;
      if (tx.transactionDate >= weekBounds.start && tx.transactionDate <= weekBounds.end) {
        weekExpense += tx.amount;
      }
    }
  }

  const dayOfMonth = Math.max(1, Number.parseInt(today.slice(8, 10), 10) || 1);
  const avgDailyExpense = Math.round(monthExpense / dayOfMonth);

  // Check if there is an overall monthly budget; otherwise sum category monthly budgets
  const overallBudget = budgets.find(
    (b) => b.categoryId === null && b.period === 'monthly' && (b.monthKey === thisMonth || b.monthKey === 'default'),
  );
  const categoryMonthlySum = budgets
    .filter(
      (b) => b.categoryId !== null && b.period === 'monthly' && (b.monthKey === thisMonth || b.monthKey === 'default'),
    )
    .reduce((acc, b) => acc + b.amount, 0);
  const monthBudgetTotal = overallBudget ? overallBudget.amount : categoryMonthlySum;
  const monthBudgetRemaining = monthBudgetTotal > 0 ? monthBudgetTotal - monthExpense : null;

  const expenseToIncomePct = monthIncome > 0 ? pct(monthExpense, monthIncome) : monthExpense > 0 ? 100 : 0;

  // Last 7 days series
  const last7Dates = listDatesInRange(addDays(today, -6), today);
  const last7Map = new Map<string, {expense: number; income: number}>();
  for (const d of last7Dates) last7Map.set(d, {expense: 0, income: 0});
  for (const tx of transactions) {
    const slot = last7Map.get(tx.transactionDate);
    if (!slot) continue;
    if (tx.type === 'expense') slot.expense += tx.amount;
    else slot.income += tx.amount;
  }
  const last7Days = last7Dates.map((d) => ({
    date: d,
    label: `${formatDayShort(d)} ${Number.parseInt(d.slice(8, 10), 10)}`,
    expense: last7Map.get(d)?.expense ?? 0,
    income: last7Map.get(d)?.income ?? 0,
  }));

  // Last 6 months series
  const monthlyKeys: string[] = [];
  let cursor = thisMonth;
  for (let i = 0; i < 6; i++) {
    monthlyKeys.unshift(cursor);
    cursor = getPreviousMonthKey(cursor);
  }
  const monthMap = new Map<string, {income: number; expense: number}>();
  for (const mk of monthlyKeys) monthMap.set(mk, {income: 0, expense: 0});
  for (const tx of transactions) {
    const mk = tx.transactionDate.slice(0, 7);
    const slot = monthMap.get(mk);
    if (!slot) continue;
    if (tx.type === 'income') slot.income += tx.amount;
    else slot.expense += tx.amount;
  }
  const monthlySeries = monthlyKeys.map((mk) => ({
    monthKey: mk,
    label: formatMonthLabel(mk, true).split(' ')[0],
    income: monthMap.get(mk)?.income ?? 0,
    expense: monthMap.get(mk)?.expense ?? 0,
  }));

  const topCategories = buildCategoryBreakdown(monthTx, categories, 'expense').slice(0, 6);

  return {
    totalBalance,
    monthIncome,
    monthExpense,
    monthNet: monthIncome - monthExpense,
    monthBudgetTotal,
    monthBudgetRemaining,
    expenseToIncomePct,
    todayExpense,
    weekExpense,
    avgDailyExpense,
    last7Days,
    monthlySeries,
    topCategories,
    recentTransactions: transactions.slice(0, 7),
  };
}

function buildReportForRange(
  title: string,
  periodLabel: string,
  startDate: string,
  endDate: string,
  filenameSlug: string,
  transactions: TransactionRecord[],
  categories: CategoryRecord[],
  prevStartDate?: string,
  prevEndDate?: string,
): ReportSummary {
  const filtered = transactions.filter(
    (tx) => tx.transactionDate >= startDate && tx.transactionDate <= endDate,
  );
  let totalIncome = 0;
  let totalExpense = 0;
  let highestExpense: TransactionRecord | null = null;
  let lowestExpense: TransactionRecord | null = null;

  for (const tx of filtered) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      if (!highestExpense || tx.amount > highestExpense.amount) highestExpense = tx;
      if (!lowestExpense || tx.amount < lowestExpense.amount) lowestExpense = tx;
    }
  }

  const dayCount = daysBetweenInclusive(startDate, endDate);
  const avgDailyExpense = Math.round(totalExpense / dayCount);

  // Build daily series (for single year we aggregate per month if > 62 days)
  let dailySeries: Array<{date: string; label: string; income: number; expense: number}> = [];
  if (dayCount <= 62) {
    const dates = listDatesInRange(startDate, endDate);
    const map = new Map<string, {income: number; expense: number}>();
    for (const d of dates) map.set(d, {income: 0, expense: 0});
    for (const tx of filtered) {
      const slot = map.get(tx.transactionDate);
      if (!slot) continue;
      if (tx.type === 'income') slot.income += tx.amount;
      else slot.expense += tx.amount;
    }
    dailySeries = dates.map((d) => ({
      date: d,
      label: dayCount <= 7 ? formatDayShort(d) : String(Number.parseInt(d.slice(8, 10), 10)),
      income: map.get(d)?.income ?? 0,
      expense: map.get(d)?.expense ?? 0,
    }));
  } else {
    const map = new Map<string, {income: number; expense: number}>();
    for (const tx of filtered) {
      const mk = tx.transactionDate.slice(0, 7);
      const slot = map.get(mk) ?? {income: 0, expense: 0};
      if (tx.type === 'income') slot.income += tx.amount;
      else slot.expense += tx.amount;
      map.set(mk, slot);
    }
    const keys = Array.from(map.keys()).sort();
    dailySeries = keys.map((mk) => ({
      date: mk,
      label: formatMonthLabel(mk, true).split(' ')[0],
      income: map.get(mk)?.income ?? 0,
      expense: map.get(mk)?.expense ?? 0,
    }));
  }

  let previousIncome: number | undefined;
  let previousExpense: number | undefined;
  let expenseDeltaPct: number | null | undefined;
  let incomeDeltaPct: number | null | undefined;

  if (prevStartDate && prevEndDate) {
    previousIncome = 0;
    previousExpense = 0;
    for (const tx of transactions) {
      if (tx.transactionDate < prevStartDate || tx.transactionDate > prevEndDate) continue;
      if (tx.type === 'income') previousIncome += tx.amount;
      else previousExpense += tx.amount;
    }
    expenseDeltaPct =
      previousExpense > 0
        ? Math.round(((totalExpense - previousExpense) / previousExpense) * 1000) / 10
        : totalExpense > 0
          ? 100
          : 0;
    incomeDeltaPct =
      previousIncome > 0
        ? Math.round(((totalIncome - previousIncome) / previousIncome) * 1000) / 10
        : totalIncome > 0
          ? 100
          : 0;
  }

  return {
    title,
    periodLabel,
    startDate,
    endDate,
    filenameSlug,
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
    transactionCount: filtered.length,
    avgDailyExpense,
    highestExpense,
    lowestExpense,
    previousIncome,
    previousExpense,
    expenseDeltaPct,
    incomeDeltaPct,
    categoryBreakdown: buildCategoryBreakdown(filtered, categories, 'expense'),
    incomeBreakdown: buildCategoryBreakdown(filtered, categories, 'income'),
    dailySeries,
    transactions: filtered,
  };
}

export function calculateDailyReport(
  transactions: TransactionRecord[],
  categories: CategoryRecord[],
  dateKey: string = toDateKey(),
): ReportSummary {
  const prev = addDays(dateKey, -1);
  return buildReportForRange(
    'Laporan Harian',
    formatDate(dateKey, 'DD MMM YYYY'),
    dateKey,
    dateKey,
    `harian-${dateKey}`,
    transactions,
    categories,
    prev,
    prev,
  );
}

export function calculateWeeklyReport(
  transactions: TransactionRecord[],
  categories: CategoryRecord[],
  referenceDate: string = toDateKey(),
): ReportSummary {
  const bounds = getWeekBounds(referenceDate);
  const prevBounds = getWeekBounds(addDays(bounds.start, -1));
  return buildReportForRange(
    'Laporan Mingguan',
    `${formatDate(bounds.start)} - ${formatDate(bounds.end)}`,
    bounds.start,
    bounds.end,
    `mingguan-${bounds.end}`,
    transactions,
    categories,
    prevBounds.start,
    prevBounds.end,
  );
}

export function calculateMonthlyReport(
  transactions: TransactionRecord[],
  categories: CategoryRecord[],
  monthKey: string = toMonthKey(),
): ReportSummary {
  const bounds = getMonthBounds(monthKey);
  const prevMonth = getPreviousMonthKey(monthKey);
  const prevBounds = getMonthBounds(prevMonth);
  return buildReportForRange(
    'Laporan Bulanan',
    formatMonthLabel(monthKey),
    bounds.start,
    bounds.end,
    `bulanan-${monthKey}`,
    transactions,
    categories,
    prevBounds.start,
    prevBounds.end,
  );
}

export function calculateRangeReport(
  preset: ReportPreset,
  transactions: TransactionRecord[],
  categories: CategoryRecord[],
  customStart?: string,
  customEnd?: string,
): ReportSummary {
  if (preset === 'today') return calculateDailyReport(transactions, categories, toDateKey());
  if (preset === 'yesterday') return calculateDailyReport(transactions, categories, addDays(toDateKey(), -1));
  if (preset === 'this_week') return calculateWeeklyReport(transactions, categories, toDateKey());
  if (preset === 'last_week') {
    return calculateWeeklyReport(transactions, categories, addDays(getWeekBounds(toDateKey()).start, -1));
  }
  if (preset === 'this_month') return calculateMonthlyReport(transactions, categories, toMonthKey());
  if (preset === 'last_month') {
    return calculateMonthlyReport(transactions, categories, getPreviousMonthKey(toMonthKey()));
  }

  const range = getPresetRange(preset, customStart, customEnd);
  return buildReportForRange(
    preset === 'this_year' ? 'Laporan Tahunan' : preset === 'last7' ? 'Laporan 7 Hari Terakhir' : 'Laporan Kustom',
    range.label,
    range.startDate,
    range.endDate,
    range.slug,
    transactions,
    categories,
  );
}

export interface AnalyticsInsights {
  topCategory: CategoryBreakdownItem | null;
  highestExpenseDay: {date: string; amount: number} | null;
  highestExpenseMonth: {monthKey: string; amount: number} | null;
  avgMonthlyIncome: number;
  avgDailyExpenseAllTime: number;
  insights: string[];
}

export function calculateStatisticsAndInsights(
  transactions: TransactionRecord[],
  categories: CategoryRecord[],
): AnalyticsInsights {
  if (transactions.length === 0) {
    return {
      topCategory: null,
      highestExpenseDay: null,
      highestExpenseMonth: null,
      avgMonthlyIncome: 0,
      avgDailyExpenseAllTime: 0,
      insights: [],
    };
  }

  const thisMonth = toMonthKey();
  const prevMonth = getPreviousMonthKey(thisMonth);
  const thisMonthBounds = getMonthBounds(thisMonth);
  const prevMonthBounds = getMonthBounds(prevMonth);

  const byDay = new Map<string, number>();
  const byMonthExp = new Map<string, number>();
  const byMonthInc = new Map<string, number>();
  let totalExp = 0;
  let thisMonthExp = 0;
  let prevMonthExp = 0;
  let thisMonthInc = 0;

  const thisMonthTx: TransactionRecord[] = [];
  for (const tx of transactions) {
    const mk = tx.transactionDate.slice(0, 7);
    if (tx.type === 'expense') {
      totalExp += tx.amount;
      byDay.set(tx.transactionDate, (byDay.get(tx.transactionDate) ?? 0) + tx.amount);
      byMonthExp.set(mk, (byMonthExp.get(mk) ?? 0) + tx.amount);
    } else {
      byMonthInc.set(mk, (byMonthInc.get(mk) ?? 0) + tx.amount);
    }
    if (tx.transactionDate >= thisMonthBounds.start && tx.transactionDate <= thisMonthBounds.end) {
      thisMonthTx.push(tx);
      if (tx.type === 'expense') thisMonthExp += tx.amount;
      else thisMonthInc += tx.amount;
    }
    if (tx.transactionDate >= prevMonthBounds.start && tx.transactionDate <= prevMonthBounds.end) {
      if (tx.type === 'expense') prevMonthExp += tx.amount;
    }
  }

  let highestExpenseDay: {date: string; amount: number} | null = null;
  for (const [date, amount] of byDay.entries()) {
    if (!highestExpenseDay || amount > highestExpenseDay.amount) {
      highestExpenseDay = {date, amount};
    }
  }

  let highestExpenseMonth: {monthKey: string; amount: number} | null = null;
  for (const [monthKey, amount] of byMonthExp.entries()) {
    if (!highestExpenseMonth || amount > highestExpenseMonth.amount) {
      highestExpenseMonth = {monthKey, amount};
    }
  }

  const totalIncMonths = byMonthInc.size || 1;
  const totalIncSum = Array.from(byMonthInc.values()).reduce((a, b) => a + b, 0);
  const avgMonthlyIncome = Math.round(totalIncSum / totalIncMonths);

  const avgDailyExpenseAllTime = Math.round(totalExp / Math.max(1, byDay.size));
  const breakdown = buildCategoryBreakdown(
    thisMonthTx.length > 0 ? thisMonthTx : transactions,
    categories,
    'expense',
  );
  const topCategory = breakdown[0] ?? null;

  const insights: string[] = [];
  if (topCategory) {
    const scopeText = thisMonthTx.some((t) => t.type === 'expense') ? 'bulan ini' : 'sepanjang catatan';
    insights.push(
      `Pengeluaran ${topCategory.name} ${scopeText} mencapai ${topCategory.percentage}% (${formatRupiah(topCategory.amount)}) dari seluruh pengeluaran.`,
    );
  }
  if (thisMonthExp > 0 && prevMonthExp > 0) {
    const diffPct = Math.round(((thisMonthExp - prevMonthExp) / prevMonthExp) * 100);
    if (diffPct > 0) {
      insights.push(
        `Pengeluaran bulan ini naik ${diffPct}% dibanding bulan lalu (${formatRupiah(thisMonthExp)} vs ${formatRupiah(prevMonthExp)}).`,
      );
    } else if (diffPct < 0) {
      insights.push(
        `Pengeluaran bulan ini lebih hemat ${Math.abs(diffPct)}% dibanding bulan lalu (${formatRupiah(thisMonthExp)} vs ${formatRupiah(prevMonthExp)}).`,
      );
    } else {
      insights.push(`Pengeluaran bulan ini sama persis dengan bulan lalu (${formatRupiah(thisMonthExp)}).`);
    }
  }
  if (thisMonthInc > 0) {
    const ratio = pct(thisMonthExp, thisMonthInc);
    if (ratio <= 70) {
      insights.push(
        `Rasio pengeluaran bulan ini ${ratio}% dari pemasukan. Sisa ${formatRupiah(thisMonthInc - thisMonthExp)} tersedia untuk tabungan.`,
      );
    } else if (ratio <= 100) {
      insights.push(
        `Pengeluaran bulan ini sudah mencapai ${ratio}% dari pemasukan. Pertimbangkan menahan pengeluaran non-pokok.`,
      );
    } else {
      insights.push(
        `Pengeluaran bulan ini melebihi pemasukan sebesar ${formatRupiah(thisMonthExp - thisMonthInc)} (${ratio}%).`,
      );
    }
  }
  if (highestExpenseDay) {
    insights.push(
      `Hari dengan pengeluaran tertinggi tercatat pada ${formatDate(highestExpenseDay.date)} sebesar ${formatRupiah(highestExpenseDay.amount)}.`,
    );
  }

  return {
    topCategory,
    highestExpenseDay,
    highestExpenseMonth,
    avgMonthlyIncome,
    avgDailyExpenseAllTime,
    insights,
  };
}
