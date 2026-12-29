import React, { useState } from 'react';
import { User, UserPlus, Search, X, Check, Phone, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';
import { formatUSD } from '../../utils/formatters';

interface MobileCustomerSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileCustomerSelectModal: React.FC<MobileCustomerSelectModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { customers, selectedCustomer, setSelectedCustomer, addCustomer } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [docType, setDocType] = useState('V');
  const [docNumber, setDocNumber] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [creditLimitUSD, setCreditLimitUSD] = useState('0');

  if (!isOpen) return null;

  const filteredCustomers = customers.filter((c) => {
    const term = searchTerm.toLowerCase();
    return (
      c.name.toLowerCase().includes(term) ||
      c.docNumber.toLowerCase().includes(term) ||
      (c.phone && c.phone.includes(term))
    );
  });

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !docNumber.trim()) return;

    const newCust = addCustomer({
      docType,
      docNumber: docNumber.trim(),
      name: name.trim(),
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      creditLimitUSD: parseFloat(creditLimitUSD) || 0,
      isGeneric: false,
    });

    setSelectedCustomer(newCust);
    setIsCreating(false);
    onClose();
  };

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-lg max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#1e5aa0] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-amber-300" />
            <h3 className="font-bold text-sm sm:text-base">
              {isCreating ? 'Registrar Nuevo Cliente' : 'Seleccionar Cliente para la Venta'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
          {isCreating ? (
            <form onSubmit={handleCreateCustomer} className="space-y-3.5 bg-white p-4 rounded-xl border border-slate-300 shadow-xs">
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre Completo o Razón Social *</label>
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Dirección Fiscal / Entrega</label>
                <input
                  type="text"
                  placeholder="Calle, sector, local o ciudad"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold shadow-xs active:scale-95"
                >
                  Guardar y Seleccionar
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              {/* Search & New button */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar cliente por nombre o RIF..."
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02998a]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreating(true)}
                  className="px-3.5 py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition flex-shrink-0 shadow-xs active:scale-95"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Nuevo</span>
                </button>
              </div>

              {/* Customers list */}
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {filteredCustomers.map((c) => {
                  const isSelected = selectedCustomer.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => handleSelectCustomer(c)}
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-teal-50 border-[#02998a] text-[#02998a] font-bold shadow-xs'
                          : 'bg-white border-slate-200 hover:border-[#1e5aa0] hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs truncate">{c.name}</span>
                          {c.isGeneric && (
                            <span className="text-[9px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-semibold border border-slate-300">
                              Público
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono mt-0.5">
                          <span>
                            {c.docType}-{c.docNumber}
                          </span>
                          {c.phone && <span>{c.phone}</span>}
                        </div>
                      </div>

                      <div className="text-right flex items-center gap-2 flex-shrink-0">
                        {c.currentDebtUSD > 0 && (
                          <div className="text-right">
                            <span className="text-[10px] text-rose-600 font-semibold block">Deuda</span>
                            <span className="text-xs font-bold text-rose-600 font-mono">
                              {formatUSD(c.currentDebtUSD)}
                            </span>
                          </div>
                        )}
                        {isSelected && (
                          <div className="w-6 h-6 rounded-full bg-[#02998a] text-white flex items-center justify-center font-bold text-xs">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
