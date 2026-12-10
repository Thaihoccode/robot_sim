/**
 * Warehouse Inventory Export & Import Service (CLO2)
 * Supports:
 * - Excel Export (.xlsx) with custom column widths & status mapping (SheetJS)
 * - PDF Export (.pdf) with Corporate Header, AutoTable styling & Diagonal Watermark (jsPDF)
 * - Excel Import (.xlsx) via FileReader & SheetJS JSON parsing
 */

import * as XLSX from 'xlsx'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

/**
 * Maps current warehouse state (racks, AGVs, arm telemetry) into standard table row objects
 */
export function mapInventoryData(racks, agvs = {}, robotArm = {}, skuConfigs = {}) {
  return racks.map((rack) => {
    const sku = rack.sku || 'SKU-RED'
    const processedCount = robotArm?.skusHandled?.[sku] ?? 0
    const currentCap = rack.capacity?.current ?? 0
    const maxCap = rack.capacity?.max ?? 50
    const status = currentCap >= maxCap ? 'FULL' : currentCap === 0 ? 'EMPTY' : 'ACTIVE'

    return {
      'Rack ID': rack.id,
      'SKU Code': sku,
      'Category': rack.type || 'Standard Storage',
      'Target AGV': rack.assignedAGV || 'AGV-RED',
      'Current Capacity': currentCap,
      'Max Capacity': maxCap,
      'Processed Count': processedCount,
      'Status': status,
    }
  })
}

/**
 * Export current inventory data to Excel (.xlsx) using SheetJS
 * File name: NEXUS3D_Inventory_Report.xlsx
 */
export function exportInventoryToExcel(racks, agvs, robotArm, skuConfigs) {
  const data = mapInventoryData(racks, agvs, robotArm, skuConfigs)

  // 1. Create worksheet from JSON data
  const worksheet = XLSX.utils.json_to_sheet(data)

  // 2. Adjust column widths for clean readability
  worksheet['!cols'] = [
    { wch: 15 }, // Rack ID
    { wch: 15 }, // SKU Code
    { wch: 32 }, // Category
    { wch: 16 }, // Target AGV
    { wch: 18 }, // Current Capacity
    { wch: 15 }, // Max Capacity
    { wch: 18 }, // Processed Count
    { wch: 14 }, // Status
  ]

  // 3. Create workbook and append sheet
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Warehouse_Inventory')

  // 4. Trigger browser download
  XLSX.writeFile(workbook, 'NEXUS3D_Inventory_Report.xlsx')
}

/**
 * Export current inventory data to PDF (.pdf) using jsPDF & AutoTable
 * Includes:
 * - Professional Header: "NEXUS-3D WAREHOUSE TWIN OS - INVENTORY REPORT" + Date/Time
 * - Diagonal Watermark: "CONFIDENTIAL - HUTECH INTERNAL" (-45 deg, semi-transparent light gray)
 * - Brand Dark Blue (#1A365D) Header Table with alternating gray rows
 * File name: NEXUS3D_Inventory_Report.pdf
 */
export function exportInventoryToPDF(racks, agvs, robotArm, skuConfigs) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const mappedData = mapInventoryData(racks, agvs, robotArm, skuConfigs)

  const now = new Date()
  const dateTimeStr = now.toLocaleString('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  // Helper to draw diagonal watermark across page center
  const drawWatermark = () => {
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    doc.saveGraphicsState()
    if (doc.GState) {
      doc.setGState(new doc.GState({ opacity: 0.13 }))
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(30)
    doc.setTextColor(140, 150, 165) // Semi-transparent light-gray
    doc.text('CONFIDENTIAL - HUTECH INTERNAL', pageWidth / 2, pageHeight / 2, {
      align: 'center',
      angle: -45, // Rotated -45 deg across center
    })
    doc.restoreGraphicsState()
  }

  // 1. Header Banner
  // Brand dark blue top accent stripe
  doc.setFillColor(26, 54, 93) // #1A365D Dark Blue
  doc.rect(14, 12, 182, 3, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.setTextColor(26, 54, 93)
  doc.text('NEXUS-3D WAREHOUSE TWIN OS - INVENTORY REPORT', 14, 22)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text(`Generated Date/Time: ${dateTimeStr} | Department: Intelligent Sortation System (CLO2)`, 14, 27)
  doc.text(`Warehouse Map: 21x21 Grid Matrix | Telemetry Status: ONLINE | Active AGVs: 4 Units`, 14, 31)

  // Separator rule
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.5)
  doc.line(14, 34, 196, 34)

  // 2. Table Headers & Body
  const tableHeaders = [
    ['Rack ID', 'SKU Code', 'Category', 'Target AGV', 'Current', 'Max', 'Processed', 'Status'],
  ]

  const tableRows = mappedData.map((item) => [
    item['Rack ID'],
    item['SKU Code'],
    item['Category'],
    item['Target AGV'],
    String(item['Current Capacity']),
    String(item['Max Capacity']),
    String(item['Processed Count']),
    item['Status'],
  ])

  // 3. Render Table with jsPDF-AutoTable
  const callAutoTable = typeof autoTable === 'function' ? autoTable : doc.autoTable

  callAutoTable(doc, {
    startY: 38,
    head: tableHeaders,
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: [26, 54, 93], // Brand dark blue #1A365D
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252], // Alternating light gray
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.8,
      font: 'helvetica',
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { fontStyle: 'bold', halign: 'center', cellWidth: 22 },
      1: { fontStyle: 'bold', halign: 'center', cellWidth: 22 },
      2: { cellWidth: 46 },
      3: { halign: 'center', cellWidth: 22 },
      4: { halign: 'center', cellWidth: 16 },
      5: { halign: 'center', cellWidth: 16 },
      6: { halign: 'center', cellWidth: 18 },
      7: { halign: 'center', fontStyle: 'bold', cellWidth: 20 },
    },
    didDrawPage: (data) => {
      // Draw watermark on every page
      drawWatermark()

      // Footer pagination & disclaimer
      const pageCount = doc.internal.getNumberOfPages()
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.5)
      doc.setTextColor(148, 163, 184)
      doc.text(
        `NEXUS-3D Twin OS • Page ${data.pageNumber} of ${pageCount} • Official Warehouse Inventory Audit`,
        14,
        290
      )
    },
  })

  // 4. Trigger browser download
  doc.save('NEXUS3D_Inventory_Report.pdf')
}

/**
 * Parses an uploaded Excel file (.xlsx, .xls) into JSON array
 *
 * @param {File} file - Browser File object
 * @returns {Promise<Array<Object>>} Parsed array of rows
 */
export function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Chưa chọn tệp dữ liệu!'))
      return
    }

    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const firstSheetName = workbook.SheetNames[0]
        if (!firstSheetName) {
          reject(new Error('Tệp Excel không có trang tính (Sheet)!'))
          return
        }
        const worksheet = workbook.Sheets[firstSheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)
        resolve(jsonData)
      } catch (err) {
        reject(err)
      }
    }

    reader.onerror = (err) => reject(err)
    reader.readAsArrayBuffer(file)
  })
}

