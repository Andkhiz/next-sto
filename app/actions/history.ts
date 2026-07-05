'use server'

import { prisma } from '../db';

export async function getCarHistory(carId: string) {
  const orders = await prisma.order.findMany({
    where: { carId },
    include: {
      client: {
        select: { name: true, phones: true }
      },
      workItems: {
        include: { master: { select: { name: true } } },
        orderBy: { createdAt: 'asc' }
      },
      diagnostics: {
        include: {
          results: {
            include: { inspectionItem: { select: { name: true, services: true } } },
            orderBy: { inspectionItem: { sortOrder: 'asc' } }
          }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  // СЕРИАЛИЗАЦИЯ: превращаем Decimal и Date в обычные строки/числа
  return JSON.parse(JSON.stringify(orders)) as typeof orders
}
