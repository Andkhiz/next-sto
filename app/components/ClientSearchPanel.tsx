'use client'

import React, { useState } from 'react'
import { Prisma } from '@prisma/client'
import CarHistoryView from './CarHistoryView'

// 1. Создаем точный тип для Клиента, включая его машины и данные этих машин
// Этот тип на 100% повторяет структуру запроса, который вы делаете в БД
type ClientWithCars = Prisma.ClientGetPayload<{
  include: {
    cars: {
      include: {
        car: true
      }
    }
  }
}>

// Описываем пропсы для панели, используя сгенерированный тип
interface ClientSearchPanelProps {
  clients: ClientWithCars[] // Массив клиентов со всеми связями
  inspectionItems: any[]     // Справочник узлов (можно тоже протипизировать как InspectionItem[])
  query: string
  DiagnosticModalButton: React.ComponentType<any>
}

const inputStyle: React.CSSProperties = {
  padding: '8px 12px',
  borderRadius: '4px',
  border: '1px solid #ccc',
  flex: 1
}

const btnStyle: React.CSSProperties = {
  color: '#fff',
  border: 'none',
  padding: '8px 16px',
  borderRadius: '4px',
  cursor: 'pointer',
  fontWeight: 'bold'
}

const thTdStyle: React.CSSProperties = {
  padding: '10px',
  borderBottom: '1px solid #eee',
  verticalAlign: 'top'
}

const btnHistoryStyle: React.CSSProperties = {
  backgroundColor: '#4a5568',
  color: '#fff',
  border: 'none',
  padding: '7px 12px',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '13px',
  fontWeight: '500',
  display: 'inline-flex',
  alignItems: 'center'
                          
}

export default function ClientSearchPanel({
  clients,
  inspectionItems,
  query,
  DiagnosticModalButton
}: ClientSearchPanelProps) {
  const [activeCarHistory, setActiveCarHistory] = useState<{ id: string; name: string } | null>(null)

  
  if (activeCarHistory) {
    return (
      <div style={{ flex: 1 }}>
        <CarHistoryView 
          carId={activeCarHistory.id} 
          carName={activeCarHistory.name} 
          onBack={() => setActiveCarHistory(null)} 
        />
      </div>
    )
  }

  return (
    <div style={{ flex: 1 }}>
      <h3 style={{ marginTop: 0, marginBottom: '16px' }}>🔍 Поиск и база клиентов</h3>
      
      <form method="GET" style={{ marginBottom: '16px', display: 'flex', gap: '8px' }}>
        <input type="hidden" name="tab" value="clients" />
        <input 
          type="text" 
          name="query" 
          defaultValue={query} 
          placeholder="Поиск по имени или телефону..." 
          style={inputStyle} 
        />
        <button type="submit" style={{ ...btnStyle, backgroundColor: '#333' }}>Найти</button>
      </form>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '12px' }}>
        <thead>
          <tr style={{ background: '#f0f0f0', textAlign: 'left' }}>
            <th style={thTdStyle}>Клиент</th>
            <th style={thTdStyle}>Автомобиль</th>
            <th style={thTdStyle}>Действия</th>
          </tr>
        </thead>
        <tbody>
          {/* Благодаря пропсам TypeScript теперь знает структуру client */}
          {clients.map((client) => (
            <tr key={client.id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={thTdStyle}>
                <strong>{client.name}</strong> <br />
                <span style={{ color: '#666', fontSize: '14px' }}>{client.phones.join(', ')}</span>
              </td>

              <td style={thTdStyle}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {/* Теперь TS автоматически знает точный тип carOwner и car внутри него */}
                  {client.cars.map((carOwner) => (
                    <div key={carOwner.car.id} style={{ fontSize: '14px', borderLeft: '3px solid #0070f3', paddingLeft: '8px' }}>
                      <strong>🚗 {carOwner.car.make} {carOwner.car.model} ({carOwner.car.year} г.)</strong>
                      <div style={{ color: '#666', fontSize: '12px', marginTop: '4px' }}>
                        Госномер: <span style={{ background: '#eee', padding: '1px 4px', borderRadius: '4px', fontWeight: 'bold', color: '#000' }}>{carOwner.car.licensePlate}</span>
                        {carOwner.car.fuelType && ` • Двигатель: ${
                          carOwner.car.fuelType === 'PETROL' ? 'Бензин' :
                          carOwner.car.fuelType === 'DIESEL' ? 'Дизель' :
                          carOwner.car.fuelType === 'HYBRID' ? 'Гибрид' : 'Электро'
                        }`}
                      </div>
                      {carOwner.car.vin && <div style={{ color: '#888', fontSize: '12px', fontFamily: 'monospace', marginTop: '2px' }}>VIN: {carOwner.car.vin}</div>}
                    </div>
                  ))}
                </div>
              </td>

              <td style={thTdStyle}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {client.cars.map((carOwner) => {
                    const carFullName = `${carOwner.car.make} ${carOwner.car.model}`
                    return (
                      <div key={carOwner.car.id} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <DiagnosticModalButton 
                          clientId={client.id} 
                          carId={carOwner.car.id} 
                          carName={carFullName} 
                          inspectionItems={inspectionItems} 
                        />
                        
                        <button
                          type="button"
                          onClick={() => setActiveCarHistory({ id: carOwner.car.id, name: carFullName })}
                          style={btnHistoryStyle}
                        >
                          📜 История
                        </button>
                      </div>
                    )
                  })}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
