import React, { useState, useEffect } from 'react';
import { User, UserPlus, X, Check, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';

interface MobileCustomerFormModalProps {
  isOpen: boolean;
  customerToEdit?: Customer | null;
  onClose: () => void;
  onSaved?: (customer: Customer) => void;
}

export const MobileCustomerFormModal: React.FC<MobileCustomerFormModalProps> = ({
  isOpen,
  customerToEdit,
  onClose,
  onSaved,
}) => {
  const { addCustomer, updateCustomer } = useApp();

  const [docType, setDocType] = useState('V');
  const [docNumber, setDocNumber] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [creditLimitUSD, setCreditLimitUSD] = useState('0');
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(customerToEdit);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (customerToEdit) {
      setDocType(customerToEdit.docType || 'V');
      setDocNumber(customerToEdit.docNumber || '');
      setName(customerToEdit.name || '');
      setPhone(customerToEdit.phone || '');
      setEmail(customerToEdit.email || '');
      setAddress(customerToEdit.address || '');
      setCreditLimitUSD(String(customerToEdit.creditLimitUSD ?? 0));
    } else {
      setDocType('V');
      setDocNumber('');
      setName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setCreditLimitUSD('0');
    }
  }, [isOpen, customerToEdit]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!docNumber.trim() || !name.trim()) {
      setError('Complete la cédula/RIF y el nombre del cliente.');
      return;
    }

    const parsedLimit = Math.max(0, parseFloat(creditLimitUSD) || 0);
    const payload = {
      docType,
      docNumber: docNumber.trim(),
      name: name.trim(),
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      creditLimitUSD: Number(parsedLimit.toFixed(2)),
    };

    if (customerToEdit) {
      updateCustomer(customerToEdit.id, payload);
      onSaved?.({ ...customerToEdit, ...payload });
    } else {
      const created = addCustomer({
        ...payload,
        isGeneric: false,
      });
      onSaved?.(created);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-lg max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#1e5aa0] text-white flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {isEditing ? (
              <User className="w-5 h-5 text-amber-300 shrink-0" />
            ) : (
              <UserPlus className="w-5 h-5 text-amber-300 shrink-0" />
            )}
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-base leading-tight truncate">
                {isEditing ? 'Editar Datos del Cliente' : 'Registrar Nuevo Cliente'}
              </h3>
              {isEditing && customerToEdit && (
                <p className="text-[10px] text-blue-200 font-mono truncate">
                  {customerToEdit.docType}-{customerToEdit.docNumber}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs cursor-pointer shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-3.5">
          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-xs space-y-3.5">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo Doc.</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-[#02998a]"
                >
                  <option value="V">V - Venezolano</option>
                  <option value="J">J - Jurídico / RIF</option>
                  <option value="E">E - Extranjero</option>
                  <option value="G">G - Gubernamental</option>
                  <option value="P">P - Pasaporte</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Cédula o RIF *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. 12345678"
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02998a] font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nombre Completo o Razón Social *
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Comercial Los Andes, C.A."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02998a]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono / WhatsApp</label>
                <input
                  type="text"
                  placeholder="0414-1234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Límite Crédito ($)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="0.00"
                  value={creditLimitUSD}
                  onChange={(e) => setCreditLimitUSD(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02998a] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Correo Electrónico</label>
              <input
                type="email"
                placeholder="cliente@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02998a]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Dirección Fiscal / Entrega
              </label>
              <input
                type="text"
                placeholder="Calle, sector, local o ciudad"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02998a]"
              />
            </div>
          </div>

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isEditing ? 'Guardar Cambios' : 'Guardar Cliente'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
