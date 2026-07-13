'use client'

import React, { useEffect, useState } from 'react'
import { getCarHistory } from '@/app/actions/history'
import { saveOrderServicesFromDiagnostics } from '@/app/actions/orders'
import CarDiagnosticOrder from './CarDiagnosticOrder'

// Импортируем изолированные модульные стили
import s from './CarHistoryView.module.css'

type HistoryData = Awaited<ReturnType<typeof getCarHistory>>

export default function CarHistoryView({ carId, carName, onBack }: { carId: string; carName: string; onBack: () => void }) {
  const [history, setHistory] = useState<HistoryData>([])
  const [loading, setLoading] = useState(true)
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null)

  // Первоначальный запрос данных при монтировании компонента
  useEffect(() => {
    getCarHistory(carId)
      .then((data) => setHistory(data))
      .finally(() => setLoading(false))
  }, [carId])

  const customerInfo = history?.[0]?.client

  // Колбэк, вызываемый при активации редактирования внутри дочерней карточки
  const handleStartEdit = (orderId: string) => {
    setEditingOrderId(orderId)
  }

    // Колбэк сохранения данных на бэкенд, вызываемый из дочерней карточки
  const handleSaveServices = async (
    orderId: string, 
    payload: { priceListId: string; price: number }[],
    customItems: { title: string; price: number; quantity: number }[] // Добавили прием кастомных позиций
  ) => {
    // 1. Отправляем изменения в Server Action (теперь передаем и customItems)
    await saveOrderServicesFromDiagnostics({ orderId, services: payload, customItems })
    setEditingOrderId(null)
    
    // 2. Запрашиваем свежие данные из базы данных
    const rawData = await getCarHistory(carId)
    
    // 3. Сериализуем Decimal объекты для предотвращения ошибок реактивности
    const serializedData = JSON.parse(JSON.stringify(rawData))
    
    // 4. Обновляем глобальный стейт истории
    setHistory(serializedData)
  }

  return (
    <div>
      {/* Главная шапка страницы результатов */}
      <div className={s.headerContainer}>
        <div>
          <button onClick={onBack} className={s.backBtn}>← Назад к поиску</button>
          <h3 className={s.title}>История обслуживания: <span className={s.carName}>{carName}</span></h3>
        </div>
        {customerInfo && (
          <div className={s.customerCard}>
            <strong>{customerInfo.name}</strong>
            <div className={s.customerPhone}>📞 {customerInfo.phones.join(', ')}</div>
          </div>
        )}
      </div>

      {loading && <p>Загрузка истории...</p>}
      
      {/* Рендерим список карточек, используя наш новый изолированный компонент */}
      {!loading && history.map((order) => (
        <CarDiagnosticOrder
          key={order.id}
          order={order}
          isCurrentEditing={editingOrderId === order.id}
          onStartEdit={handleStartEdit}
          onSaveServices={handleSaveServices}
          styles={s}
        />
      ))}
    </div>
  )
}
