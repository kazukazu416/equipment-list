import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'
import { getCategoryLabel } from '../db'

// CSV出力
export function exportCSV(project, items) {
  const header = ['カテゴリ', '機材名', '数量', '単価', '金額', '発注先', 'メモ']
  const rows = items.map(i => [
    getCategoryLabel(i.category),
    i.name,
    i.quantity,
    i.unitPrice,
    i.totalPrice,
    i.supplier,
    i.memo,
  ])

  const csv = [header, ...rows]
    .map(row => row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n')

  const bom = '﻿'
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${project.name}_機材リスト.csv`
  a.click()
  URL.revokeObjectURL(url)
}

// 発注先サマリーを計算
export function calcSupplierSummary(items) {
  const map = {}
  for (const item of items) {
    const key = item.supplier || '（未設定）'
    map[key] = (map[key] ?? 0) + (item.totalPrice ?? 0)
  }
  return Object.entries(map).sort((a, b) => b[1] - a[1])
}

// 消費税計算
export function calcTax(subtotal) {
  return Math.round(subtotal * 0.1)
}

// PDF出力（html2canvas で日本語フォントをそのままレンダリング）
export async function exportPDF(project, items) {
  const summary = calcSupplierSummary(items)
  const subtotal = summary.reduce((s, [, v]) => s + v, 0)
  const tax = calcTax(subtotal)
  const totalWithTax = subtotal + tax

  // 印刷用の一時DOM要素を作成
  const container = document.createElement('div')
  container.style.cssText = [
    'position:fixed',
    'top:-99999px',
    'left:0',
    'width:1050px',
    'background:#ffffff',
    'color:#111111',
    'padding:32px',
    'font-family:"Hiragino Sans","Noto Sans JP","Meiryo",sans-serif',
    'font-size:11px',
    'line-height:1.6',
    'box-sizing:border-box',
  ].join(';')

  const tableRows = items.map(i => `
    <tr style="border-bottom:1px solid #e5e7eb">
      <td style="padding:5px 8px;white-space:nowrap">${getCategoryLabel(i.category)}</td>
      <td style="padding:5px 8px">${i.name ?? ''}</td>
      <td style="padding:5px 8px;text-align:right">${i.quantity ?? 0}</td>
      <td style="padding:5px 8px;text-align:right">${i.unitPrice ? '¥' + i.unitPrice.toLocaleString() : '—'}</td>
      <td style="padding:5px 8px;text-align:right;font-weight:500">${i.totalPrice ? '¥' + i.totalPrice.toLocaleString() : '—'}</td>
      <td style="padding:5px 8px;white-space:nowrap">${i.supplier ?? ''}</td>
      <td style="padding:5px 8px;color:#555">${i.memo ?? ''}</td>
    </tr>
  `).join('')

  const summaryRows = summary.map(([supplier, amount]) => `
    <div style="display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid #f0f0f0">
      <span style="color:#444">${supplier}</span>
      <span>¥${amount.toLocaleString()}</span>
    </div>
  `).join('')

  container.innerHTML = `
    <div style="margin-bottom:20px">
      <h1 style="font-size:20px;font-weight:700;margin:0 0 6px;color:#111">${project.name}</h1>
      <div style="display:flex;gap:20px;flex-wrap:wrap">
        ${project.shootingDate ? `<span style="color:#555;font-size:12px">撮影日: ${project.shootingDate}</span>` : ''}
        ${project.cinematographer ? `<span style="color:#555;font-size:12px">cinematographer: ${project.cinematographer}</span>` : ''}
        ${project.director ? `<span style="color:#555;font-size:12px">director: ${project.director}</span>` : ''}
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-bottom:28px;font-size:11px">
      <thead>
        <tr style="background:#2563eb;color:#fff">
          <th style="padding:8px;text-align:left;width:80px">カテゴリ</th>
          <th style="padding:8px;text-align:left">機材名</th>
          <th style="padding:8px;text-align:right;width:48px">数量</th>
          <th style="padding:8px;text-align:right;width:90px">単価</th>
          <th style="padding:8px;text-align:right;width:90px">金額</th>
          <th style="padding:8px;text-align:left;width:110px">発注先</th>
          <th style="padding:8px;text-align:left">メモ</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>

    <div style="display:flex;justify-content:flex-end">
      <div style="min-width:260px;font-size:11px">
        <div style="font-weight:700;font-size:12px;margin-bottom:8px;padding-bottom:6px;border-bottom:2px solid #374151">
          発注先サマリー
        </div>
        ${summaryRows}
        <div style="margin-top:10px;padding-top:10px;border-top:2px solid #374151">
          <div style="display:flex;justify-content:space-between;padding:3px 0;color:#555">
            <span>小計</span>
            <span>¥${subtotal.toLocaleString()}</span>
          </div>
          <div style="display:flex;justify-content:space-between;padding:3px 0;color:#555">
            <span>消費税（10%）</span>
            <span>¥${tax.toLocaleString()}</span>
          </div>
          <div style="display:flex;justify-content:space-between;padding:6px 0 0;font-weight:700;font-size:14px;border-top:1px solid #d1d5db;margin-top:4px">
            <span>合計（税込）</span>
            <span>¥${totalWithTax.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  `

  document.body.appendChild(container)

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    })

    const imgData = canvas.toDataURL('image/png')
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const pageW = doc.internal.pageSize.getWidth()
    const pageH = doc.internal.pageSize.getHeight()
    const imgH = (canvas.height * pageW) / canvas.width

    if (imgH <= pageH) {
      doc.addImage(imgData, 'PNG', 0, 0, pageW, imgH)
    } else {
      // 内容が1ページに収まらない場合はスケールダウン
      const scale = pageH / imgH
      const scaledW = pageW * scale
      const offsetX = (pageW - scaledW) / 2
      doc.addImage(imgData, 'PNG', offsetX, 0, scaledW, pageH)
    }

    doc.save(`${project.name}_機材リスト.pdf`)
  } finally {
    document.body.removeChild(container)
  }
}
