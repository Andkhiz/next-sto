'use server'

import { prisma } from '@/app/db'

interface SaveServiceItem {
  priceListId: string
  price: number
}

interface SaveOrderServicesInput {
  orderId: string
  services: SaveServiceItem[] // Принимаем массив объектов с кастомными ценами
}

export async function saveOrderServicesFromDiagnostics({ orderId, services }: SaveOrderServicesInput) {
  // Вытягиваем оригинальные названия из прайса для сохранения в смету
  const priceListItems = await prisma.priceList.findMany({
    where: { id: { in: services.map(s => s.priceListId) } }
  })

  return await prisma.$transaction(async (tx) => {
    // 1. Удаляем старые работы по этому заказу
    await tx.workItem.deleteMany({
      where: { orderId }
    })

    // 2. Создаем новые записи, используя кастомную цену с фронтенда
    await Promise.all(
      services.map((item) => {
        const originalService = priceListItems.find(p => p.id === item.priceListId)
        
        return tx.workItem.create({
          data: {
            orderId,
            priceListId: item.priceListId, // Обязательно сохраняем связь для восстановления галочек
            title: originalService?.title || 'Услуга СТО',
            price: item.price, // ЗАПИСЫВАЕМ ОТРЕДАКТИРОВАННУЮ МЕНЕДЖЕРОМ ЦЕНУ
            quantity: 1,
            isService: true,
            isApproved: true
          }
        })
      })
    )

    // 3. Пересчитываем общую итоговую сумму заказ-наряда
    const allItems = await tx.workItem.findMany({
      where: { orderId }
    })

    const newTotal = allItems.reduce(
      (sum, item) => sum + (Number(item.price) * item.quantity),
      0
    )

    // 4. Обновляем totalPrice в заказе
    const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: { totalPrice: newTotal },
        include: { workItems: true }
        })

    // ИСПРАВЛЕНИЕ: Очищаем возвращаемый объект заказа от Decimal перед отправкой на клиент
    return JSON.parse(JSON.stringify(updatedOrder))
  })
}
