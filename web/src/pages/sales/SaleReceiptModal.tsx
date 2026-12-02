import { CheckCircle2, Printer } from 'lucide-react'
import { Link } from 'react-router'
import type { Sale } from '@/api'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/format'

/** Resumo/recibo exibido logo após finalizar uma venda. */
export function SaleReceiptModal({ sale, onClose }: { sale: Sale | null; onClose: () => void }) {
  if (!sale) return null

  return (
    <Modal
      open
      title="Venda concluída"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="size-4" /> Imprimir
          </Button>
          <Link
            to={`/sales/${sale.id}`}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Ver detalhes
          </Link>
          <Button onClick={onClose}>Nova venda</Button>
        </>
      }
    >
      <div className="print-area space-y-4">
        <div className="flex items-center gap-2 text-emerald-700">
          <CheckCircle2 className="size-5" aria-hidden />
          <span className="font-medium">Venda #{sale.id} registrada com sucesso.</span>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt className="text-slate-500">Data</dt>
          <dd className="text-right">{formatDateTime(sale.createdAt)}</dd>
          <dt className="text-slate-500">Vendedor</dt>
          <dd className="text-right">{sale.sellerName}</dd>
          <dt className="text-slate-500">Cliente</dt>
          <dd className="text-right">{sale.customerName ?? 'Não informado'}</dd>
        </dl>

        <table className="w-full text-sm">
          <thead className="border-y border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="py-2 text-left font-medium">Item</th>
              <th className="py-2 text-right font-medium">Qtd</th>
              <th className="py-2 text-right font-medium">Unit.</th>
              <th className="py-2 text-right font-medium">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sale.items.map((item) => (
              <tr key={item.productId}>
                <td className="py-2">{item.productName}</td>
                <td className="py-2 text-right tabular-nums">{formatNumber(item.quantity)}</td>
                <td className="py-2 text-right tabular-nums">{formatCurrency(item.unitPrice)}</td>
                <td className="py-2 text-right tabular-nums">{formatCurrency(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
          <span className="font-medium text-slate-700">Total</span>
          <span className="text-xl font-semibold tabular-nums">{formatCurrency(sale.totalAmount)}</span>
        </div>
      </div>
    </Modal>
  )
}
