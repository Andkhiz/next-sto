'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '../db'; // проверьте правильность пути к вашему файлу db

// Создание нового узла ходовой части в справочнике
// Создание нового узла ходовой части строго в самый конец списка
export async function createInspectionItem(formData: FormData) {
  const name = formData.get('name') as string;

  if (!name || !name.trim()) return;

  try {
    // Агрегацией вытаскиваем максимальный sortOrder среди всех записей
    const aggregations = await prisma.inspectionItem.aggregate({
      _max: {
        sortOrder: true,
      },
    });

    const maxOrder = aggregations._max.sortOrder;

    // Если в базе еще нет записей, maxOrder будет null — тогда ставим 0.
    // Если записи есть, прибавляем к максимальному значению 1, чтобы гарантировать конец списка.
    const nextSortOrder = maxOrder !== null ? maxOrder + 1 : 0;

    await prisma.inspectionItem.create({
      data: {
        name: name.trim(),
        sortOrder: nextSortOrder, // Элемент железно падает в конец
      },
    });

    revalidatePath('/');
  } catch (error) {
    console.error('Ошибка при создании узла:', error);
  }
}


// 1. Удаление узла с проверкой зависимостей
export async function deleteInspectionItem(id: string) {
  try {
    // Проверяем, есть ли уже заполненные диагностические карты с этим узлом
    const linkedResultsCount = await prisma.diagnosticResult.count({
      where: { inspectionItemId: id },
    });

    // Если есть хотя бы одна карта — запрещаем удаление
    if (linkedResultsCount > 0) {
      return {
        success: false,
        message: `Невозможно удалить узел. Он уже используется в выполненных диагностиках (${linkedResultsCount} шт.). Сначала удалите их или оставьте этот узел в справочнике.`,
      };
    }

    // Если связей нет — безопасно удаляем
    await prisma.inspectionItem.delete({
      where: { id },
    });

    revalidatePath('/');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      message: 'Произошла непредвиденная ошибка при удалении элемента.',
    };
  }
}

// 2. Редактирование (переименование) узла
export async function updateInspectionItem(id: string, newName: string) {
  if (!newName.trim()) return;

  await prisma.inspectionItem.update({
    where: { id },
    data: { name: newName.trim() },
  });

  revalidatePath('/');
}
// Четкая запись новых индексов для двух элементов
export async function updateInspectionItemOrder(
  currentId: string, 
  currentOrder: number, 
  targetId: string, 
  targetOrder: number
) {
  try {
    // Просто обновляем две записи теми числами, которые прислал фронтенд
    await prisma.$transaction([
      prisma.inspectionItem.update({
        where: { id: currentId },
        data: { sortOrder: targetOrder }, // Текущий элемент получает индекс целевого
      }),
      prisma.inspectionItem.update({
        where: { id: targetId },
        data: { sortOrder: currentOrder }, // Целевой элемент получает индекс текущего
      }),
    ]);

    // Мгновенно обновляем кэш страницы Next.js
    revalidatePath('/');
  } catch (error) {
    console.error('Ошибка изменения порядка на сервере:', error);
  }
}

interface LinkServiceInput {
  inspectionItemId: string
  priceListId: string
}

// 1. Привязать работу из прайс-листа к конкретному узлу ходовой части
export async function linkServiceToInspectionItem({ inspectionItemId, priceListId }: LinkServiceInput) {
  try {
    await prisma.priceList.update({
      where: { id: priceListId },
      data: { inspectionItemId: inspectionItemId }
    })
    
    // Сбрасываем кэш страницы справочника, чтобы интерфейс мгновенно перерисовал добавленный тег
    revalidatePath('/') 
    return { success: true }
  } catch (error) {
    console.error('Ошибка привязки работы:', error)
    return { success: false, message: 'Не удалось привязать работу' }
  }
}

// 2. Отвязать работу из прайс-листа от узла ходовой части
export async function unlinkServiceFromInspectionItem(priceListId: string) {
  try {
    await prisma.priceList.update({
      where: { id: priceListId },
      data: { inspectionItemId: null } // Просто сбрасываем поле связи в null
    })
    
    revalidatePath('/')
    return { success: true }
  } catch (error) {
    console.error('Ошибка отвязки работы:', error)
    return { success: false, message: 'Не удалось отвязать работу' }
  }
}

export async function createPriceListItem(title: string, price: number) {
  if (!title.trim() || price <= 0) {
    return { success: false, message: 'Пожалуйста, введите корректное название и цену' };
  }

  try {
    await prisma.priceList.create({
      data: {
        title: title.trim(),
        price: price
      }
    });

    // Сбрасываем кэш страницы, чтобы новая работа мгновенно появилась в выпадающих списках (Select)
    revalidatePath('/'); 
    return { success: true };
  } catch (error: any) {
    // Если менеджер пытается добавить работу, которая уже существует (так как поле title у нас @unique)
    if (error?.code === 'P2002') {
      return { success: false, message: 'Работа с таким названием уже существует в прайс-листе' };
    }
    return { success: false, message: 'Произошла ошибка при сохранении работы' };
  }
}

export async function deletePriceListItem(id: string) {
  try {
    await prisma.priceList.update({
      where: { id },
      data: { inspectionItemId: null } // Сначала отвязываем от узла ходовой, если связь была
    });
    
    await prisma.priceList.delete({
      where: { id }
    });
    
    revalidatePath('/');
    return { success: true };
  } catch (error) {
    console.error(error);
    return { success: false, message: 'Не удалось удалить работу из прайс-листа' };
  }
}
