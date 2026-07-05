'use client';

import styles from './InspectionHandbookList.module.css';

interface InspectionItemEditFormProps {
  editName: string;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function InspectionItemEditForm({
  editName,
  onChange,
  onSave,
  onCancel
}: InspectionItemEditFormProps) {
  return (
    <div className={styles.editForm}>
      <input 
        type="text" 
        value={editName} 
        onChange={(e) => onChange(e.target.value)} 
        className={styles.inlineInput}
      />
      <button 
        onClick={onSave} 
        className={`${styles.btn} ${styles.btnSave}`}
      >
        Сохранить
      </button>
      <button 
        onClick={onCancel} 
        className={`${styles.btn} ${styles.btnCancel}`}
      >
        Отмена
      </button>
    </div>
  );
}
