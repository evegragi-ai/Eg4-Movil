import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  KeyRound,
  Check,
  Edit2,
  Trash2,
  X,
  Lock,
  Eye,
  EyeOff,
  ShoppingBag,
  Package,
  DollarSign,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Cashier, CashierPermissions } from '../../types';

const DEFAULT_CASHIER_PERMISSIONS: CashierPermissions = {
  canMakeSales: true,
  canGiveDiscounts: false,
  canEditPrices: false,
  canViewCosts: false,
  canViewReports: false,
  canManageProducts: true,
  canCreateProducts: false,
  canEditProducts: false,
  canDeleteProducts: false,
  canAdjustStock: false,
  canViewInventoryValuation: false,
  canManageCustomers: true,
  canManageCredits: true,
  canCloseShift: true,
  canAccessSettings: false,
};

const DEFAULT_SUPERVISOR_PERMISSIONS: CashierPermissions = {
  canMakeSales: true,
  canGiveDiscounts: true,
  canEditPrices: true,
  canViewCosts: true,
  canViewReports: true,
  canManageProducts: true,
  canCreateProducts: true,
  canEditProducts: true,
  canDeleteProducts: false,
  canAdjustStock: true,
  canViewInventoryValuation: true,
  canManageCustomers: true,
  canManageCredits: true,
  canCloseShift: true,
  canAccessSettings: false,
};

const DEFAULT_ADMIN_PERMISSIONS: CashierPermissions = {
  canMakeSales: true,
  canGiveDiscounts: true,
  canEditPrices: true,
  canViewCosts: true,
  canViewReports: true,
  canManageProducts: true,
  canCreateProducts: true,
  canEditProducts: true,
  canDeleteProducts: true,
  canAdjustStock: true,
  canViewInventoryValuation: true,
  canManageCustomers: true,
  canManageCredits: true,
  canCloseShift: true,
  canAccessSettings: true,
};

