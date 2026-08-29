import type { jsPDF as JsPDFType } from "jspdf";
import type { Statement } from "./statement";
import { fmt } from "./finance";

type DocWithAutoTable = JsPDFType & { lastAutoTable: { finalY: number } };

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

export async function exportStatementPdf(statement: Statement, periodLabel: string, currency = "AUD") {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ unit: "pt", format: "a4" }) as DocWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 40;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y > pageHeight - needed) {
      doc.addPage();
      y = 50;
    }
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(15, 15, 17);
  doc.text("Money Mate", marginX, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(90, 90, 95);
  y += 18;
  doc.text("Income & Expense Statement", marginX, y);

  doc.setFontSize(9.5);
  y += 16;
  doc.text(`Period: ${periodLabel}`, marginX, y);
  doc.text(
    `Generated ${new Date().toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}`,
    pageWidth - marginX,
    y,
    { align: "right" }
  );

  y += 14;
  doc.setDrawColor(225, 225, 228);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 26;

  // Summary boxes
  const summary: { label: string; value: number; color: [number, number, number] }[] = [
    { label: "Total Income", value: statement.totalIncome, color: [52, 199, 89] },
    { label: "Total Expenses", value: statement.totalExpenses, color: [255, 149, 0] },
    { label: "Direct Debits", value: statement.totalDebits, color: [255, 59, 48] },
    { label: "Net", value: statement.net, color: statement.net >= 0 ? [52, 199, 89] : [255, 59, 48] },
  ];
  const gap = 12;
  const boxW = (pageWidth - marginX * 2 - gap * 3) / 4;
  summary.forEach((s, i) => {
    const x = marginX + i * (boxW + gap);
    doc.setFillColor(246, 246, 248);
    doc.roundedRect(x, y, boxW, 56, 6, 6, "F");
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(110, 110, 116);
    doc.text(s.label, x + 10, y + 18);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...s.color);
    doc.text(fmt(s.value, currency), x + 10, y + 40);
  });
  y += 56 + 30;

  const sectionTitle = (title: string) => {
    ensureSpace(140);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 15, 17);
    doc.text(title, marginX, y);
    y += 10;
  };

  // Income by job
  if (statement.incomeByJob.length) {
    sectionTitle("Income by Job");
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [["Job", "Entries", "Hours", "Amount"]],
      body: statement.incomeByJob.map((r) => [
        `${r.jobIcon}  ${r.jobName}`,
        String(r.entries),
        r.hours ? r.hours.toFixed(2) : "—",
        fmt(r.amount, currency),
      ]),
      foot: [["Total", String(statement.incomeRows.length), "", fmt(statement.totalIncome, currency)]],
      theme: "striped",
      headStyles: { fillColor: [0, 122, 255], textColor: 255, fontStyle: "bold", fontSize: 9 },
      footStyles: { fillColor: [240, 240, 242], textColor: [15, 15, 17], fontStyle: "bold", fontSize: 9 },
      styles: { fontSize: 9, cellPadding: 6 },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "right" }, 3: { halign: "right" } },
    });
    y = doc.lastAutoTable.finalY + 26;
  }

  // Income transactions
  if (statement.incomeRows.length) {
    sectionTitle("Income Transactions");
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [["Date", "Job", "Hours", "Amount"]],
      body: statement.incomeRows.map((e) => [
        formatDate(e.date),
        `${e.jobIcon}  ${e.jobName}`,
        e.hours ? e.hours.toFixed(2) : "—",
        fmt(e.amount, currency),
      ]),
      theme: "grid",
      headStyles: { fillColor: [242, 242, 247], textColor: [15, 15, 17], fontStyle: "bold", fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 5 },
      columnStyles: { 2: { halign: "right" }, 3: { halign: "right" } },
    });
    y = doc.lastAutoTable.finalY + 26;
  }

  // Expenses by category
  if (statement.expensesByCategory.length) {
    sectionTitle("Expenses by Category");
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [["Category", "Total"]],
      body: statement.expensesByCategory.map((r) => [`${r.icon}  ${r.name}`, fmt(r.total, currency)]),
      foot: [["Total", fmt(statement.totalExpenses, currency)]],
      theme: "striped",
      headStyles: { fillColor: [255, 149, 0], textColor: 255, fontStyle: "bold", fontSize: 9 },
      footStyles: { fillColor: [240, 240, 242], textColor: [15, 15, 17], fontStyle: "bold", fontSize: 9 },
      styles: { fontSize: 9, cellPadding: 6 },
      columnStyles: { 1: { halign: "right" } },
    });
    y = doc.lastAutoTable.finalY + 26;
  }

  // Expense transactions
  if (statement.expenseRows.length) {
    sectionTitle("Expense Transactions");
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [["Date", "Note", "Amount"]],
      body: statement.expenseRows.map((e) => [
        formatDate(e.date),
        e.note || statement.expensesByCategory.find((c) => c.categoryId === e.categoryId)?.name || "—",
        fmt(e.amount, currency),
      ]),
      theme: "grid",
      headStyles: { fillColor: [242, 242, 247], textColor: [15, 15, 17], fontStyle: "bold", fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 5 },
      columnStyles: { 2: { halign: "right" } },
    });
    y = doc.lastAutoTable.finalY + 26;
  }

  // Direct debits due in period
  if (statement.debitRows.length) {
    sectionTitle("Direct Debits Due This Period");
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [["Due Date", "Name", "Category", "Amount"]],
      body: statement.debitRows.map((r) => [
        r.date.toLocaleDateString("en-AU", { day: "numeric", month: "short" }),
        r.debit.name,
        r.debit.category,
        fmt(r.debit.amount, currency),
      ]),
      foot: [["", "", "Total", fmt(statement.totalDebits, currency)]],
      theme: "striped",
      headStyles: { fillColor: [255, 59, 48], textColor: 255, fontStyle: "bold", fontSize: 9 },
      footStyles: { fillColor: [240, 240, 242], textColor: [15, 15, 17], fontStyle: "bold", fontSize: 9 },
      styles: { fontSize: 9, cellPadding: 6 },
      columnStyles: { 3: { halign: "right" } },
    });
    y = doc.lastAutoTable.finalY + 26;
  }

  // Footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(230, 230, 233);
    doc.line(marginX, pageHeight - 34, pageWidth - marginX, pageHeight - 34);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(140, 140, 145);
    doc.text("Generated by Money Mate", marginX, pageHeight - 20);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - marginX, pageHeight - 20, { align: "right" });
  }

  const fileSlug = periodLabel.replace(/[^\w-]+/g, "-").toLowerCase();
  doc.save(`money-mate-statement-${fileSlug}.pdf`);
}
