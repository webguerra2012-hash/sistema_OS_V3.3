
import React from 'react';
import { ServiceOrder, CompanySettings } from '../types';
import Icon from './Icon';

interface OSPreviewProps {
  os: ServiceOrder;
  settings: CompanySettings;
  mode?: 'client' | 'driver' | 'helper';
}

const OSPreview: React.FC<OSPreviewProps> = ({ os, settings, mode = 'client' }) => {
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '___/___/_____';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const isHelper = mode === 'helper';
  const isDriver = mode === 'driver';
  const isClient = mode === 'client';

  return (
    <div 
      className="bg-white p-10 border border-slate-200 w-full max-w-[210mm] mx-auto min-h-[297mm] flex flex-col opacity-100 shadow-2xl"
      id="os-printable-area"
      style={{ 
        backgroundColor: '#ffffff', 
        color: '#000000',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 1,
        boxSizing: 'border-box'
      }}
    >
      {/* Badge de Identificação (Apenas Visualização Web) */}
      <div className="flex justify-end mb-4 no-print">
        <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full ${
          isClient ? 'bg-blue-100 text-blue-600' : 
          isDriver ? 'bg-slate-900 text-white' : 
          'bg-orange-100 text-orange-600'
        }`}>
          {isClient ? 'Via do Cliente' : isDriver ? 'Via do Motorista' : 'Via do Ajudante'}
        </span>
      </div>

      {/* Header */}
      <div className="flex justify-between items-start border-b-2 pb-8" style={{ borderColor: settings.primaryColor }}>
        <div className="flex items-center gap-6">
          <img 
            src={settings.logo} 
            alt="Logo" 
            className="h-20 w-auto object-contain" 
            crossOrigin="anonymous"
          />
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tight" style={{ color: settings.primaryColor }}>{settings.name}</h1>
            <p className="text-[11px] text-slate-500 font-medium max-w-[350px] mt-1 leading-relaxed">{settings.address}</p>
            <div className="flex gap-4 mt-2">
              <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1"><Icon name="Phone" size={10} /> {settings.phone}</span>
              <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1"><Icon name="Globe" size={10} /> {settings.website}</span>
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="bg-slate-100 px-6 py-3 rounded-2xl inline-block mb-3" style={{ backgroundColor: '#f1f5f9' }}>
            <span className="text-[10px] font-black text-slate-400 block uppercase tracking-widest mb-1">Ordem de Serviço</span>
            <span className="text-2xl font-black" style={{ color: settings.primaryColor }}>{os.orderNumber || 'OS-XXXX-XXX'}</span>
          </div>
          <p className="text-[11px] font-bold text-slate-400">Data de Emissão: {formatDate(os.date)}</p>
        </div>
      </div>

      {/* Addresses */}
      <div className="mt-10 grid grid-cols-2 gap-8">
        <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
          <h3 className="text-[11px] font-black uppercase text-green-700 mb-4 tracking-[0.2em] flex items-center gap-2">
            <Icon name="CircleDot" size={16} /> Ponto de Origem
          </h3>
          <p className="text-slate-900 font-bold text-base leading-relaxed">{os.pickupAddress || 'Endereço não definido'}</p>
        </div>
        <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
          <h3 className="text-[11px] font-black uppercase text-blue-700 mb-4 tracking-[0.2em] flex items-center gap-2">
            <Icon name="MapPin" size={16} /> Ponto de Destino
          </h3>
          <p className="text-slate-900 font-bold text-base leading-relaxed">{os.deliveryAddress || 'Endereço não definido'}</p>
        </div>
      </div>

      {/* Info Boxes */}
      <div className="mt-8 grid grid-cols-2 border-y-2 border-slate-100 divide-x-2 divide-slate-100" style={{ borderTop: '2px solid #f1f5f9', borderBottom: '2px solid #f1f5f9' }}>
        <div className="p-8">
           <span className="text-[11px] font-black uppercase text-slate-400 block mb-2 tracking-widest">Identificação do Cliente</span>
           <p className="text-xl font-black text-slate-800">{os.clientName || '---'}</p>
           <p className="text-sm text-slate-500 font-bold mt-1">{os.clientPhone}</p>
        </div>
        <div className="p-8">
           <span className="text-[11px] font-black uppercase text-slate-400 block mb-2 tracking-widest">Agendamento do Serviço</span>
           <p className="text-xl font-black text-slate-800">{formatDate(os.serviceDate)}</p>
           <p className="text-sm text-slate-500 font-bold mt-1">Início previsto: {os.serviceTime || 'Não informado'}</p>
        </div>
      </div>

      {/* Items List */}
      <div className="mt-12 flex-grow">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-[11px] font-black uppercase text-slate-400 tracking-[0.3em]">Manifesto de Carga / Inventário</h3>
          <span className="text-[10px] font-bold text-slate-300">Total de itens: {os.items.length}</span>
        </div>
        <div className="border border-slate-200 rounded-[1.5rem] overflow-hidden" style={{ border: '1px solid #e2e8f0' }}>
          <table className="w-full text-sm" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead className="bg-slate-50 border-b border-slate-200" style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <tr>
                <th className="px-8 py-4 text-left font-black text-slate-500 uppercase tracking-widest">Descrição do Item</th>
                <th className="px-8 py-4 text-center w-32 font-black text-slate-500 uppercase tracking-widest">Quantidade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100" style={{ backgroundColor: '#ffffff' }}>
              {os.items.length > 0 ? os.items.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td className="px-8 py-4 text-slate-700 font-bold">{item.description}</td>
                  <td className="px-8 py-4 text-slate-900 text-center font-black">{item.quantity} <span className="text-[10px] text-slate-400 font-medium uppercase ml-1">{item.unit}</span></td>
                </tr>
              )) : (
                <tr><td colSpan={2} className="px-8 py-12 text-center text-slate-300 font-bold italic uppercase tracking-widest">Nenhum item listado para este transporte</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer / Signatures */}
      <div className="mt-auto pt-12">
        <div className="flex justify-between items-end gap-12 mb-12">
          <div className="flex-grow max-w-[500px]">
             <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-200" style={{ backgroundColor: '#f8fafc' }}>
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Observações e Notas</span>
               <p className="text-xs text-slate-600 font-medium leading-relaxed italic">{os.notes || 'Sem observações adicionais registradas para este serviço.'}</p>
             </div>
          </div>
          {isClient && (
            <div className="bg-slate-900 text-white p-8 rounded-[2.5rem] text-center min-w-[240px] shadow-xl" style={{ backgroundColor: settings.primaryColor }}>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 block mb-2">Total do Serviço</span>
              <span className="text-3xl font-black">{formatCurrency(os.combinedValue)}</span>
              <div className="mt-2 text-[10px] font-bold opacity-40 uppercase tracking-widest">{os.paymentMethod}</div>
            </div>
          )}
        </div>

        {!isHelper && os.groundingLinks && os.groundingLinks.length > 0 && (
          <div className="mt-8 border-t border-slate-100 pt-6 no-print">
            <div className="bg-slate-50 p-4 rounded-xl flex flex-col gap-2" style={{ backgroundColor: '#f8fafc', border: '1px solid #f1f5f9' }}>
               <h4 className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                 <Icon name="Navigation2" size={10} className="text-blue-500" /> Referências Digitais de Rota
               </h4>
               <div className="flex flex-wrap gap-4">
                 {os.groundingLinks.map((link, idx) => (
                   <a key={idx} href={link.uri} target="_blank" rel="noopener noreferrer" className="text-[9px] text-blue-600 hover:text-blue-800 font-black flex items-center gap-1">
                     {link.title} <Icon name="ExternalLink" size={8} />
                   </a>
                 ))}
               </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-24 pt-16 border-t-2 border-slate-100" style={{ borderTop: '2px solid #f1f5f9' }}>
          <div className="text-center">
            <div className="border-t-2 border-slate-300 w-full mb-4" style={{ borderTop: '2px solid #cbd5e1' }}></div>
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-[0.4em]">Assinatura do Cliente</span>
          </div>
          <div className="text-center">
            <div className="border-t-2 border-slate-300 w-full mb-4" style={{ borderTop: '2px solid #cbd5e1' }}></div>
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-[0.4em]">
              {isClient ? 'Responsável Empresa' : isDriver ? 'Assinatura do Motorista' : 'Assinatura do Ajudante'}
            </span>
          </div>
        </div>

        <div className="mt-12 text-center">
           <p className="text-[9px] font-black text-slate-200 uppercase tracking-[0.8em]">Frete Express Rio - Documento de Transporte</p>
        </div>
      </div>
    </div>
  );
};

export default OSPreview;
