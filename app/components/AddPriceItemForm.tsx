'use client';

import React, { useState } from 'react';
import { createPriceListItem } from '../actions/handbook-actions';
import s from './AddPriceItemForm.module.css';

export default function AddPriceItemForm() {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !price) return;

    setLoading(true);
    const result = await createPriceListItem(title, Number(price));
    setLoading(false);

    if (result && !result.success) {
      alert(result.message);
    } else {
      // Очищаем форму для ввода следующей работы
      setTitle('');
      setPrice('');
    }
  };

  return (
    <div className={s.card}>
      <h4 className={s.title}>➕ Добавить работу в прайс-лист</h4>
      
      <form onSubmit={handleSubmit} className={s.form}>
        <input
          type="text"
          placeholder="Название работы (н-р: Замена тормозных колодок)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={s.input}
          required
        />
        
        <input
          type="number"
          step="0.01"
          placeholder="Стоимость работы, €"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className={s.input}
          required
        />
        
        <button 
          type="submit" 
          disabled={loading || !title.trim() || !price} 
          className={s.submitBtn}
        >
          {loading ? 'Сохранение...' : 'Добавить работу в прайс'}
        </button>
      </form>
    </div>
  );
}
