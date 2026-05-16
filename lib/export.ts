import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { ComputedData } from './data';
import { formatRupiah, formatDate, formatNumber } from './formatters';

export const exportToExcel = (data: ComputedData[]) => {
  const rows = data.map(item => {
    let detailArr = (item.products || []).map(p => `${p.quantity}x ${p.name}`);
    if (item.closing149k) detailArr.push(`${item.closing149k}x Paket 149k`);
    if (item.closing99k) detailArr.push(`${item.closing99k}x Paket 99k`);
    if (item.closing49k) detailArr.push(`${item.closing49k}x Paket 49k`);

    return {
      Tanggal: formatDate(item.date),
      'Biaya Iklan': item.adSpend,
      'Leads Meta': item.leadsMeta,
      'Leads Scalev': item.leadsScalev,
      'Total Closing': item.totalClosing,
      'Omset': item.omset,
      'Gross Profit': item.grossProfit,
      'ROAS': item.roas !== null ? item.roas : '-',
      '% Gross': item.pctGross !== null ? item.pctGross / 100 : '-',
      'Rincian Penjualan': detailArr.join(', ') || '-',
      'Keterangan': item.notes
    };
  });

  // Totals
  const totalAdSpend = data.reduce((sum, item) => sum + item.adSpend, 0);
  const totalLeadsMeta = data.reduce((sum, item) => sum + item.leadsMeta, 0);
  const totalLeadsScalev = data.reduce((sum, item) => sum + item.leadsScalev, 0);
  const totalClosing = data.reduce((sum, item) => sum + item.totalClosing, 0);
  const totalOmset = data.reduce((sum, item) => sum + item.omset, 0);
  const totalGrossProfit = data.reduce((sum, item) => sum + item.grossProfit, 0);
  const totalRoas = totalAdSpend > 0 ? totalOmset / totalAdSpend : 0;
  const totalPctGross = totalOmset > 0 ? (totalGrossProfit / totalOmset) : 0;

  rows.push({
    Tanggal: 'TOTAL',
    'Biaya Iklan': totalAdSpend,
    'Leads Meta': totalLeadsMeta,
    'Leads Scalev': totalLeadsScalev,
    'Total Closing': totalClosing,
    'Omset': totalOmset,
    'Gross Profit': totalGrossProfit,
    'ROAS': totalRoas,
    '% Gross': totalPctGross,
    'Rincian Penjualan': '',
    'Keterangan': ''
  } as any);

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan');

  XLSX.writeFile(workbook, 'Laporan_Iklan.xlsx');
};

export const exportToPDF = (data: ComputedData[]) => {
  const doc = new jsPDF('landscape');
  
  doc.setFontSize(18);
  doc.text('Laporan Data Harian', 14, 22);
  
  const tableData = data.map(item => {
    let detailArr = (item.products || []).map(p => `${p.quantity}x ${p.name}`);
    return [
      formatDate(item.date),
      formatRupiah(item.adSpend),
      item.leadsMeta.toString(),
      item.leadsScalev.toString(),
      item.totalClosing.toString(),
      formatRupiah(item.omset),
      formatRupiah(item.grossProfit),
      formatNumber(item.roas),
      formatNumber(item.pctGross, '%'),
      detailArr.join('\n') || '-'
    ];
  });

  const totalAdSpend = data.reduce((sum, item) => sum + item.adSpend, 0);
  const totalLeadsMeta = data.reduce((sum, item) => sum + item.leadsMeta, 0);
  const totalLeadsScalev = data.reduce((sum, item) => sum + item.leadsScalev, 0);
  const totalClosing = data.reduce((sum, item) => sum + item.totalClosing, 0);
  const totalOmset = data.reduce((sum, item) => sum + item.omset, 0);
  const totalGrossProfit = data.reduce((sum, item) => sum + item.grossProfit, 0);
  const totalRoas = totalAdSpend > 0 ? totalOmset / totalAdSpend : 0;
  const totalPctGross = totalOmset > 0 ? (totalGrossProfit / totalOmset) : 0;

  tableData.push([
    'TOTAL',
    formatRupiah(totalAdSpend),
    totalLeadsMeta.toString(),
    totalLeadsScalev.toString(),
    totalClosing.toString(),
    formatRupiah(totalOmset),
    formatRupiah(totalGrossProfit),
    formatNumber(totalRoas),
    formatNumber(totalPctGross, '%'),
    ''
  ]);

  (doc as any).autoTable({
    startY: 30,
    head: [['Tanggal', 'Biaya Iklan', 'L. Meta', 'L. Scalev', 'Closing', 'Omset', 'Gross Profit', 'ROAS', '% Gross', 'Rincian Penjualan']],
    body: tableData,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { fillColor: [63, 81, 181] },
    columnStyles: {
      9: { cellWidth: 40 }
    }
  });

  doc.save('Laporan_Data_Harian.pdf');
};
