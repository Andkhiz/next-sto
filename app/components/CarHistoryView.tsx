'use client'

import React, { useEffect, useState } from 'react'
import { getCarHistory } from '@/app/actions/history'
import { saveOrderServicesFromDiagnostics } from '@/app/actions/orders'

// Импортируем изолированные модульные стили
import s from './CarHistoryView.module.css'

type HistoryData = Awaited<ReturnType<typeof getCarHistory>>

export default function CarHistoryView({ carId, carName, onBack }: { carId: string; carName: string; onBack: () => void }) {
  const [history, setHistory] = useState<HistoryData>([])
  const [loading, setLoading] = useState(true)
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null)
  const [selectedPriceIds, setSelectedPriceIds] = useState<string[]>([])
  // 2. Храним объект со всеми выбранными работами и их ЦЕНАМИ: { "priceListId": 25.00 }
  const [selectedServices, setSelectedServices] = useState<Record<string, number>>({})

  useEffect(() => {
    getCarHistory(carId).then((data) => setHistory(data)).finally(() => setLoading(false))
  }, [carId])

  const customerInfo = history?.[0]?.client

  // Функция переключения чекбокса
  const handleToggleCheck = (priceId: string, defaultPrice: number) => {
    setSelectedServices(prev => {
      const updated = { ...prev }
      if (priceId in updated) {
        delete updated[priceId] // Если уже был — убираем (снимаем галочку)
      } else {
        updated[priceId] = defaultPrice // Если не было — добавляем с дефолтной ценой
      }
      return updated
    })
  }

  // Функция изменения цены в инпуте менеджером на лету
  const handlePriceChange = (priceId: string, newPrice: number) => {
      setSelectedServices(prev => ({
        ...prev,
        [priceId]: newPrice
      }))
    }
    // Функция отправки обновленной сметы на сервер
    const handleSaveServices = async (orderId: string) => {
      // Трансформируем наш объект в массив объектов для Server Action
      const payload = Object.entries(selectedServices).map(([priceListId, customPrice]) => ({
        priceListId,
        price: customPrice
    }))

    // Передаем массив на бэкенд
    await saveOrderServicesFromDiagnostics({ orderId, services: payload })
    setEditingOrderId(null)
    
    // 1. Получаем обновленные сырые данные из базы
    const rawData = await getCarHistory(carId)
    
    // 2. ИСПРАВЛЕНИЕ ОШИБКИ: Сериализуем Decimal объекты в обычные строки/числа
    const serializedData = JSON.parse(JSON.stringify(rawData))
    
    // 3. Записываем чистые данные в состояние компонента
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
      
      {history.map((order) => {
        const redResults = order.diagnostics?.results.filter(r => r.status === 'RED') || []
        const yellowResults = order.diagnostics?.results.filter(r => r.status === 'YELLOW') || []
        const hasFaults = redResults.length > 0 || yellowResults.length > 0
        const isCurrentEditing = editingOrderId === order.id

        return (
          <div key={order.id} className={s.orderCard}>
            {/* Секция шапки конкретного заказ-наряда */}
            <div className={s.orderHeader}>
              <div>
                <strong className={s.orderTitle}>Заказ-наряд от {new Date(order.createdAt).toLocaleDateString()}</strong>
                <div className={s.orderSub}>
                  Пробег: <strong>{order.mileage} км</strong> • Статус: <span className={s.orderStatus}>{order.status}</span>
                </div>
              </div>
              
              <div className={s.actionsBlock}>
                <strong className={s.priceText}>{Number(order.totalPrice).toLocaleString()} €</strong>
                
                <div className={s.buttonsRow}>
                  {order.status === 'DIAGNOSTIC' && (
                    isCurrentEditing ? (
                      <button type="button" onClick={() => handleSaveServices(order.id)} className={s.saveBtn}>
                        💾 Сохранить перечень работ
                      </button>
                    ) : (
                      <button 
                        type="button" 
                        onClick={() => { 
                          setEditingOrderId(order.id)
                          
                          // ОЧЕНЬ ВАЖНО: При клике на "Редактировать" автоматически восстанавливаем галочки и цены из базы
                          const initialServices: Record<string, number> = {}
                          order.workItems.forEach((wi: any) => {
                            if (wi.priceListId) {
                              initialServices[wi.priceListId] = Number(wi.price)
                            }
                          })
                          setSelectedServices(initialServices)
                        }} 
                        className={s.editBtn}
                      >
                        ✏️ Редактировать перечень работ
                      </button>
                    )
                  )}

                  <a href={`/orders/${order.id}/print`} target="_blank" rel="noopener noreferrer" className={s.printBtn}>
                    🖨️ Печать
                  </a>
                </div>
              </div>
            </div>
            {/* БЛОК 1: РЕЗУЛЬТАТЫ ОСМОТРА ХОДОВОЙ */}
            <div className={s.sectionBlock}>
              <span className={s.sectionTitle}>📋 Результаты осмотра ходовой:</span>

              {!order.diagnostics || !hasFaults ? (
                <p className={s.noDataText}>Замечаний по осмотру не обнаружено (или осмотр не проводился)</p>
              ) : (
                <div className={s.defectBox}>
                  
                  {/* КАТЕГОРИЯ 1: ТРЕБУЕТ ЗАМЕНЫ (RED) */}
                  {redResults.length > 0 && (
                    <div className={s.groupRed}>
                      <div className={s.groupTitleRed}>🚨 Требует замены:</div>
                      <div className={s.groupItemsList}>
                        {redResults.map((res: any) => {
                          const availableServices = res.inspectionItem?.services || []
                          return (
                            <div key={res.id} className={s.itemRowRed}>
                              <div>
                                <strong className={s.itemText}>{res.inspectionItem.name}</strong>
                                {res.comment && <div className={s.itemComment}>💬 {res.comment}</div>}
                              </div>

                              {isCurrentEditing ? (
                                <div className={s.editServicesBoxRed}>
                                  {availableServices.length === 0 ? (
                                    <span className={s.noServicesText}>Нет привязанных работ</span>
                                  ) : (
                                    availableServices.map((service: any) => {
                                      const isChecked = service.id in selectedServices
                                      // Если галочка стоит — берем цену из стейта (которую крутит менеджер), если нет — дефолтную из прайса
                                      const currentPrice = isChecked ? selectedServices[service.id] : Number(service.price)

                                      return (
                                        <label key={service.id} className={s.checkboxLabel} style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '2px 0' }}>
                                          
                                          {/* Название услуги */}
                                          <span>{service.title}</span>
                                          
                                          {/* ИНПУТ РЕДАКТИРОВАНИЯ ЦЕНЫ: Доступен для ввода, только если стоит галочка */}
                                          <input
                                            type="number"
                                            value={currentPrice}
                                            disabled={!isChecked} // Если галочки нет, редактировать цену нельзя
                                            onChange={(e) => handlePriceChange(service.id, Number(e.target.value))}
                                            style={{
                                              width: '60px',
                                              padding: '2px 4px',
                                              fontSize: '12px',
                                              borderRadius: '4px',
                                              border: isChecked ? '1px solid #0070f3' : '1px solid #ccc',
                                              textAlign: 'right',
                                              background: isChecked ? '#fff' : '#f5f5f5'
                                            }}
                                          />
                                          <span style={{ fontSize: '12px', fontWeight: 'bold' }}>€</span>

                                          {/* Сам Чекбокс */}
                                          <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => handleToggleCheck(service.id, Number(service.price))}
                                            className={s.checkboxInput}
                                          />
                                        </label>
                                      )
                                    })

                                  )}
                                </div>
                              ) : (
                                <span style={{ background: '#fed7d7', color: '#e53e3e' }} className={s.badge}>Менять</span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* КАТЕГОРИЯ 2: РЕКОМЕНДОВАНО К ЗАМЕНЕ (YELLOW) */}
                  {yellowResults.length > 0 && (
                    <div className={s.groupYellow}>
                      <div className={s.groupTitleYellow}>⚠️ Рекомендовано к замене:</div>
                      <div className={s.groupItemsList}>
                        {yellowResults.map((res: any) => {
                          const availableServices = res.inspectionItem?.services || []
                          return (
                            <div key={res.id} className={s.itemRowYellow}>
                              <div>
                                <strong className={s.itemText}>{res.inspectionItem.name}</strong>
                                {res.comment && <div className={s.itemComment}>💬 {res.comment}</div>}
                              </div>

                              {isCurrentEditing ? (
                                <div className={s.editServicesBoxYellow}>
                                  {availableServices.length === 0 ? (
                                    <span className={s.noServicesText}>Нет привязанных работ</span>
                                  ) : (
                                    availableServices.map((service: any) => {
                                      const isChecked = service.id in selectedServices
                                      // Если галочка стоит — берем цену из стейта (которую крутит менеджер), если нет — дефолтную из прайса
                                      const currentPrice = isChecked ? selectedServices[service.id] : Number(service.price)

                                      return (
                                        <label key={service.id} className={s.checkboxLabel} style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '2px 0' }}>
                                          
                                          {/* Название услуги */}
                                          <span>{service.title}</span>
                                          
                                          {/* ИНПУТ РЕДАКТИРОВАНИЯ ЦЕНЫ: Доступен для ввода, только если стоит галочка */}
                                          <input
                                            type="number"
                                            value={currentPrice}
                                            disabled={!isChecked} // Если галочки нет, редактировать цену нельзя
                                            onChange={(e) => handlePriceChange(service.id, Number(e.target.value))}
                                            style={{
                                              width: '60px',
                                              padding: '2px 4px',
                                              fontSize: '12px',
                                              borderRadius: '4px',
                                              border: isChecked ? '1px solid #0070f3' : '1px solid #ccc',
                                              textAlign: 'right',
                                              background: isChecked ? '#fff' : '#f5f5f5'
                                            }}
                                          />
                                          <span style={{ fontSize: '12px', fontWeight: 'bold' }}>€</span>

                                          {/* Сам Чекбокс */}
                                          <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => handleToggleCheck(service.id, Number(service.price))}
                                            className={s.checkboxInput}
                                          />
                                        </label>
                                      )
                                    })

                                  )}
                                </div>
                              ) : (
                                <span style={{ background: '#feebc8', color: '#dd6b20' }} className={s.badge}>Внимание</span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* ТЕКСТОВЫЕ РЕКОМЕНДАЦИИ МАСТЕРА */}
                  {order.diagnostics.recommendations && order.diagnostics.recommendations.length > 0 && (
                    <div className={s.recommendationsBlock}>
                      <span className={s.recommendationsTitle}>📝 Общие рекомендации и заметки:</span>
                      <ul className={s.recommendationsList}>
                        {order.diagnostics.recommendations.map((rec: string, idx: number) => (
                          <li key={idx} className={s.recItem}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                </div>
              )}
            </div>

            {/* БЛОК 2: ВЫПОЛНЕННЫЕ РАБОТЫ И ЗАПЧАСТИ */}
            <div className={s.worksBlock}>
              <span className={s.worksTitle}>🔧 Выполненные работы и материалы:</span>

              {order.workItems.length === 0 ? (
                <p className={s.noDataText}>Нет данных по работам</p>
              ) : (
                <table className={s.table}>
                  <thead>
                    <tr className={s.thRow}>
                      <th style={{ padding: '6px 0' }}>Наименование</th>
                      <th className={s.thQty}>Кол-во</th>
                      <th className={s.thPrice}>Цена</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.workItems.map((item: any) => (
                      <tr key={item.id} className={s.tdRow}>
                        <td className={s.tdName}>{item.title}</td>
                        <td className={s.tdQty}>{item.quantity} шт</td>
                        <td className={s.tdPrice}>{Number(item.price).toLocaleString()} €</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

          </div>
        )
      })}
    </div>
  )
}
