import React, { useRef, useState } from 'react'
import {
  Boxes,
  FileSpreadsheet,
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Download,
  Database,
  Truck,
  Sparkles,
  Layers,
  Shield,
  RefreshCw,
  Info
} from 'lucide-react'
import { useStore, SKU_CONFIGS } from '../store/useStore'
import {
  exportInventoryToExcel,
  exportInventoryToPDF,
  parseExcelFile,
} from '../utils/exportService'

export function InventoryView() {
  const {
    racks,
    agvs,
    robotArm,
    syncInventoryData,
  } = useStore()

  const fileInputRef = useRef(null)
  const [notification, setNotification] = useState(null)
  const [isImporting, setIsImporting] = useState(false)

  // Calculate live warehouse totals
  const totalCapacity = racks.reduce((acc, r) => acc + (r.capacity?.max || 50), 0)
  const totalStored = racks.reduce((acc, r) => acc + (r.capacity?.current || 0), 0)
  const fillPercentage = totalCapacity > 0 ? Math.round((totalStored / totalCapacity) * 100) : 0
  const totalProcessed = Object.values(robotArm?.skusHandled || {}).reduce((a, b) => a + b, 0)

  // 1. Export Excel Handler
  const handleExportExcel = () => {
    try {
      exportInventoryToExcel(racks, agvs, robotArm, SKU_CONFIGS)
      showNotification('success', 'Đã xuất thành công tệp Excel: NEXUS3D_Inventory_Report.xlsx')
    } catch (err) {
      console.error('Excel Export Error:', err)
      showNotification('error', `Lỗi xuất Excel: ${err.message}`)
    }
  }

  // 2. Export PDF Handler
  const handleExportPDF = () => {
    try {
      exportInventoryToPDF(racks, agvs, robotArm, SKU_CONFIGS)
      showNotification(
        'success',
        'Đã xuất thành công báo cáo PDF có dấu chìm Watermark: NEXUS3D_Inventory_Report.pdf'
      )
    } catch (err) {
      console.error('PDF Export Error:', err)
      showNotification('error', `Lỗi xuất PDF: ${err.message}`)
    }
  }

  // 3. Import Excel Handler
  const handleImportExcel = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setIsImporting(true)
      const parsedData = await parseExcelFile(file)
      const result = syncInventoryData(parsedData)

      if (result.success) {
        showNotification(
          'success',
          `Nhập Excel thành công: Đã đồng bộ ${result.count} mục kệ lưu trữ và dữ liệu xe AGV!`
        )
      } else {
        showNotification('error', result.message || 'Lỗi khi nhập dữ liệu!')
      }
    } catch (err) {
      console.error('Excel Import Error:', err)
      showNotification('error', `Lỗi xử lý file Excel: ${err.message}`)
    } finally {
      setIsImporting(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const showNotification = (type, message) => {
    setNotification({ type, message })
    setTimeout(() => {
      setNotification(null)
    }, 4500)
  }

  return (
    <div className="p-8 h-full overflow-y-auto bg-slate-50 industrial-grid-light space-y-6 text-slate-800 font-sans">
      {/* 1. Header with Global KPIs */}
      <div className="flex flex-wrap items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <Boxes className="w-7 h-7 text-sky-600" />
            <span>Quản Lý Kệ Kho & Phân Bổ 4 Mã SKU</span>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300">
              CLO2: DATA IMPORT/EXPORT
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Hệ thống kho hàng thông minh tích hợp xuất nhập dữ liệu tệp bảng tính Excel & báo cáo PDF chuẩn công nghiệp.
          </p>
        </div>

        {/* Global Warehouse Telemetry Pills */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="glass-panel px-4 py-2 rounded-xl border border-slate-200 text-xs shadow-sm bg-white/80">
            <span className="text-slate-500 font-medium">Tổng Dung Lượng:</span>{' '}
            <span className="font-bold text-sky-600 font-mono">
              {totalStored} / {totalCapacity} kiện
            </span>
          </div>
          <div className="glass-panel px-4 py-2 rounded-xl border border-emerald-300 text-xs shadow-sm bg-white/80">
            <span className="text-slate-500 font-medium">Tỷ Lệ Lấp Đầy:</span>{' '}
            <span className="font-bold text-emerald-600 font-mono">{fillPercentage}%</span>
          </div>
          <div className="glass-panel px-4 py-2 rounded-xl border border-blue-200 text-xs shadow-sm bg-white/80">
            <span className="text-slate-500 font-medium">Đã Xử Lý (Arm):</span>{' '}
            <span className="font-bold text-blue-700 font-mono">{totalProcessed} kiện</span>
          </div>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 shadow-lg animate-in fade-in slide-in-from-top-2 duration-200 ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-rose-50 border-rose-300 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-xs opacity-60 hover:opacity-100 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* 2. DATA MANAGEMENT CONTROL PANEL (LIGHT GLASSMORPHISM) */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 shadow-md bg-white/90 backdrop-blur-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <span>Trung Tâm Quản Trị Dữ Liệu Kho (Data Management Hub)</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                  SHEETJS & JSPDF READY
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Xuất tệp báo cáo tồn kho định dạng Microsoft Excel (.xlsx), in ấn văn bản PDF có dấu bản quyền chìm, hoặc nạp dữ liệu từ tệp ngoài.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>Watermark: CONFIDENTIAL - HUTECH INTERNAL</span>
          </div>
        </div>

        {/* 3 Modern Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          {/* Button 1: Export to Excel */}
          <button
            onClick={handleExportExcel}
            className="group relative p-4 rounded-xl border border-emerald-300 bg-gradient-to-br from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 flex items-center gap-3.5 transition-all duration-200 active:scale-[0.99]"
          >
            <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <div className="font-extrabold text-sm flex items-center gap-1.5">
                <span>⬇️ Export to Excel</span>
              </div>
              <div className="text-[11px] text-emerald-100 font-medium mt-0.5">
                Xuất tệp .xlsx qua SheetJS
              </div>
            </div>
          </button>

          {/* Button 2: Export to PDF */}
          <button
            onClick={handleExportPDF}
            className="group relative p-4 rounded-xl border border-slate-700 bg-gradient-to-br from-slate-900 to-blue-950 hover:from-slate-800 hover:to-blue-900 text-white shadow-md shadow-slate-900/20 flex items-center gap-3.5 transition-all duration-200 active:scale-[0.99]"
          >
            <div className="w-10 h-10 rounded-lg bg-white/10 backdrop-blur-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <div className="font-extrabold text-sm flex items-center gap-1.5">
                <span>📄 Export to PDF</span>
              </div>
              <div className="text-[11px] text-slate-300 font-medium mt-0.5">
                Báo cáo có dấu chìm xoay -45°
              </div>
            </div>
          </button>

          {/* Button 3: Import Excel Data */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="group relative p-4 rounded-xl border border-sky-300 bg-gradient-to-br from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white shadow-md shadow-sky-500/20 flex items-center gap-3.5 transition-all duration-200 active:scale-[0.99] disabled:opacity-60"
          >
            <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              {isImporting ? (
                <RefreshCw className="w-5 h-5 text-white animate-spin" />
              ) : (
                <UploadCloud className="w-5 h-5 text-white" />
              )}
            </div>
            <div className="text-left">
              <div className="font-extrabold text-sm flex items-center gap-1.5">
                <span>⬆️ Import Excel Data</span>
              </div>
              <div className="text-[11px] text-sky-100 font-medium mt-0.5">
                {isImporting ? 'Đang đọc tệp...' : 'Đọc tệp .xlsx & đồng bộ 3D'}
              </div>
            </div>
          </button>

          {/* Hidden File Input for Excel Import */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportExcel}
            accept=".xlsx, .xls"
            className="hidden"
          />
        </div>
      </div>

      {/* 3. 4 SKU Inventory Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(SKU_CONFIGS).map(([skuKey, config]) => {
          const handled = robotArm?.skusHandled?.[skuKey] || 0
          const assignedRack = racks.find((r) => r.sku === skuKey)
          const agv = agvs[config.agvId]

          return (
            <div
              key={skuKey}
              className="glass-panel p-5 rounded-2xl border border-slate-200 shadow-sm bg-white/80 hover:shadow-md transition-shadow relative overflow-hidden"
            >
              <div
                className="absolute top-0 left-0 right-0 h-1"
                style={{ backgroundColor: config.color }}
              />
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3.5 h-3.5 rounded-full shadow-sm"
                    style={{ backgroundColor: config.color }}
                  />
                  <span className="text-xs uppercase font-extrabold text-slate-800 tracking-wider">
                    {skuKey}
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  {config.agvId}
                </span>
              </div>

              <div className="text-2xl font-black font-mono mt-1" style={{ color: config.color }}>
                {handled} <span className="text-xs font-sans text-slate-500 font-semibold">kiện xử lý</span>
              </div>

              <div className="text-[11px] text-slate-600 font-medium mt-1 truncate">
                {config.name}
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span>Kệ chính:</span>
                <span className="font-bold text-slate-800">{assignedRack?.id || 'R-01'}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* 4. Detailed Storage Racks Table */}
      <div className="glass-panel rounded-2xl border border-slate-200 overflow-hidden shadow-sm bg-white">
        <div className="p-4 bg-slate-50/80 border-b border-slate-200 font-bold text-sm text-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-600" />
            <span>Chi Tiết Toàn Bộ Kệ Lưu Trữ Trong Hệ Thống ({racks.length} Kệ)</span>
          </div>
          <span className="text-xs font-mono text-slate-500 font-medium">
            Đồng bộ thời gian thực với sơ đồ 2D & mô hình 3D
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-100/80 text-slate-700 border-b border-slate-200 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">MÃ KỆ (RACK ID)</th>
                <th className="p-3.5">MÃ SKU</th>
                <th className="p-3.5 font-sans">CHỦNG LOẠI HÀNG HÓA</th>
                <th className="p-3.5">XE PHỤ TRÁCH</th>
                <th className="p-3.5">TỌA ĐỘ GRID</th>
                <th className="p-3.5">TỒN KHO / TỐI ĐA</th>
                <th className="p-3.5">TỶ LỆ LẤP ĐẦY</th>
                <th className="p-3.5">TRẠNG THÁI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {racks.map((rack) => {
                const current = rack.capacity?.current || 0
                const max = rack.capacity?.max || 50
                const pct = Math.round((current / max) * 100)
                const isFull = current >= max
                const color = rack.color || '#3b82f6'

                return (
                  <tr key={rack.id} className="hover:bg-slate-50/90 transition-colors">
                    <td className="p-3.5 font-bold font-mono">
                      <span
                        className="px-2 py-0.5 rounded text-[11px] font-bold border"
                        style={{
                          borderColor: `${color}60`,
                          backgroundColor: `${color}15`,
                          color: color,
                        }}
                      >
                        {rack.id}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold" style={{ color: color }}>
                      {rack.sku}
                    </td>
                    <td className="p-3.5 font-sans font-semibold text-slate-800">
                      {rack.type}
                    </td>
                    <td className="p-3.5 font-bold text-slate-800 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                      <span>{rack.assignedAGV}</span>
                    </td>
                    <td className="p-3.5 text-slate-500 font-mono">
                      ({rack.x}, {rack.y})
                    </td>
                    <td className="p-3.5 font-bold text-slate-900 font-mono">
                      {current} / {max} kiện
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-slate-200 rounded-full h-2 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, pct)}%`, backgroundColor: color }}
                          />
                        </div>
                        <span className="text-[10px] font-bold font-mono">{pct}%</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border ${
                          isFull
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        }`}
                      >
                        {isFull ? 'FULL' : 'ACTIVE'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

