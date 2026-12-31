import React, { useState, useEffect } from 'react';
import { Truck, X, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Supplier } from '../../types';

interface MobileSupplierModalProps {
  isOpen: boolean;
  supplierToEdit?: Supplier | null;
  onClose: () => void;
  onSaved?: (supplier: Supplier) => void;
}

export const MobileSupplierModal: React.FC<MobileSupplierModalProps> = ({
  isOpen,
  supplierToEdit,
  onClose,
  onSaved,
}) => {
  const { addSupplier, updateSupplier } = useApp();

  const [rif, setRif] = useState('');
  const [name, setName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (supplierToEdit) {
      setRif(supplierToEdit.rif || '');
      setName(supplierToEdit.name || '');
      setContactName(supplierToEdit.contactName || '');
      setPhone(supplierToEdit.phone || '');
      setEmail(supplierToEdit.email || '');
      setAddress(supplierToEdit.address || '');
      setNotes(supplierToEdit.notes || '');
    } else {
      setRif('');
      setName('');
      setContactName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setNotes('');
    }
    setError(null);
  }, [supplierToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('El nombre o razón social del proveedor es obligatorio.');
      return;
    }
    if (supplierToEdit) {
      updateSupplier(supplierToEdit.id, {
        rif: rif.trim(),
        name: name.trim(),
        contactName: contactName.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onSaved?.({ ...supplierToEdit, rif: rif.trim(), name: name.trim() });
    } else {
      const created = addSupplier({
        rif: rif.trim() || 'J-00000000-0',
        name: name.trim(),
        contactName: contactName.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onSaved?.(created);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-md max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        <div className="bg-[#1e5aa0] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber-300" />
            <h3 className="text-sm font-black">
              {supplierToEdit ? 'Editar Proveedor' : 'Nuevo Proveedor'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 overflow-y-auto flex-1 text-xs">
          {error && (
            <div className="p-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-bold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Razón Social / Nombre *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Alimentos Polar Comercial, C.A."
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:border-[#1e5aa0]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                RIF / Documento
              </label>
              <input
                type="text"
                value={rif}
                onChange={(e) => setRif(e.target.value)}
                placeholder="J-00041372-6"
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono outline-none focus:border-[#1e5aa0]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Teléfono
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0414-0000000"
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:border-[#1e5aa0]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Contacto / Asesor
              </label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Nombre del vendedor"
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:border-[#1e5aa0]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Correo
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ventas@proveedor.com"
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:border-[#1e5aa0]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Dirección
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Dirección fiscal o almacén"
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:border-[#1e5aa0]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Notas
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Condiciones de crédito, días de despacho..."
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:border-[#1e5aa0]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="py-2.5 bg-[#1e5aa0] hover:bg-blue-800 text-white font-black rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>Guardar</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