export const CashierManagerSection: React.FC = () => {
  const { cashiers, addCashier, updateCashier, deleteCashier, currentCashier, switchCashier } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCashier, setEditingCashier] = useState<Cashier | null>(null);
  const [showPin, setShowPin] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState<'admin' | 'supervisor' | 'cajero'>('cajero');
  const [active, setActive] = useState(true);
  const [permissions, setPermissions] = useState<CashierPermissions>(DEFAULT_CASHIER_PERMISSIONS);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const showToast = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  const openNewModal = () => {
    setEditingCashier(null);
    setName('');
    setUsername(`cajero${cashiers.length + 1}`);
    setPin('0000');
    setRole('cajero');
    setActive(true);
    setPermissions({ ...DEFAULT_CASHIER_PERMISSIONS });
    setShowPin(false);
    setIsModalOpen(true);
  };

  const openEditModal = (c: Cashier) => {
    setEditingCashier(c);
    setName(c.name);
    setUsername(c.username);
    setPin(c.pin || '1234');
    setRole(c.role);
    setActive(c.active);
    setPermissions({
      ...DEFAULT_CASHIER_PERMISSIONS,
      ...c.permissions,
    });
    setShowPin(false);
    setIsModalOpen(true);
  };

  const applyPreset = (presetRole: 'admin' | 'supervisor' | 'cajero') => {
    setRole(presetRole);
    if (presetRole === 'admin') {
      setPermissions({ ...DEFAULT_ADMIN_PERMISSIONS });
    } else if (presetRole === 'supervisor') {
      setPermissions({ ...DEFAULT_SUPERVISOR_PERMISSIONS });
    } else {
      setPermissions({ ...DEFAULT_CASHIER_PERMISSIONS });
    }
  };

  const togglePermission = (key: keyof CashierPermissions) => {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingCashier) {
      updateCashier(editingCashier.id, {
        name: name.trim(),
        username: username.trim() || 'cajero',
        pin: pin.trim() || '0000',
        role,
        active,
        permissions,
      });
      showToast(`Permisos de "${name}" actualizados correctamente`);
    } else {
      addCashier({
        name: name.trim(),
        username: username.trim() || `cajero${cashiers.length + 1}`,
        pin: pin.trim() || '0000',
        role,
        active,
        permissions,
      });
      showToast(`Cajero "${name}" creado con éxito`);
    }

    setIsModalOpen(false);
  };

  const handleDelete = (id: string, cashierName: string) => {
    if (cashiers.length <= 1) {
      showToast('Debe existir al menos un usuario/cajero registrado en el sistema.', 'err');
      return;
    }
    const ok = deleteCashier(id);
    setConfirmDeleteId(null);
    if (ok) {
      showToast(`Cajero "${cashierName}" eliminado.`);
    } else {
      showToast('No se puede eliminar al único administrador del sistema.', 'err');
    }
  };

  const countActivePermissions = (p: CashierPermissions) => {
    return Object.values(p || {}).filter(Boolean).length;
  };

  return (
    <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs text-xs">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1e5aa0] text-white flex items-center justify-center shadow-xs shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <span>Usuarios, Cajeros y Control de Funciones</span>
              <span className="text-[10px] bg-blue-100 text-[#1e5aa0] font-black px-2 py-0.5 rounded-full border border-blue-200">
                {cashiers.length} Registrados
              </span>
            </h3>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Defina qué cajero o supervisor puede emitir ventas, editar precios, dar descuentos, ver ganancias o cerrar caja
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="px-3.5 py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Nuevo Cajero</span>
        </button>
      </div>

      {toastMessage && (
        <div
          className={`p-2.5 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs animate-in fade-in ${
            toastMessage.type === 'err' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Cashiers List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {cashiers.map((c) => {
          const isCurrent = c.id === currentCashier.id;
          const activePermsCount = countActivePermissions(c.permissions);

          const roleColors = {
            admin: 'bg-purple-100 text-purple-900 border-purple-200',
            supervisor: 'bg-amber-100 text-amber-900 border-amber-200',
            cajero: 'bg-teal-100 text-teal-900 border-teal-200',
          };

          return (
            <div
              key={c.id}
              className={`p-3.5 rounded-2xl border transition space-y-3 ${
                isCurrent
                  ? 'border-[#02998a] bg-teal-50/30 ring-2 ring-[#02998a]/20'
                  : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50'
              }`}
            >
              {/* Top row */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-2xs ${
                      c.role === 'admin'
                        ? 'bg-purple-700 text-white'
                        : c.role === 'supervisor'
                        ? 'bg-amber-600 text-white'
                        : 'bg-[#02998a] text-white'
                    }`}
                  >
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">{c.name}</h4>
                      {isCurrent && (
                        <span className="text-[9px] bg-emerald-600 text-white font-black px-1.5 py-0.2 rounded-md">
                          ACTIVO AHORA
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                      <span>@{c.username}</span>
                      <span>•</span>
                      <span className="font-mono text-slate-700 font-bold">PIN: ••••</span>
                    </div>
                  </div>
                </div>

                <span
                  className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border shrink-0 ${
                    roleColors[c.role] || roleColors.cajero
                  }`}
                >
                  {c.role === 'admin' ? 'Administrador' : c.role === 'supervisor' ? 'Supervisor' : 'Cajero'}
                </span>
              </div>

              {/* Status and permissions summary */}
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/80">
                <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                  <Shield className="w-3.5 h-3.5 text-[#1e5aa0]" />
                  <span>
                    <strong>{activePermsCount}</strong> de 15 funciones activas
                  </span>
                </div>

                <span
                  className={`text-[10px] font-bold ${
                    c.active ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {c.active ? '● Cuenta Habilitada' : '○ Desactivado'}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => openEditModal(c)}
                  className="flex-1 py-1.5 px-2 bg-white hover:bg-blue-50/70 border border-slate-300 hover:border-[#1e5aa0] text-[#1e5aa0] rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 shadow-2xs cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Configurar Funciones</span>
                </button>

                {!isCurrent && (
                  <button
                    type="button"
                    onClick={() => switchCashier(c.id)}
                    className="py-1.5 px-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs transition active:scale-95 cursor-pointer"
                    title="Usar este cajero en ventas"
                  >
                    Usar
                  </button>
                )}

                {cashiers.length > 1 && (confirmDeleteId === c.id ? (
                  <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id, c.name)}
                      className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold"
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-0.5 bg-white border border-slate-300 text-slate-700 rounded text-[10px] font-bold"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(c.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                    title="Eliminar usuario"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Permissions Editor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 bg-[#1e5aa0] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-white shrink-0">
                  <Shield className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base leading-tight">
                    {editingCashier ? `Configurar: ${editingCashier.name}` : 'Crear Nuevo Cajero'}
                  </h3>
                  <p className="text-[11px] text-blue-200 font-medium">
                    Asigne el rol y seleccione individualmente las funciones permitidas
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body with scroll */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Basic credentials */}
              <div className="space-y-3 pb-3 border-b border-slate-200">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#1e5aa0]" />
                  <span>Datos de Acceso y Credenciales</span>
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre Completo *:</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. Juan Pérez"
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#02998a]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre de Usuario / Alias:</label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Ej. cajero1"
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-[#02998a]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">PIN de Seguridad (4 dígitos):</label>
                    <div className="relative">
                      <input
                        type={showPin ? 'text' : 'password'}
                        maxLength={8}
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="1234"
                        className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold tracking-widest text-slate-900 outline-none focus:border-[#02998a]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin(!showPin)}
                        className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Estado de la Cuenta:</label>
                    <select
                      value={active ? 'true' : 'false'}
                      onChange={(e) => setActive(e.target.value === 'true')}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none"
                    >
                      <option value="true">Activa / Habilitada para operar</option>
                      <option value="false">Desactivada / Acceso bloqueado</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Role Presets */}
              <div className="space-y-2 pb-3 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Nivel de Rol y Plantilla Rápida</span>
                  </span>
                  <span className="text-[10px] text-slate-400">Toque un preset para cargar permisos</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => applyPreset('cajero')}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      role === 'cajero'
                        ? 'bg-teal-50 border-[#02998a] ring-1 ring-[#02998a]'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-bold text-xs text-teal-800">Cajero</div>
                    <div className="text-[10px] text-slate-500">Operaciones de venta estándar</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPreset('supervisor')}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      role === 'supervisor'
                        ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-500'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-bold text-xs text-amber-800">Supervisor</div>
                    <div className="text-[10px] text-slate-500">Descuentos, P&L y precios</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPreset('admin')}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      role === 'admin'
                        ? 'bg-purple-50 border-purple-500 ring-1 ring-purple-500'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-bold text-xs text-purple-800">Admin</div>
                    <div className="text-[10px] text-slate-500">Acceso total a todo el sistema</div>
                  </button>
                </div>
              </div>

              {/* Detailed Function & Permission Toggles */}
              <div className="space-y-3">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#1e5aa0]" />
                  <span>Matriz Detallada de Funciones Permitidas</span>
                </span>

                {/* Section 1: Sales & POS */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="font-bold text-xs text-[#1e5aa0] flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Punto de Venta y Cobranza (POS)</span>
                  </div>

                  <div className="space-y-1.5">
                    {[
                      {
                        key: 'canMakeSales',
                        title: 'Cobrar y Emitir Ventas',
                        desc: 'Permite registrar transacciones en efectivo, pago móvil, zelle y tarjetas.',
                      },
                      {
                        key: 'canEditPrices',
                        title: 'Modificar Precios al Vender',
                        desc: 'Permite cambiar el precio del producto directamente en la caja móvil.',
                      },
                      {
                        key: 'canGiveDiscounts',
                        title: 'Aplicar Descuentos en Venta',
                        desc: 'Permite aplicar porcentaje o monto de rebaja a la cuenta del cliente.',
                      },
                      {
                        key: 'canCloseShift',
                        title: 'Arqueo y Cierre de Caja (Cortes X / Z)',
                        desc: 'Permite declarar dinero contado en gaveta y cerrar el turno.',
                      },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="flex items-start gap-2.5 p-2 bg-white rounded-lg border border-slate-200 hover:border-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={!!permissions[item.key as keyof CashierPermissions]}
                          onChange={() => togglePermission(item.key as keyof CashierPermissions)}
                          className="mt-0.5 rounded text-[#02998a] focus:ring-0"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-xs text-slate-800 block">{item.title}</span>
                          <span className="text-[10px] text-slate-500 block leading-tight">{item.desc}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Section 2: Inventory */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="font-bold text-xs text-[#1e5aa0] flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" />
                    <span>Catálogo de Inventario y Mercancía</span>
                  </div>

                  <div className="space-y-1.5">
                    {[
                      {
                        key: 'canManageProducts',
                        title: 'Consultar Inventario y Existencias',
                        desc: 'Ver listado de productos, cantidades y precios en divisas.',
                      },
                      {
                        key: 'canCreateProducts',
                        title: 'Crear Nuevos Productos',
                        desc: 'Permite registrar nuevos artículos al catálogo comercial.',
                      },
                      {
                        key: 'canEditProducts',
                        title: 'Editar Productos y Precios',
                        desc: 'Modificar descripciones, códigos de barra y márgenes de ganancia.',
                      },
                      {
                        key: 'canDeleteProducts',
                        title: 'Eliminar Productos del Catálogo',
                        desc: 'Borrar artículos permanentemente de la base de datos.',
                      },
                      {
                        key: 'canAdjustStock',
                        title: 'Ajustes de Existencias y Mermas',
                        desc: 'Cargar diferencias de inventario, productos vencidos o dañados.',
                      },
                      {
                        key: 'canViewCosts',
                        title: 'Ver Costos de Compra',
                        desc: 'Muestra a cuánto se compró cada artículo a los proveedores.',
                      },
                      {
                        key: 'canViewInventoryValuation',
                        title: 'Ver Valorización Total del Stock',
                        desc: 'Muestra el capital total invertido en mercancía ($ y Bs).',
                      },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="flex items-start gap-2.5 p-2 bg-white rounded-lg border border-slate-200 hover:border-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={!!permissions[item.key as keyof CashierPermissions]}
                          onChange={() => togglePermission(item.key as keyof CashierPermissions)}
                          className="mt-0.5 rounded text-[#02998a] focus:ring-0"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-xs text-slate-800 block">{item.title}</span>
                          <span className="text-[10px] text-slate-500 block leading-tight">{item.desc}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Section 3: Finances, Reports & Settings */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="font-bold text-xs text-[#1e5aa0] flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>Clientes, Ganancias y Sistema</span>
                  </div>

                  <div className="space-y-1.5">
                    {[
                      {
                        key: 'canManageCustomers',
                        title: 'Gestionar Clientes y Cuentas por Cobrar',
                        desc: 'Crear clientes, asignar límites de crédito y registrar abonos.',
                      },
                      {
                        key: 'canManageCredits',
                        title: 'Autorizar Ventas a Crédito',
                        desc: 'Permite entregar mercancía fiada con saldo pendiente.',
                      },
                      {
                        key: 'canViewReports',
                        title: 'Informes Gerenciales (P&L y Ganancias Netas)',
                        desc: 'Consultar margen de rendimiento, ventas netas y balance de negocio.',
                      },
                      {
                        key: 'canAccessSettings',
                        title: 'Módulo de Configuración EG4',
                        desc: 'Editar datos fiscales, tasa de cambio, respaldos y usuarios.',
                      },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="flex items-start gap-2.5 p-2 bg-white rounded-lg border border-slate-200 hover:border-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={!!permissions[item.key as keyof CashierPermissions]}
                          onChange={() => togglePermission(item.key as keyof CashierPermissions)}
                          className="mt-0.5 rounded text-[#02998a] focus:ring-0"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-xs text-slate-800 block">{item.title}</span>
                          <span className="text-[10px] text-slate-500 block leading-tight">{item.desc}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal footer buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl font-bold text-xs shadow-md transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingCashier ? 'Guardar Cambios' : 'Crear Cajero'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
