'use server'

// Импортируем настроенную Prisma из вашего синглтона db.ts
import { prisma } from '@/app/db' 
import { revalidatePath } from 'next/cache'

interface PriceListServiceInput {
  priceListId: string;
  price: number;
}

interface CustomItemInput {
  title: string;
  price: number;
  quantity: number;
}

interface SaveOrderServicesParams {
  orderId: string;
  services: PriceListServiceInput[];
  customItems: CustomItemInput[];
}

export async function saveOrderServicesFromDiagnostics({
  orderId,
  services,
  customItems,
}: SaveOrderServicesParams) {
  try {
    // Используем ваш импортированный prisma клиент внутри транзакции
    await prisma.$transaction(async (tx) => {
      
      // 1. Находим человеческие названия для позиций из прайс-листа
      const priceListIds = services.map((s) => s.priceListId);
      const dbPrices = await tx.priceList.findMany({
        where: { id: { in: priceListIds } },
        select: { id: true, title: true },
      });

      const priceTitleMap = new Map(dbPrices.map((p) => [p.id, p.title]));

      // 2. Очищаем старые утвержденные работы по заказ-наряду
      await tx.workItem.deleteMany({
        where: {
          orderId: orderId,
          isApproved: true, 
        },
      });

      // 3. Подготавливаем массив записей из прайс-листа
      const priceListWorkItems = services.map((s) => {
        const title = priceTitleMap.get(s.priceListId) || 'Работа из прайс-листа';
        return {
          orderId: orderId,
          priceListId: s.priceListId,
          title: title,
          price: s.price,
          quantity: 1,
          isService: true,
          isApproved: true,
        };
      });

      // 4. Подготавливаем массив кастомных записей (введенных менеджером вручную)
      const customWorkItems = customItems.map((item) => ({
        orderId: orderId,
        priceListId: null,
        title: item.title,
        price: item.price,
        quantity: item.quantity,
        isService: true,
        isApproved: true,
      }));

      const allWorkItemsToInsert = [...priceListWorkItems, ...customWorkItems];

      if (allWorkItemsToInsert.length > 0) {
        // Массово создаем записи
        await tx.workItem.createMany({
          data: allWorkItemsToInsert,
        });
      }

      // 5. Пересчитываем итоговую сумму заказа в базе данных
      const orderWorks = await tx.workItem.findMany({
        where: { orderId: orderId, isApproved: true },
        select: { price: true, quantity: true },
      });

      const totalAmount = orderWorks.reduce((sum, item) => {
        return sum + Number(item.price) * (item.quantity || 1);
      }, 0);

      // Обновляем заказ-наряд
      await tx.order.update({
        where: { id: orderId },
        data: { totalPrice: totalAmount },
      });
    });

    // Перезагружаем кэш страницы, чтобы клиент мгновенно увидел новые данные из базы
    revalidatePath('/history'); 
    return { success: true };

  } catch (error) {
    console.error('Ошибка сохранения сметы на бэкенде:', error);
    throw new Error('Не удалось сохранить изменения в заказ-наряд');
  }
}
