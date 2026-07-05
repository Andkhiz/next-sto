'use client';

import { useState } from 'react';
import { createDiagnosticCard } from '../actions/actions';

// ИЗМЕНЕНО: Описываем структуру объекта узла из базы данных
interface InspectionItem {
  id: string;
  name: string;
}

// ИЗМЕНЕНО: Добавляем inspectionItems в пропсы компонента
interface Props {
  clientId: string;
  carId: string;
  carName: string;
  inspectionItems: InspectionItem[]; 
}

export default function DiagnosticModalButton({ clientId, carId, carName, inspectionItems }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  if (!isOpen) {
    return (
      <button onClick={() => setIsOpen(true)} style={{ background: '#22c55e', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}>
        🛠️ Осмотреть ходовую
      </button>
    );
  }

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
      {/* УВЕЛИЧЕНО: Изменили width на 700px, чтобы влезли текстовые поля */}
      <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', width: '700px', maxHeight: '90vh', overflowY: 'auto' }}>
        <h2 style={{ marginTop: 0 }}>📋 Осмотр ходовой: {carName}</h2>
        
        <form action={async (formData) => {
          await createDiagnosticCard(formData);
          setIsOpen(false);
        }}>
          {/* Скрытые ID для связи в базе данных */}
          <input type="hidden" name="clientId" value={clientId} />
          <input type="hidden" name="carId" value={carId} />

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Текущий пробег (км):</label>
            <input type="number" name="mileage" required style={{ padding: '8px', width: '100%', boxSizing: 'border-box' }} />
          </div>

          <h3 style={{ borderBottom: '1px solid #eee', paddingBottom: '6px' }}>Узлы ходовой части:</h3>
          
          {/* ИЗМЕНЕНО: Заменили старый массив на динамический цикл по inspectionItems */}
          {inspectionItems.map(item => (
            <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '1.2fr auto 1fr', gap: '12px', alignItems: 'center', marginBottom: '12px' }}>
              
              {/* Вывод названия узла из базы */}
              <span style={{ fontSize: '14px' }}>{item.name}</span>
              
              <div style={{ display: 'flex', gap: '6px' }}>
                    {/* ДОБАВЛЕНО: Статус "Пропуск" по умолчанию */}
                <label style={{ ...radioLabel, background: '#f3f4f6', color: '#4b5563' }}>
                  <input 
                    type="radio" 
                    name={`status_${item.id}`} 
                    value="SKIP" 
                    defaultChecked // Теперь этот флаг стоит здесь
                    style={{ marginRight: '4px' }} 
                  /> Пропуск
                </label>

                {/* ИЗМЕНЕНО: Текст "ОК" заменен на "Хорошо", убран defaultChecked */}
                <label style={{ ...radioLabel, background: '#dcfce7', color: '#166534' }}>
                  <input 
                    type="radio" 
                    name={`status_${item.id}`} 
                    value="GREEN" 
                    style={{ marginRight: '4px' }} 
                  /> Хорошо
                </label>

                <label style={{ ...radioLabel, background: '#fef9c3', color: '#854d0e' }}>
                  <input 
                    type="radio" 
                    name={`status_${item.id}`} 
                    value="YELLOW" 
                    style={{ marginRight: '4px' }} 
                  /> Внимание
                </label>

                <label style={{ ...radioLabel, background: '#fee2e2', color: '#991b1b' }}>
                  <input 
                    type="radio" 
                    name={`status_${item.id}`} 
                    value="RED" 
                    style={{ marginRight: '4px' }} 
                  /> Менять!
                </label>
              </div>


              {/* ДОБАВЛЕНО: Индивидуальное текстовое поле к каждому узлу */}
              <input 
                type="text" 
                name={`comment_${item.id}`} 
                placeholder="Заметка мастера по узлу..." 
                style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', fontSize: '13px' }} 
              />
            </div>
          ))}

          <div style={{ marginTop: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Рекомендации мастера (что именно менять):</label>
            <textarea name="recommendations" rows={3} placeholder="Например: Замена передней левой шаровой, износ сайлентблоков 80%..." style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'end', gap: '12px', marginTop: '20px' }}>
            <button type="button" onClick={() => setIsOpen(false)} style={{ padding: '8px 16px', background: '#ccc', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
              Отмена
            </button>
            <button type="submit" style={{ padding: '8px 16px', background: '#0070f3', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
              Сохранить карту
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const radioLabel = { display: 'flex', alignItems: 'center', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' as const };
