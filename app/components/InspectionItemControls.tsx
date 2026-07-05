'use client';

import styles from './InspectionHandbookList.module.css';

interface InspectionItemControlsProps {
  index: number;
  totalItems: number;
  onMove: (direction: 'up' | 'down') => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function InspectionItemControls({
  index,
  totalItems,
  onMove,
  onEdit,
  onDelete
}: InspectionItemControlsProps) {
  return (
    <div className={styles.controls}>
      <button 
        onClick={() => onMove('up')} 
        disabled={index === 0}
        className={styles.btnArrow}
        title="Переместить выше"
      >
        ▲
      </button>
      <button 
        onClick={() => onMove('down')} 
        disabled={index === totalItems - 1}
        className={styles.btnArrow}
        title="Переместить ниже"
      >
        ▼
      </button>

      <hr className={styles.divider} />

      <button onClick={onEdit} className={`${styles.btn} ${styles.btnEdit}`}>
        Редактировать
      </button>
      <button onClick={onDelete} className={`${styles.btn} ${styles.btnDelete}`}>
        Удалить
      </button>
    </div>
  );
}
