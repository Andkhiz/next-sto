'use client';

import React from 'react';
import { deletePriceListItem } from '../actions/handbook-actions';

interface PriceItem {
  id: string;
  title: string;
  price: number | string;
}

interface Props {
  items: PriceItem[];
}

export default function PriceHandbookList({ items }: Props) {
  const handleDelete = async (id: string, title: string) => {
    if (confirm(`Вы уверены, что хотите удалить работу "${title}" из прайс-листа?`)) {
      await deletePriceListItem(id);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
      {items.length === 0 ? (
        <p style={{ color: '#999', fontSize: '14px', fontStyle: 'italic', padding: '10px', background: '#fff', border: '1px solid #eee', borderRadius: '4px' }}>
          Прайс-лист пока пуст. Добавьте первую работу слева.
        </p>
      ) : (
        items.map((item) => (
          <div
            key={item.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 16px',
              background: '#fff',
              border: '1px solid #eee',
              borderRadius: '6px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
            }}
          >
            {/* Название работы и цена */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '14px', fontWeight: '500' }}>💰 {item.title}</span>
              <span style={{ background: '#e6fffa', color: '#319795', padding: '2px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' }}>
                {Number(item.price).toFixed(2)} €
              </span>
            </div>

            {/* Кнопка удаления */}
            <button
              type="button"
              onClick={() => handleDelete(item.id, item.title)}
              style={{
                background: '#dc3545',
                color: '#fff',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                fontSize: '13px',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              Удалить
            </button>
          </div>
        ))
      )}
    </div>
  );
}
