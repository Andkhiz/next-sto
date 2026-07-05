import { renderToStream } from '@react-pdf/renderer'
import { prisma } from '../../../db' // Относительный путь от orders/[id]/print/ до db.ts в корне app
import { OrderPdfDocument } from '../../../components/pdf/OrderPdfDocument'
import { NextResponse } from 'next/server'
import React from 'react'

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  // Запрашиваем из БД заказ-наряд со всей структурой данных
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      client: true,
      car: true,
      diagnostics: {
        include: {
          results: {
            include: { inspectionItem: true },
            orderBy: { inspectionItem: { sortOrder: 'asc' } }
          }
        }
      },
      workItems: {
        include: { master: { select: { name: true } } },
        orderBy: { createdAt: 'asc' }
      }
    }
  })

  if (!order) {
    return new NextResponse('Заказ-наряд не найден', { status: 404 })
  }

  // Сериализуем данные, чтобы убрать объекты Decimal и Date
  const serializedOrder = JSON.parse(JSON.stringify(order))

  // Рендерим PDF-документ в поток данных (Stream) с обходом проверки типов JSX
  const stream = await renderToStream(
    React.createElement(OrderPdfDocument as any, { order: serializedOrder }) as any
  )

  // Возвращаем файл в браузер с заголовками, которые активируют PDF-плеер
  return new NextResponse(stream as any, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="order-${id}.pdf"`,
      'Cache-Control': 'no-store, max-age=0'
    }
  })
}
