import { getClients, createClientWithCar, getInspectionItems, getAllPriceListItems } from './actions/actions';
import { createInspectionItem } from './actions/handbook-actions';
import DiagnosticModalButton from './components/DiagnosticModalButton';
import Link from 'next/link';
import InspectionHandbookList from './components/InspectionHandbookList'; // Импортируем новый список
import ClientSearchPanel from './components/ClientSearchPanel';
import AddPriceItemForm from './components/AddPriceItemForm';
import PriceHandbookList from './components/PriceHandbookList';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ query?: string; tab?: string }>;
}

export default async function ClientsPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const query = resolvedSearchParams.query || '';
  const currentTab = resolvedSearchParams.tab || 'clients'; // По умолчанию открыта первая вкладка
  
  const clients = await getClients(query);
  const inspectionItems = await getInspectionItems();
  const allPriceListItems = await getAllPriceListItems();

  return (
    <div style={{ padding: '24px', fontFamily: 'sans-serif', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '24px' }}>⚙️ СТО CRM — Панель Управления</h1>

      {/* Навигация по вкладкам */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '2px solid #eee', paddingBottom: '8px' }}>
        <Link 
          href="?tab=clients" 
          style={{ 
            ...tabStyle, 
            borderBottom: currentTab === 'clients' ? '3px solid #0070f3' : '3px solid transparent',
            fontWeight: currentTab === 'clients' ? 'bold' : 'normal',
            color: currentTab === 'clients' ? '#0070f3' : '#666'
          }}
        >
          👥 База клиентов
        </Link>
        <Link 
          href="?tab=calendar" 
          style={{ 
            ...tabStyle, 
            borderBottom: currentTab === 'calendar' ? '3px solid #0070f3' : '3px solid transparent',
            fontWeight: currentTab === 'calendar' ? 'bold' : 'normal',
            color: currentTab === 'calendar' ? '#0070f3' : '#666'
          }}
        >
          📅 Календарь записи
        </Link>
        <Link 
          href="?tab=handbook" 
          style={{ 
            ...tabStyle, 
            borderBottom: currentTab === 'handbook' ? '3px solid #0070f3' : '3px solid transparent',
            fontWeight: currentTab === 'handbook' ? 'bold' : 'normal',
            color: currentTab === 'handbook' ? '#0070f3' : '#666'
          }}
        >
          📖 Справочник ходовой
        </Link>
        <Link 
          href="?tab=services" 
          style={{ 
            ...tabStyle, 
            borderBottom: currentTab === 'services' ? '3px solid #0070f3' : '3px solid transparent',
            fontWeight: currentTab === 'services' ? 'bold' : 'normal',
            color: currentTab === 'services' ? '#0070f3' : '#666'
          }}
        >
          💼 Справочник работ
        </Link>
      </div>

      {/* ВКЛАДКА 1: БАЗА КЛИЕНТОВ */}
      {currentTab === 'clients' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }}>
          
          {/* Левая колонка: Форма регистрации */}
          <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', height: 'fit-content' }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px' }}>➕ Регистрация клиента и авто</h3>
            <form action={createClientWithCar} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input type="text" name="name" placeholder="ФИО Клиента" required style={inputStyle} />
              <input type="text" name="phone" placeholder="Номер телефона" required style={inputStyle} />
              <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '8px 0' }} />
              <input type="text" name="make" placeholder="Марка авто (например, Toyota)" required style={inputStyle} />
              <input type="text" name="model" placeholder="Модель (например, Camry)" required style={inputStyle} />
              <input type="number" name="year" placeholder="Год выпуска" required min="1900" max={new Date().getFullYear() + 1} style={inputStyle} />
              <input type="text" name="vin" placeholder="VIN-код (17 symbols)" style={inputStyle} />
              <select name="fuelType" required style={inputStyle} defaultValue="">
                <option value="" disabled style={{ color: '#999' }}>Выберите тип двигателя</option>
                <option value="PETROL">Бензин</option>
                <option value="DIESEL">Дизель</option>
                <option value="HYBRID">Гибрид</option>
                <option value="ELECTRIC">Электро</option>
              </select>
              <input type="text" name="licensePlate" placeholder="Госномер" required style={inputStyle} />
              <button type="submit" style={{ ...btnStyle, backgroundColor: '#0070f3' }}>Зарегистрировать</button>
            </form>
          </div>

          {/* Правая колонка: Вынесли в изолированный компонент */}
          <ClientSearchPanel 
            clients={JSON.parse(JSON.stringify(clients))} // Превращает Decimal объекты в обычные строки/числа
            inspectionItems={JSON.parse(JSON.stringify(inspectionItems)) as any} 
            query={query}
            DiagnosticModalButton={DiagnosticModalButton}
          />  
        </div>
      )}

      {/* ВКЛАДКА 2: КАЛЕНДАРЬ ЗАПИСИ (ПОКА ПУСТАЯ ЗАГЛУШКА) */}
      {currentTab === 'calendar' && (
        <div style={{ padding: '32px', background: '#f9f9f9', borderRadius: '8px', border: '1px solid #eee', textAlign: 'center' }}>
          <h3 style={{ marginTop: 0, marginBottom: '8px' }}>🗓️ Журнал планирования визитов</h3>
          <p style={{ color: '#666', margin: 0 }}>Раздел находится в разработке. Сюда мы вернемся позже.</p>
        </div>
      )}

      {/* Вкладка 3: НАПОЛНЕНИЕ СПРАВОЧНИКА */}
      {currentTab === 'handbook' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }}>
          
          {/* Левая колонка: Форма добавления (остается без изменений) */}
          <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', height: 'fit-content' }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px' }}>➕ Добавить узел в справочник</h3>
            <form action={createInspectionItem} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input type="text" name="name" placeholder="Название узла (н-р: Рулевая рейка)" required style={inputStyle} />
              <button type="submit" style={{ ...btnStyle, backgroundColor: '#22c55e' }}>Добавить узел</button>
            </form>
          </div>

          {/* Правая колонка: ЗАМЕНЕНО на новый динамический список по вашей просьбе */}
          <div>
            <h3 style={{ marginTop: 0, marginBottom: '16px' }}>📋 Текущие узлы в базе диагностики (списком)</h3>
            {inspectionItems.length === 0 ? (
              <div style={{ background: '#f9f9f9', padding: '16px', borderRadius: '8px', border: '1px solid #eee', color: '#999' }}>
                Справочник пока пуст
              </div>
            ) : (
              /* Вызываем наш интерактивный компонент */
              <InspectionHandbookList 
                items={JSON.parse(JSON.stringify(inspectionItems)) as any} 
                allPriceListItems={JSON.parse(JSON.stringify(allPriceListItems)) as any} 
              />
            )}
          </div>
        </div>
      )}

      {currentTab === 'services' && ( // Используйте ваше название вкладки для стейта переключения
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }}>
          
          {/* Левая колонка: Форма создания новой работы */}
          <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', height: 'fit-content' }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px' }}>➕ Добавить работу в прайс-лист</h3>
            
            {/* Вызываем созданную нами ранее форму добавления работы */}
            <AddPriceItemForm />
          </div>

          {/* Правая колонка: Список всех существующих работ из базы */}
          <div>
            <h3 style={{ marginTop: 0, marginBottom: '16px' }}>💳 Текущий прайс-лист услуг (списком)</h3>
            {allPriceListItems.length === 0 ? (
              <div style={{ background: '#f9f9f9', padding: '16px', borderRadius: '8px', border: '1px solid #eee', color: '#999' }}>
                Прайс-лист пока пуст. Создайте первую услугу в левой форме.
              </div>
            ) : (
              /* Вызываем наш новый чистый список работ */
              <PriceHandbookList items={JSON.parse(JSON.stringify(allPriceListItems)) as any} />
            )}
          </div>

        </div>
      )}

    </div>
  );
}


const inputStyle = { 
  padding: '8px 12px', 
  border: '1px solid #ccc', 
  borderRadius: '4px', 
  fontSize: '14px', 
  width: '100%', 
  boxSizing: 'border-box' as const 
};

const btnStyle = { 
  color: '#fff', 
  border: 'none', 
  padding: '10px 16px', 
  borderRadius: '4px', 
  cursor: 'pointer', 
  fontWeight: 'bold' as const 
 };

const thTdStyle = { 
  padding: '12px', 
  verticalAlign: 'top' as const,
  textAlign: 'left' as const 
};

const tabStyle = { padding: '8px 16px', textDecoration: 'none', fontSize: '16px', cursor: 'pointer', transition: 'all 0.2s' };
