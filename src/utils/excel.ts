import * as XLSX from 'xlsx';
import { Product } from '../types';
import { SECURITY_INFO } from './security';

export const exportInventoryToExcel = (products: Product[], exchangeRate: number, businessName = 'EG4 Lite Movil') => {
  const dateStr = new Date().toISOString().slice(0, 10);
  const rows = products.map((p, idx) => ({
    'N°': idx + 1,
    'Código': p.code || '',
    'Nombre del Producto': p.name || '',
    'Categoría': p.category || 'General',
    'Costo USD': Number(p.costUSD || 0),
    'Precio USD': Number(p.priceUSD || 0),
    'Precio Bs': Number(((p.priceUSD || 0) * exchangeRate).toFixed(2)),
    'Precio 2 USD': p.price2USD ? Number(p.price2USD) : '',
    'Tipo Precio 2': p.price2Name || '',
    'Stock Actual': Number(p.stock || 0),
    'Stock Mínimo': Number(p.minStock || 0),
    'Unidad': p.unit || 'UND',
    'Descripción': p.description || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 5 },
    { wch: 16 },
    { wch: 35 },
    { wch: 18 },
    { wch: 12 },
    { wch: 12 },
    { wch: 15 },
    { wch: 14 },
    { wch: 16 },
    { wch: 12 },
    { wch: 12 },
    { wch: 10 },
    { wch: 30 },
  ];

  const workbook = XLSX.utils.book_new();
  workbook.Props = {
    Title: `Inventario ${businessName}`,
    Author: `${SECURITY_INFO.author} (${SECURITY_INFO.email})`,
    Company: SECURITY_INFO.brand,
    Comments: `EG4 Lite Movil - ${SECURITY_INFO.legalCopyright}. Firma: ${SECURITY_INFO.watermarkSignature}`,
    CreatedDate: new Date(),
  };

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventario');
  XLSX.writeFile(workbook, `Inventario_${businessName.replace(/\s+/g, '_')}_${dateStr}.xlsx`);
};

export const downloadInventoryTemplate = () => {
  const sample = [
    {
      'Código': 'PROD-001',
      'Nombre del Producto': 'Arroz Blanco Tradicional 1Kg',
      'Categoría': 'Alimentos',
      'Costo USD': 1.00,
      'Precio USD': 1.35,
      'Stock Actual': 50,
      'Stock Mínimo': 10,
      'Unidad': 'UND',
      'Descripción': 'Paquete 1kg grano seleccionado',
    },
    {
      'Código': 'PROD-002',
      'Nombre del Producto': 'Harina de Maíz Precocida 1Kg',
      'Categoría': 'Alimentos',
      'Costo USD': 1.10,
      'Precio USD': 1.45,
      'Stock Actual': 120,
      'Stock Mínimo': 20,
      'Unidad': 'UND',
      'Descripción': 'Harina para arepas',
    },
    {
      'Código': 'PROD-003',
      'Nombre del Producto': 'Aceite Vegetal Comestible 1L',
      'Categoría': 'Aceites y Grasas',
      'Costo USD': 2.10,
      'Precio USD': 2.70,
      'Stock Actual': 35,
      'Stock Mínimo': 8,
      'Unidad': 'UND',
      'Descripción': 'Botella 1 Litro',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sample);
  worksheet['!cols'] = [
    { wch: 16 },
    { wch: 35 },
    { wch: 18 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 10 },
    { wch: 30 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla Inventario');
  XLSX.writeFile(workbook, 'Plantilla_Inventario_EG4_Lite_Movil.xlsx');
};

export interface ExcelImportResult {
  success: boolean;
  importedCount: number;
  createdCount: number;
  updatedCount: number;
  errors: string[];
  products: Product[];
}

export const importInventoryFromExcel = async (
  file: File,
  currentProducts: Product[],
  mode: 'merge' | 'replace' = 'merge'
): Promise<ExcelImportResult> => {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];

        if (!firstSheetName) {
          resolve({
            success: false,
            importedCount: 0,
            updatedCount: 0,
            createdCount: 0,
            errors: ['El archivo de Excel no contiene hojas de cálculo.'],
            products: currentProducts,
          });
          return;
        }

        const worksheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: '' });

        if (!rows || rows.length === 0) {
          resolve({
            success: false,
            importedCount: 0,
            updatedCount: 0,
            createdCount: 0,
            errors: ['La hoja de cálculo está vacía o no tiene filas de datos.'],
            products: currentProducts,
          });
          return;
        }

        const errors: string[] = [];
        const workingList = mode === 'replace' ? [] : [...currentProducts];
        let created = 0;
        let updated = 0;
        const now = new Date().toISOString();

        rows.forEach((row, idx) => {
          const rowNum = idx + 2;
          const getVal = (...keys: string[]) => {
            for (const k of keys) {
              const found = Object.keys(row).find((rk) => rk.trim().toLowerCase() === k.toLowerCase());
              if (found && row[found] !== undefined && row[found] !== '') {
                return row[found];
              }
            }
            return undefined;
          };

          const rawName = getVal('Nombre del Producto', 'Nombre', 'Producto', 'Description', 'Item', 'Descripcion');
          if (!rawName) {
            errors.push(`Fila ${rowNum}: Omitida porque no tiene nombre de producto.`);
            return;
          }

          const name = String(rawName).trim();
          const rawCode = getVal('Código', 'Codigo', 'Code', 'ID', 'Cod', 'Código de Barra', 'Codigo Barra', 'Barcode');
          const code = rawCode ? String(rawCode).trim() : `MOV-${Date.now().toString().slice(-4)}${idx}`;
          const category = String(getVal('Categoría', 'Categoria', 'Category', 'Rubro') || 'General').trim();

          const parseNum = (val: any, fallback = 0) => {
            if (val === null || val === undefined || val === '') return fallback;
            if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
            const clean = String(val).replace(/\$/g, '').replace(/Bs\.?/gi, '').replace(/\s+/g, '').trim();
            if (!clean) return fallback;
            const lastComma = clean.lastIndexOf(',');
            const lastDot = clean.lastIndexOf('.');
            let normalized = clean;
            if (lastComma > -1 && lastDot > -1) {
              normalized = lastComma > lastDot
                ? clean.replace(/\./g, '').replace(',', '.')
                : clean.replace(/,/g, '');
            } else if (lastComma > -1) {
              normalized = clean.replace(',', '.');
            }
            const parsed = parseFloat(normalized);
            return Number.isFinite(parsed) ? parsed : fallback;
          };

          const costUSD = parseNum(getVal('Costo USD', 'Costo', 'Cost', 'Precio Compra'), 0);
          const priceUSD = parseNum(getVal('Precio USD', 'Precio', 'Price', 'Precio Venta'), costUSD > 0 ? Number((costUSD * 1.3).toFixed(2)) : 1);
          const rawP2 = getVal('Precio 2 USD', 'Precio 2', 'Precio Mayor', 'Precio Mayorista', 'Price 2');
          const price2USD = rawP2 !== undefined && rawP2 !== '' ? parseNum(rawP2, 0) : undefined;
          const price2Name = String(getVal('Tipo Precio 2', 'Nombre Precio 2', 'Etiqueta Precio 2') || (price2USD ? 'Precio al Mayor' : '')).trim() || undefined;
          const stock = parseNum(getVal('Stock Actual', 'Stock', 'Existencia', 'Cantidad', 'Qty'), 0);
          const minStock = parseNum(getVal('Stock Mínimo', 'Stock Minimo', 'Minimo', 'Min Stock'), 5);
          const unit = String(getVal('Unidad', 'Unit', 'U.M.', 'Medida') || 'UND').trim();
          const description = String(getVal('Descripción', 'Descripcion', 'Detalle', 'Observacion') || '').trim();

          const existingIndex = workingList.findIndex(
            (p) => p.code.toLowerCase() === code.toLowerCase() || p.name.toLowerCase() === name.toLowerCase()
          );

          if (existingIndex >= 0) {
            const cur = workingList[existingIndex];
            workingList[existingIndex] = {
              ...cur,
              code: code || cur.code,
              name: name || cur.name,
              category: category || cur.category,
              costUSD: costUSD >= 0 ? costUSD : cur.costUSD,
              priceUSD: priceUSD > 0 ? priceUSD : cur.priceUSD,
              price2USD: price2USD && price2USD > 0 ? price2USD : cur.price2USD,
              price2Name: price2Name || cur.price2Name,
              stock: stock >= 0 ? stock : cur.stock,
              minStock: minStock >= 0 ? minStock : cur.minStock,
              unit: unit || cur.unit,
              description: description || cur.description,
              updatedAt: now,
            };
            updated++;
          } else {
            const newP: Product = {
              id: `prod_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              code,
              name,
              category,
              costUSD,
              priceUSD,
              price2USD: price2USD && price2USD > 0 ? price2USD : undefined,
              price2Name: price2USD && price2USD > 0 ? price2Name || 'Precio al Mayor' : undefined,
              stock,
              minStock,
              unit,
              description,
              createdAt: now,
              updatedAt: now,
            };
            workingList.push(newP);
            created++;
          }
        });

        resolve({
          success: true,
          importedCount: created + updated,
          createdCount: created,
          updatedCount: updated,
          errors,
          products: workingList,
        });
      } catch (err: any) {
        resolve({
          success: false,
          importedCount: 0,
          createdCount: 0,
          updatedCount: 0,
          errors: [`Error al procesar el archivo Excel: ${err?.message || 'Formato no soportado'}`],
          products: currentProducts,
        });
      }
    };

    reader.onerror = () => {
      resolve({
        success: false,
        importedCount: 0,
        createdCount: 0,
        updatedCount: 0,
        errors: ['Error de lectura del archivo en el dispositivo.'],
        products: currentProducts,
      });
    };

    reader.readAsArrayBuffer(file);
  });
};
