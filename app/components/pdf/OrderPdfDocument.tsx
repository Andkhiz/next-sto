import React from 'react'
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer'
import path from 'path'

const fontsDir = path.join(process.cwd(), 'public', 'fonts')

Font.register({
  family: 'Roboto',
  fonts: [
    { src: path.join(fontsDir, 'Roboto-Regular.ttf') },
    { src: path.join(fontsDir, 'Roboto-Italic.ttf'), fontStyle: 'italic' },
    { src: path.join(fontsDir, 'Roboto-Bold.ttf'), fontWeight: 'bold' }
  ]
})

const styles = StyleSheet.create({
  page: { padding: 30, fontFamily: 'Roboto', fontSize: 10, color: '#000', backgroundColor: '#fff' },
  
  // Сетка основной карточки/шапки
  headerTable: { display: 'flex', flexDirection: 'column', width: '100%', borderWidth: 1, borderColor: '#000', marginBottom: 15 },
  headerRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#000', minHeight: 25, alignItems: 'center' },
  headerCell: { flex: 1, padding: 4, borderRightWidth: 1, borderColor: '#000', height: '100%', justifyContent: 'center' },
  headerCellLast: { flex: 1, padding: 4, height: '100%', justifyContent: 'center' },
  titleText: { fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  labelText: { fontSize: 8, color: '#444', marginBottom: 2 },
  valueText: { fontSize: 10, fontWeight: 'bold' },

  // Заголовки разделов
  sectionTitle: { fontSize: 11, fontWeight: 'bold', backgroundColor: '#f0f0f0', padding: 4, borderWidth: 1, borderColor: '#000', marginTop: 10 },

  // Стили для таблиц
  table: { display: 'flex', flexDirection: 'column', width: '100%', borderWidth: 1, borderTopWidth: 0, borderColor: '#000', marginBottom: 10 },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#000', minHeight: 20, alignItems: 'center' },
  tableRowLast: { flexDirection: 'row', minHeight: 20, alignItems: 'center' },
  
  // Пропорции колонок: под сумму выделено 20% для формата 00000,00 €
  colName: { width: '50%', borderRightWidth: 1, borderColor: '#000', padding: 4 },
  colComment: { width: '30%', borderRightWidth: 1, borderColor: '#000', padding: 4 },
  colQty: { width: '8%', borderRightWidth: 1, borderColor: '#000', padding: 4, textAlign: 'center' },
  colPrice: { width: '12%', borderRightWidth: 1, borderColor: '#000', padding: 4, textAlign: 'right' },
  colSum: { width: '20%', padding: 4, textAlign: 'right' },

  noData: { padding: 6, fontSize: 10, fontStyle: 'italic', textAlign: 'center', borderWidth: 1, borderTopWidth: 0, borderColor: '#000' },
  
  // Подписи в подвале
  footer: { marginTop: 30, display: 'flex', flexDirection: 'row', justifyContent: 'space-between' },
  sigLine: { width: '45%', borderTopWidth: 1, borderColor: '#000', paddingTop: 5, textAlign: 'center', fontSize: 9 }
})

export function OrderPdfDocument({ order }: { order: any }) {
  // Фильтруем результаты осмотра ходовой части
  const redResults = order.diagnostics?.results.filter((r: any) => r.status === 'RED') || []
  const yellowResults = order.diagnostics?.results.filter((r: any) => r.status === 'YELLOW') || []
  const hasFaults = redResults.length > 0 || yellowResults.length > 0

  // Разделяем работы и материалы
  const services = order.workItems.filter((item: any) => item.isService === true)
  const materials = order.workItems.filter((item: any) => item.isService === false)

  const totalServicesSum = services.reduce((acc: number, item: any) => acc + (Number(item.price) * item.quantity), 0)
  const totalMaterialsSum = materials.reduce((acc: number, item: any) => acc + (Number(item.price) * item.quantity), 0)

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* Главный заголовок документа */}
        <Text style={styles.titleText}>Заказ-наряд: ЗН-{order.id.substring(0, 6).toUpperCase()}</Text>

        {/* Сетка Шапки */}
        <View style={styles.headerTable}>
          <View style={styles.headerRow}>
            <View style={styles.headerCell}>
              <Text style={styles.labelText}>Заказчик:</Text>
              <Text style={styles.valueText}>{order.client?.name || 'Не указан'}</Text>
            </View>
            <View style={styles.headerCellLast}>
              <Text style={styles.labelText}>Telephone:</Text>
              <Text style={styles.valueText}>{order.client?.phones?.join(', ') || '—'}</Text>
            </View>
          </View>
          <View style={styles.headerRow}>
            <View style={styles.headerCell}>
              <Text style={styles.labelText}>Автомобиль:</Text>
              <Text style={styles.valueText}>{order.car?.make} {order.car?.model} ({order.car?.year} г.)</Text>
            </View>
            <View style={styles.headerCell}>
              <Text style={styles.labelText}>Госномер:</Text>
              <Text style={styles.valueText}>{order.car?.licensePlate || '—'}</Text>
            </View>
            <View style={styles.headerCellLast}>
              <Text style={styles.labelText}>Пробег:</Text>
              <Text style={styles.valueText}>{order.mileage} км</Text>
            </View>
          </View>
        </View>

        {/* БЛОК 1. РЕЗУЛЬТАТЫ ДИАГНОСТИКИ */}
        <Text style={styles.sectionTitle}>1. РЕЗУЛЬТАТЫ ДИАГНОСТИКИ</Text>
        
        {!order.diagnostics || !hasFaults ? (
          <Text style={styles.noData}>Замечаний по осмотру ходовой части не обнаружено</Text>
        ) : (
          /* Возвращаем стандартный отступ снизу для таблицы, так как заметки теперь внутри неё */
          <View style={{ ...styles.table, marginBottom: 10 }}>
            
            {/* Подгруппа: Необходимо заменить */}
            {redResults.length > 0 && (
              <View style={{ display: 'flex', flexDirection: 'column' }}>
                <View style={styles.tableRow}>
                  <View style={{ padding: 4, width: '100%' }}>
                    <Text style={{ fontWeight: 'bold' }}>Необходимо заменить:</Text>
                  </View>
                </View>
                {redResults.map((res: any) => (
                  <View key={res.id} style={styles.tableRow}>
                    <View style={{ ...styles.colName, width: '100%', borderRightWidth: 0 }}><Text>{res.inspectionItem.name}</Text></View>
                  </View>
                ))}
              </View>
            )}

            {/* Подгруппа: Рекомендовано заменить */}
            {yellowResults.length > 0 && (
              <View style={{ display: 'flex', flexDirection: 'column' }}>
                {/* Убираем borderTopWidth, так как у нас каждая строчка map и так разделена линией */}
                <View style={styles.tableRow}>
                  <View style={{ padding: 4, width: '100%' }}>
                    <Text style={{ fontWeight: 'bold' }}>Рекомендовано заменить:</Text>
                  </View>
                </View>
                {yellowResults.map((res: any) => (
                  <View key={res.id} style={styles.tableRow}>
                    <View style={{ ...styles.colName, width: '100%', borderRightWidth: 0 }}><Text>{res.inspectionItem.name}</Text></View>
                  </View>
                ))}
              </View>
            )}

            {/* Заметки мастера — ТЕПЕРЬ СТРОГО ВНУТРИ ТАБЛИЦЫ */}
            {order.diagnostics?.recommendations && order.diagnostics.recommendations.length > 0 && (
              <View style={{ display: 'flex', flexDirection: 'column' }}>
                {order.diagnostics.recommendations.map((rec: string, idx: number) => {
                  const isLast = idx === order.diagnostics.recommendations.length - 1;
                  return (
                    /* Используем стиль styles.tableRow, чтобы получить такую же тонкую разделительную линию. 
                       У последней заметки убираем нижнюю рамку, чтобы она не дублировала рамку самой таблицы */
                    <View 
                      key={idx} 
                      style={{ 
                        ...styles.tableRow, 
                        borderBottomWidth: isLast ? 0 : 1, 
                        borderColor: '#000',
                        minHeight: 20,
                        alignItems: 'center'
                      }}
                    >
                      <View style={{ padding: 4, width: '100%' }}>
                        <Text>{rec}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

          </View>
        )}


        {/* БЛОК 2. ВЫПОЛНЕННЫЕ РАБОТЫ И УСЛУГИ */}
        <Text style={styles.sectionTitle}>2. ВЫПОЛНЕННЫЕ РАБОТЫ И УСЛУГИ</Text>
        {services.length === 0 ? (
          <Text style={styles.noData}>Работы по данному заказ-наряду не производились</Text>
        ) : (
          <View style={styles.table}>
            {services.map((item: any) => (
              <View key={item.id} style={styles.tableRow}>
                <View style={styles.colName}><Text>{item.title}</Text></View>
                <View style={styles.colComment}><Text>—</Text></View>
                <View style={styles.colQty}><Text>{item.quantity}</Text></View>
                <View style={styles.colPrice}><Text>{Number(item.price).toFixed(2)}</Text></View>
                <View style={styles.colSum}><Text>{(Number(item.price) * item.quantity).toFixed(2)} €</Text></View>
              </View>
            ))}
            <View style={{ ...styles.tableRowLast, backgroundColor: '#fafafa' }}>
              <View style={{ width: '80%', padding: 4, textAlign: 'right' }}><Text style={{ fontWeight: 'bold' }}>Итого по работам:</Text></View>
              <View style={styles.colSum}><Text style={{ fontWeight: 'bold' }}>{totalServicesSum.toFixed(2)} €</Text></View>
            </View>
          </View>
        )}

        {/* БЛОК 3. ЗАПАСНЫЕ ЧАСТИ И МАТЕРИАЛЫ */}
        <Text style={styles.sectionTitle}>3. ЗАПАСНЫЕ ЧАСТИ И МАТЕРИАЛЫ, ОПЛАЧИВАЕМЫЕ ЗАКАЗЧИКОМ</Text>
        {materials.length === 0 ? (
          <Text style={styles.noData}>Запасные части и расходные материалы не списывались</Text>
        ) : (
          <View style={styles.table}>
            {materials.map((item: any) => (
              <View key={item.id} style={styles.tableRow}>
                <View style={styles.colName}><Text>{item.title}</Text></View>
                <View style={styles.colComment}><Text>—</Text></View>
                <View style={styles.colQty}><Text>{item.quantity}</Text></View>
                <View style={styles.colPrice}><Text>{Number(item.price).toFixed(2)}</Text></View>
                <View style={styles.colSum}><Text>{(Number(item.price) * item.quantity).toFixed(2)} €</Text></View>
              </View>
            ))}
            <View style={{ ...styles.tableRowLast, backgroundColor: '#fafafa' }}>
              <View style={{ width: '80%', padding: 4, textAlign: 'right' }}><Text style={{ fontWeight: 'bold' }}>Итого по материалам:</Text></View>
              <View style={styles.colSum}><Text style={{ fontWeight: 'bold' }}>{totalMaterialsSum.toFixed(2)} €</Text></View>
            </View>
          </View>
        )}

        {/* ИТОГОВАЯ СУММА ЗАКАЗ-НАРЯДА */}
        <View style={{ marginTop: 10, padding: 6, borderWidth: 1, borderColor: '#000', display: 'flex', flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f0f0f0' }}>
          <Text style={{ fontWeight: 'bold', fontSize: 11 }}>ВСЕГО К ОПЛАТЕ (Работы + Материалы):</Text>
          <Text style={{ fontWeight: 'bold', fontSize: 11, color: '#0070f3' }}>{Number(order.totalPrice).toLocaleString()} €</Text>
        </View>

        {/* БЛОК ПОДПИСЕЙ СТОРОН */}
        <View style={styles.footer}>
          <View style={styles.sigLine}><Text>Исполнитель (мастер): _______________________</Text></View>
          <View style={styles.sigLine}><Text>Заказчик (клиент): _______________________</Text></View>
        </View>

      </Page>
    </Document>
  )
}
