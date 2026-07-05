'use server';

import { ConditionStatus, OrderStatus, FuelType } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { prisma } from '../db'; 

// 1. Поиск клиентов по имени или элементам массива телефонов вместе с историей диагностик
export async function getClients(searchQuery?: string) {
  // Настройка глубокой выборки данных, чтобы вытащить всю историю осмотров
  const includeOptions = {
    cars: { 
      include: { car: true } 
    },
    orders: {
      include: {
        diagnostics: {
          include: {
            results: {
              include: {
                inspectionItem: true // Подтягиваем человеческое название узла из справочника
              }
            }
          }
        }
      }
    }
  };

  if (!searchQuery) {
    return await prisma.client.findMany({ 
      include: includeOptions 
    });
  }
  
  return await prisma.client.findMany({
    where: {
      OR: [
        { name: { contains: searchQuery, mode: 'insensitive' } },
        { phones: { has: searchQuery } },
      ],
    },
    include: includeOptions, // Использована исправленная выборка истории
  });
}

// 2. Создание нового клиента и его автомобиля через связующую таблицу CarOwner
export async function createClientWithCar(formData: FormData) {
  const name = formData.get('name') as string;
  const phone = formData.get('phone') as string; 
  const make = formData.get('make') as string;
  const model = formData.get('model') as string;
  
  // Получение новых полей из формы
  const yearInput = formData.get('year') as string;
  const year = parseInt(yearInput, 10) || new Date().getFullYear(); // Приводим к числу
  
  const vinInput = formData.get('vin') as string;
  // Если VIN пустой, запишем null, иначе очищаем от пробелов и переводим в верхний регистр
  const vin = vinInput?.trim() ? vinInput.trim().toUpperCase() : null; 
  
  const fuelType = formData.get('fuelType') as FuelType; // Кастуем строку к Enum типу Prisma
  const licensePlate = formData.get('licensePlate') as string;

  // Создаем клиента и сразу связываем его с новой машиной через CarOwner
  await prisma.client.create({
    data: {
      name,
      phones: [phone], 
      cars: {
        create: {
          car: {
            create: {
              make,
              model,
              year,         
              vin,          
              fuelType,     
              licensePlate,
            }
          }
        }
      }
    },
  });

  revalidatePath('/');
}


export async function createDiagnosticCard(formData: FormData) {
  const clientId = formData.get('clientId') as string;
  const carId = formData.get('carId') as string;
  const mileage = parseInt(formData.get('mileage') as string, 10) || 0;
  
  // Получаем текст рекомендаций из textarea
  const recommendationsInput = formData.get('recommendations') as string;
  
  // Преобразуем строку в массив: разбиваем по переносу строки, 
  // очищаем от лишних пробелов и убираем пустые строчки
  const recommendations: string[] = recommendationsInput
    ? recommendationsInput
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
    : [];

  // 1. Создаем заказ на диагностику
  const order = await prisma.order.create({
    data: {
      clientId,
      carId,
      status: OrderStatus.DIAGNOSTIC,
      mileage,
    },
  });

  // 2. Динамически собираем результаты проверок для каждого узла
  const resultsData: { inspectionItemId: string; status: ConditionStatus; comment: string | null }[] = [];
  
  for (const [key, value] of formData.entries()) {
    if (key.startsWith('status_')) {
      const itemId = key.replace('status_', ''); // Вытаскиваем ID узла из имени инпута
      const comment = formData.get(`comment_${itemId}`) as string; // Берем примечание для этого же узла

      resultsData.push({
        inspectionItemId: itemId,
        status: value as ConditionStatus,
        comment: comment?.trim() || null, // Если пусто — пишем null
      });
    }
  }

  // 3. Создаем карту с вашим новым массивом строк recommendations и результатами узлов
  await prisma.diagnosticCard.create({
    data: {
      orderId: order.id,
      recommendations, // Передаем корректный массив string[]
      results: {
        create: resultsData,
      },
    },
  });

  revalidatePath('/');
}


// 1. Получение всех узлов ходовой части (добавили include для связей с ценами)
export async function getInspectionItems() {
  return await prisma.inspectionItem.findMany({
    orderBy: {
      sortOrder: 'asc', 
    },
    include: {
      services: true // ОБЯЗАТЕЛЬНО: подтягиваем привязанные к узлу работы
    }
  });
}

// 2. НОВАЯ ФУНКЦИЯ: Получение плоского списка всех услуг из прайс-листа
export async function getAllPriceListItems() {
  return await prisma.priceList.findMany({
    orderBy: {
      title: 'asc', // Сортируем работы по алфавиту для удобства в выпадающем меню Select
    },
  });
}

