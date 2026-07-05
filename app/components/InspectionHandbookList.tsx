'use client';

import { useState } from 'react';
import { deleteInspectionItem, updateInspectionItem, updateInspectionItemOrder } from '../actions/handbook-actions';
import { linkServiceToInspectionItem, unlinkServiceFromInspectionItem } from '../actions/handbook-actions'; // Импортируем новые экшены
import { InspectionItem } from '@/public/types/types';  
import { InspectionItemEditForm } from './InspectionItemEditForm'; 
import { InspectionItemControls } from './InspectionItemControls'; 
import styles from './InspectionHandbookList.module.css';

// Расширяем интерфейс пропсов, чтобы компонент принимал весь плоский прайс-лист для выпадающего меню Select
interface Props {
  items: (InspectionItem & { services?: any[] })[]; // Узлы диагностики со вложенными привязанными работами
  allPriceListItems: any[]; // Полный справочник PriceList для выбора работ
}

export default function InspectionHandbookList({ items, allPriceListItems }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  
  // Новые стейты для управления аккордеоном привязки работ
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [selectedPriceId, setSelectedPriceId] = useState<string>('');

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Вы уверены, что хотите удалить узел "${name}"?`)) {
      const result = await deleteInspectionItem(id);
      if (result && !result.success) {
        alert(result.message);
      }
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) return;
    await updateInspectionItem(id, editName.trim());
    setEditingId(null);
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === items.length - 1) return;

    const currentItem = items[index];
    const targetItem = direction === 'up' ? items[index - 1] : items[index + 1];

    const currentOrder = currentItem.sortOrder !== undefined ? currentItem.sortOrder : index;
    let targetOrder = targetItem.sortOrder !== undefined ? targetItem.sortOrder : (direction === 'up' ? index - 1 : index + 1);

    if (currentOrder === targetOrder) {
      targetOrder = direction === 'up' ? currentOrder - 1 : currentOrder + 1;
    }

    await updateInspectionItemOrder(currentItem.id, currentOrder, targetItem.id, targetOrder);
  };

  const handleAttachService = async (itemId: string) => {
    if (!selectedPriceId) return;
    await linkServiceToInspectionItem({ inspectionItemId: itemId, priceListId: selectedPriceId });
    setSelectedPriceId('');
  };

  const handleDetachService = async (priceListId: string) => {
    if (confirm('Отвязать эту работу от узла ходовой?')) {
      await unlinkServiceFromInspectionItem(priceListId);
    }
  };

  return (
    <div className={styles.container}>
      {items.map((item, index) => {
        const isPanelOpen = activeItemId === item.id;
        const linkedServices = item.services || [];

        return (
          /* Меняем структуру на flex-column, чтобы раскрывающаяся панель работ ложилась строго ПОД строку узла */
          <div key={item.id} className={styles.item} style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '4px' }}>
            
            {/* Верхняя контентная строка (узел + кнопки управления) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <div className={styles.textWrapper}>
                {editingId === item.id ? (
                  <InspectionItemEditForm 
                    editName={editName}
                    onChange={setEditName}
                    onSave={() => handleSaveEdit(item.id)}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <span className={styles.itemName}>🔧 {item.name}</span>
                )}
              </div>

              {editingId !== item.id && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {/* НАША НОВАЯ КНОПКА: Открывает подпанель привязки работ */}
                  <button
                    type="button"
                    onClick={() => setActiveItemId(isPanelOpen ? null : item.id)}
                    style={{
                      background: isPanelOpen ? '#4a5568' : '#718096',
                      color: '#fff',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '4px',
                      fontSize: '13px',
                      cursor: 'pointer',
                      fontWeight: 'bold'
                    }}
                  >
                    {isPanelOpen ? '✖ Закрыть' : `🛠 Работы (${linkedServices.length})`}
                  </button>

                  <InspectionItemControls 
                    index={index}
                    totalItems={items.length}
                    onMove={(direction) => handleMove(index, direction)}
                    onEdit={() => { setEditingId(item.id); setEditName(item.name); }}
                    onDelete={() => handleDelete(item.id, item.name)}
                  />
                </div>
              )}
            </div>
            {/* РАСКРЫВАЮЩАЯСЯ ПАНЕЛЬ ПРИВЯЗКИ РАБОТ ПРАЙС-ЛИСТА */}
            {isPanelOpen && (
              <div style={{
                marginTop: '8px',
                paddingTop: '10px',
                borderTop: '1px dashed #cbd5e0',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                width: '100%'
              }}>
                {/* Список уже привязанных к узлу работ (Теги) */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {linkedServices.length === 0 ? (
                    <span style={{ fontSize: '12px', color: '#999', fontStyle: 'italic' }}>
                      К этому узлу ходовой пока не привязано ни одной работы в прайсе
                    </span>
                  ) : (
                    linkedServices.map((service: any) => (
                      <div key={service.id} style={{
                        background: '#edf2f7',
                        border: '1px solid #cbd5e0',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <span>{service.title} (<strong>{Number(service.price)} €</strong>)</span>
                        <button
                          type="button"
                          onClick={() => handleDetachService(service.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#e53e3e',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            fontSize: '14px',
                            padding: '0 2px'
                          }}
                          title="Отвязать работу"
                        >
                          ×
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Форма добавления/привязки новой работы */}
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px', width: '100%' }}>
                  <select
                    value={selectedPriceId}
                    onChange={(e) => setSelectedPriceId(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      borderRadius: '4px',
                      border: '1px solid #ccc',
                      fontSize: '13px'
                    }}
                  >
                    <option value="">-- Выберите сопутствующую работу из прайс-листа --</option>
                    {allPriceListItems.map((priceItem: any) => {
                      // Скрываем из списка те работы, которые уже привязаны к данному узлу
                      const isAlreadyLinked = linkedServices.some((s: any) => s.id === priceItem.id);
                      if (isAlreadyLinked) return null;

                      return (
                        <option key={priceItem.id} value={priceItem.id}>
                          {priceItem.title} ({Number(priceItem.price)} €)
                        </option>
                      );
                    })}
                  </select>
                  
                  <button
                    type="button"
                    onClick={() => handleAttachService(item.id)}
                    disabled={!selectedPriceId}
                    style={{
                      background: selectedPriceId ? '#0070f3' : '#cbd5e0',
                      color: '#fff',
                      border: 'none',
                      padding: '6px 14px',
                      borderRadius: '4px',
                      fontSize: '13px',
                      cursor: selectedPriceId ? 'pointer' : 'not-allowed',
                      fontWeight: 'bold'
                    }}
                  >
                    Привязать работу
                  </button>
                </div>
              </div>
            )}

          </div>
        );
      })}
    </div>
  );
}
