import type { Statement } from "./statement";

const CURRENCY_FMT = '"$"#,##0.00';

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

export async function exportStatementExcel(statement: Statement, periodLabel: string) {
  const { Workbook } = await import("exceljs");
  const workbook = new Workbook();
  workbook.creator = "Money Mate";
  workbook.created = new Date();

  const HEADER_FONT = { bold: true, color: { argb: "FFFFFFFF" } } as const;
  const TITLE_FONT = { bold: true, size: 16, color: { argb: "FF0F0F11" } } as const;
  const MUTED_FONT = { color: { argb: "FF6E6E73" } } as const;

  const fill = (hex: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: `FF${hex}` } });
  const thinBorder = { style: "thin" as const, color: { argb: "FFE5E5E8" } };
  const box = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

  // --- Summary sheet ---
  const summary = workbook.addWorksheet("Summary");
  summary.columns = [{ width: 26 }, { width: 20 }];
  summary.mergeCells("A1:B1");
  summary.getCell("A1").value = "Money Mate";
  summary.getCell("A1").font = TITLE_FONT;
  summary.mergeCells("A2:B2");
  summary.getCell("A2").value = "Income & Expense Statement";
  summary.getCell("A2").font = MUTED_FONT;
  summary.mergeCells("A3:B3");
  summary.getCell("A3").value = `Period: ${periodLabel}`;
  summary.getCell("A3").font = MUTED_FONT;
  summary.mergeCells("A4:B4");
  summary.getCell("A4").value = `Generated: ${new Date().toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}`;
  summary.getCell("A4").font = MUTED_FONT;

  const summaryRows: [string, number, string][] = [
    ["Total Income", statement.totalIncome, "34C759"],
    ["Total Expenses", statement.totalExpenses, "FF9500"],
    ["Direct Debits", statement.totalDebits, "FF3B30"],
    ["Net", statement.net, statement.net >= 0 ? "34C759" : "FF3B30"],
  ];
  let r = 6;
  for (const [label, value, color] of summaryRows) {
    const labelCell = summary.getCell(`A${r}`);
    const valueCell = summary.getCell(`B${r}`);
    labelCell.value = label;
    labelCell.font = { bold: true };
    valueCell.value = value;
    valueCell.numFmt = CURRENCY_FMT;
    valueCell.font = { bold: true, color: { argb: `FF${color}` } };
    labelCell.border = box;
    valueCell.border = box;
    r += 1;
  }

  // --- Income sheet ---
  const income = workbook.addWorksheet("Income");
  income.columns = [
    { header: "Date", key: "date", width: 14 },
    { header: "Job", key: "job", width: 22 },
    { header: "Hours", key: "hours", width: 10 },
    { header: "Amount", key: "amount", width: 14 },
  ];
  income.getRow(1).eachCell((cell) => {
    cell.font = HEADER_FONT;
    cell.fill = fill("007AFF");
    cell.border = box;
  });
  income.views = [{ state: "frozen", ySplit: 1 }];
  for (const e of statement.incomeRows) {
    const row = income.addRow({
      date: formatDate(e.date),
      job: `${e.jobIcon} ${e.jobName}`,
      hours: e.hours ?? null,
      amount: e.amount,
    });
    row.getCell("amount").numFmt = CURRENCY_FMT;
    row.eachCell((cell) => (cell.border = box));
  }
  const incomeTotalRow = income.addRow({ date: "", job: "", hours: "Total", amount: statement.totalIncome });
  incomeTotalRow.font = { bold: true };
  incomeTotalRow.getCell("amount").numFmt = CURRENCY_FMT;
  incomeTotalRow.eachCell((cell) => {
    cell.border = box;
    cell.fill = fill("F0F0F2");
  });

  // --- Expenses sheet ---
  const expenses = workbook.addWorksheet("Expenses");
  expenses.columns = [
    { header: "Date", key: "date", width: 14 },
    { header: "Category", key: "category", width: 20 },
    { header: "Note", key: "note", width: 26 },
    { header: "Amount", key: "amount", width: 14 },
  ];
  expenses.getRow(1).eachCell((cell) => {
    cell.font = HEADER_FONT;
    cell.fill = fill("FF9500");
    cell.border = box;
  });
  expenses.views = [{ state: "frozen", ySplit: 1 }];
  for (const e of statement.expenseRows) {
    const cat = statement.expensesByCategory.find((c) => c.categoryId === e.categoryId);
    const row = expenses.addRow({
      date: formatDate(e.date),
      category: cat ? `${cat.icon} ${cat.name}` : "Other",
      note: e.note || "",
      amount: e.amount,
    });
    row.getCell("amount").numFmt = CURRENCY_FMT;
    row.eachCell((cell) => (cell.border = box));
  }
  const expenseTotalRow = expenses.addRow({ date: "", category: "", note: "Total", amount: statement.totalExpenses });
  expenseTotalRow.font = { bold: true };
  expenseTotalRow.getCell("amount").numFmt = CURRENCY_FMT;
  expenseTotalRow.eachCell((cell) => {
    cell.border = box;
    cell.fill = fill("F0F0F2");
  });

  // --- Direct debits sheet ---
  const debits = workbook.addWorksheet("Direct Debits");
  debits.columns = [
    { header: "Due Date", key: "date", width: 14 },
    { header: "Name", key: "name", width: 22 },
    { header: "Category", key: "category", width: 18 },
    { header: "Amount", key: "amount", width: 14 },
  ];
  debits.getRow(1).eachCell((cell) => {
    cell.font = HEADER_FONT;
    cell.fill = fill("FF3B30");
    cell.border = box;
  });
  debits.views = [{ state: "frozen", ySplit: 1 }];
  for (const d of statement.debitRows) {
    const row = debits.addRow({
      date: d.date.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }),
      name: d.debit.name,
      category: d.debit.category,
      amount: d.debit.amount,
    });
    row.getCell("amount").numFmt = CURRENCY_FMT;
    row.eachCell((cell) => (cell.border = box));
  }
  const debitTotalRow = debits.addRow({ date: "", name: "", category: "Total", amount: statement.totalDebits });
  debitTotalRow.font = { bold: true };
  debitTotalRow.getCell("amount").numFmt = CURRENCY_FMT;
  debitTotalRow.eachCell((cell) => {
    cell.border = box;
    cell.fill = fill("F0F0F2");
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const fileSlug = periodLabel.replace(/[^\w-]+/g, "-").toLowerCase();
  a.download = `money-mate-statement-${fileSlug}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
