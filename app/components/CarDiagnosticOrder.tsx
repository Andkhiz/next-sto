'use client'

import React, { useState } from 'react'

interface CustomItem {
  id: string;
  title: string;
  price: number;
  quantity: number;
}

interface CarDiagnosticOrderProps {
  order: any;
  isCurrentEditing: boolean;
  onStartEdit: (orderId: string, initialServices: Record<string, number>) => void;
  onSaveServices: (
    orderId: string, 
    payload: { priceListId: string; price: number }[], 
    customItems: Omit<CustomItem, 'id'>[]
  ) => Promise<void>;
  styles: any;
}

export default function CarDiagnosticOrder({ 
  order, 
  isCurrentEditing, 
  onStartEdit, 
  onSaveServices, 
  styles: s 
}: CarDiagnosticOrderProps) {
  
  const [selectedServices, setSelectedServices] = useState<Record<string, number>>({})
  const [customItems, setCustomItems] = useState<CustomItem[]>([])
  
  const [newTitle, setNewTitle] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const redResults = order.diagnostics?.results.filter((r: any) => r.status === 'RED') || []
  const yellowResults = order.diagnostics?.results.filter((r: any) => r.status === 'YELLOW') || []
  const hasFaults = redResults.length > 0 || yellowResults.length > 0

  // ИСПРАВЛЕНО: Корректно инициализируем редактор
  const handleActivateEdit = () => {
    const initialServices: Record<string, number> = {}
    const initialCustomItems: CustomItem[] = []

    order.workItems.forEach((wi: any) => {
      if (wi.priceListId) {
        initialServices[wi.priceListId] = Number(wi.price)
      } else {
        initialCustomItems.push({
          id: wi.id || `custom-${Date.now()}-${Math.random()}`,
          title: wi.title,
          price: Number(wi.price),
          quantity: wi.quantity || 1
        })
      }
    })

    setSelectedServices(initialServices)
    setCustomItems(initialCustomItems)
    onStartEdit(order.id, initialServices)
  }

  const handleToggleCheck = (priceId: string, defaultPrice: number) => {
    setSelectedServices(prev => {
      const updated = { ...prev }
      if (priceId in updated) {
        delete updated[priceId]
      } else {
        updated[priceId] = defaultPrice
      }
      return updated
    })
  }

  const handlePriceChange = (priceId: string, newPrice: number) => {
    setSelectedServices(prev => ({ ...prev, [priceId]: newPrice }))
  }

  const handleAddCustomItem = () => {
    if (!newTitle.trim()) return
    const priceNum = parseFloat(newPrice) || 0

    const newItem: CustomItem = {
      id: `custom-${Date.now()}-${Math.random()}`, // Уникальный ключ
      title: newTitle,
      price: priceNum,
      quantity: 1
    }

    setCustomItems(prev => [...prev, newItem])
    setNewTitle('')
    setNewPrice('')
  }

  // Функция удаления кастомной позиции из локального списка по ID
  const handleRemoveCustomItem = (id: string) => {
    setCustomItems(prev => prev.filter(item => item.id !== id))
  }

  const handleLocalSave = async () => {
    setIsSaving(true)
    const payload = Object.entries(selectedServices).map(([priceListId, customPrice]) => ({
      priceListId,
      price: customPrice
    }))
    
    const customPayload = customItems.map(item => ({
      title: item.title,
      price: item.price,
      quantity: item.quantity
    }))

    await onSaveServices(order.id, payload, customPayload)
    setIsSaving(false)
  }

  // === РАСЧЕТ СУММЫ НА ЛЕТУ ===
  const nonEditableTotal = order.workItems
    .filter((item: any) => !item.priceListId)
    .reduce((sum: number, item: any) => sum + Number(item.price) * (item.quantity || 1), 0)

  const currentEditingTotal = isCurrentEditing
    ? Object.values(selectedServices).reduce((sum: number, price) => sum + price, 0)
    : order.workItems
        .filter((item: any) => item.priceListId)
        .reduce((sum: number, item: any) => sum + Number(item.price) * (item.quantity || 1), 0)

  const customItemsTotal = isCurrentEditing
    ? customItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    : 0

  const displayTotalPrice = isCurrentEditing 
    ? Object.values(selectedServices).reduce((sum, p) => sum + p, 0) + customItemsTotal
    : Number(order.totalPrice)

  const defectCategories = [
    { 
      results: redResults, 
      groupClass: s.groupRed, 
      titleClass: s.groupTitleRed, 
      rowClass: s.itemRowRed, 
      boxClass: s.editServicesBoxRed,
      title: '🚨 Требует замены:', 
      badgeClass: s.badgeRed, 
      badgeText: 'Менять' 
    },
    { 
      results: yellowResults, 
      groupClass: s.groupYellow, 
      titleClass: s.groupTitleYellow, 
      rowClass: s.itemRowYellow, 
      boxClass: s.editServicesBoxYellow,
      title: '⚠️ Рекомендовано к замене:', 
      badgeClass: s.badgeYellow, 
      badgeText: 'Внимание' 
    }
  ]
  // ИСПРАВЛЕНО: Полное разделение списков при редактировании и просмотре
  const displayWorkItems = isCurrentEditing
    ? [
        // 1. Позиции из прайс-листа по активным галочкам
        ...Object.entries(selectedServices).map(([priceListId, price]) => {
          let title = 'Работа из прайс-листа'
          order.diagnostics?.results.forEach((res: any) => {
            const found = res.inspectionItem?.services?.find((s: any) => s.id === priceListId)
            if (found) title = found.title
          })
          return { id: `price-${priceListId}`, title, quantity: 1, price, isCustom: false }
        }),
        // 2. Все кастомные позиции (и старые из базы, и новые только что введенные)
        ...customItems.map(item => ({ ...item, isCustom: true }))
      ]
    : order.workItems.map((item: any) => ({
        id: item.id,
        title: item.title,
        quantity: item.quantity,
        price: Number(item.price),
        isCustom: !item.priceListId
      }))

  return (
    <div className={s.orderCard}>
      {/* Секция шапки конкретного заказ-наряда */}
      <div className={s.orderHeader}>
        <div>
          <strong className={s.orderTitle}>Заказ-наряд от {new Date(order.createdAt).toLocaleDateString()}</strong>
          <div className={s.orderSub}>
            Пробег: <strong>{order.mileage} км</strong> • Статус: <span className={s.orderStatus}>{order.status}</span>
          </div>
        </div>
        
        <div className={s.actionsBlock}>
          <strong className={s.priceText}>{displayTotalPrice.toLocaleString()} €</strong>
          
          <div className={s.buttonsRow}>
            {order.status === 'DIAGNOSTIC' && (
              isCurrentEditing ? (
                <button type="button" onClick={handleLocalSave} disabled={isSaving} className={s.saveBtn}>
                  {isSaving ? '⏳ Сохранение...' : '💾 Сохранить перечень работ'}
                </button>
              ) : (
                <button type="button" onClick={handleActivateEdit} className={s.editBtn}>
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
            {defectCategories.map((cat, cIdx) => cat.results.length > 0 && (
              <div key={cIdx} className={cat.groupClass}>
                <div className={cat.titleClass}>{cat.title}</div>
                <div className={s.groupItemsList}>
                  {cat.results.map((res: any) => {
                    const availableServices = res.inspectionItem?.services || [];
                    return (
                      <div key={res.id} className={cat.rowClass}>
                        <div>
                          <strong className={s.itemText}>{res.inspectionItem.name}</strong>
                          {res.comment && <div className={s.itemComment}>💬 {res.comment}</div>}
                        </div>

                        {isCurrentEditing ? (
                          <div className={cat.boxClass}>
                            {availableServices.length === 0 ? (
                              <span className={s.noServicesText}>Нет привязанных работ</span>
                            ) : (
                              availableServices.map((service: any) => {
                                const isChecked = service.id in selectedServices;
                                const currentPrice = isChecked ? selectedServices[service.id] : Number(service.price);

                                return (
                                  <label key={service.id} className={s.checkboxLabel}>
                                    <span>{service.title}</span>
                                    <input
                                      type="number"
                                      value={currentPrice}
                                      onChange={(e) => handlePriceChange(service.id, parseFloat(e.target.value) || 0)}
                                      className={`${s.priceInput} ${isChecked ? s.priceInputChecked : s.priceInputDisabled}`}
                                    />
                                    <span className={s.currencySign}>€</span>
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => handleToggleCheck(service.id, Number(service.price))}
                                      className={s.checkboxInput}
                                    />
                                  </label>
                                );
                              })
                            )}
                          </div>
                        ) : (
                          <span className={`${s.badge} ${cat.badgeClass}`}>{cat.badgeText}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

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

        {isCurrentEditing && (
          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '10px', background: '#f8f9fa', borderRadius: '6px', border: '1px dashed #ced4da' }}>
            <input
              type="text"
              placeholder="Наименование (например: Подушка двигателя передняя)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              style={{ flex: 1, padding: '6px 10px', borderRadius: '4px', border: '1px solid #ced4da' }}
            />
            <input
              type="number"
              placeholder="Цена"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              style={{ width: '100px', padding: '6px 10px', borderRadius: '4px', border: '1px solid #ced4da', textAlign: 'center' }}
            />
            <button
              type="button"
              onClick={handleAddCustomItem}
              style={{ padding: '6px 15px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              ➕ Добавить
            </button>
          </div>
        )}

        {displayWorkItems.length === 0 ? (
          <p className={s.noDataText}>Нет данных по работам</p>
        ) : (
          <table className={s.table}>
            <thead>
              <tr className={s.thRow}>
                <th className={s.thName}>Наименование</th>
                <th className={s.thQty}>Кол-во</th>
                <th className={s.thPrice}>Цена</th>
              </tr>
            </thead>
            <tbody>
              {displayWorkItems.map((item: any) => (
                <tr key={item.id} className={s.tdRow}>
                  <td className={s.tdName}>
                    {item.title}
                    {/* ИСПРАВЛЕНО: Крестик рендерится строго по флагу item.isCustom */}
                    {isCurrentEditing && item.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomItem(item.id)}
                        style={{ 
                          marginLeft: '10px', 
                          background: 'none', 
                          border: 'none', 
                          color: '#dc3545', 
                          cursor: 'pointer', 
                          fontSize: '12px',
                          padding: '2px 5px'
                        }}
                        title="Удалить ручную позицию"
                      >
                        ❌
                      </button>
                    )}
                  </td>
                  <td className={s.tdQty}>{item.quantity} шт</td>
                  <td className={s.tdPrice}>{Number(item.price).toLocaleString()} €</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
