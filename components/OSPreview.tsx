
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

  const isClient = mode === 'client';
  
  const a4Styles: React.CSSProperties = {
    width: '210mm',
    minHeight: '297mm',
    padding: '12mm',
    backgroundColor: '#ffffff',
    color: '#000000',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    boxSizing: 'border-box',
    fontFamily: "'Inter', sans-serif",
    margin: '0 auto',
  };

  return (
    <div 
      className="bg-white border border-slate-200"
      id="os-printable-area"
      style={a4Styles}
    >
      {/* Badge de Via */}
      <div className="flex justify-end mb-6 no-print">
        <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-5 py-2 rounded-full ${
          isClient ? 'bg-blue-600 text-white' : 'bg-slate-900 text-white'
        }`}>
          {isClient ? 'Via Original (Cliente)' : 'Via Operacional (Motorista)'}
        </span>
      </div>

      {/* Cabeçalho de Alta Visibilidade - Logo Aumentado */}
      <div className="border-b-4 pb-10 mb-10 flex flex-col gap-8" style={{ borderColor: settings.primaryColor }}>
        <div className="flex items-center justify-between w-full">
          {settings.logo ? (
            <div className="w-[580px] h-[320px] flex items-center justify-start bg-white">
              <img 
                src={settings.logo} 
                alt="Logo" 
                className="max-h-full max-w-full object-contain object-left" 
                crossOrigin="anonymous"
              />
            </div>
          ) : (
            <div className="w-[580px] h-[320px] bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center text-xs font-black text-slate-300 uppercase">Logo Institucional</div>
          )}

          <div className="text-right flex flex-col items-end">
            <div className="bg-slate-900 text-white px-10 py-6 rounded-[2.5rem] shadow-lg mb-4" style={{ backgroundColor: settings.primaryColor }}>
              <span className="text-[9px] font-black opacity-60 block uppercase tracking-[0.4em] mb-1 text-center">Protocolo</span>
              <span className="text-3xl font-black leading-none">{os.orderNumber || '0000-000'}</span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Emissão: <span className="text-slate-900">{formatDate(os.date)}</span>
            </p>
          </div>
        </div>

        <div className="flex justify-between items-end border-t border-slate-100 pt-6">
          <div className="max-w-[500px]">
            <h1 className="text-xl font-black uppercase tracking-widest mb-2" style={{ color: settings.primaryColor }}>
              {settings.name}
            </h1>
            <p className="text-[11px] text-slate-500 font-bold leading-relaxed uppercase">
              {settings.address}
            </p>
          </div>
          <div className="flex flex-col gap-2 text-right">
            <span className="text-xs font-black text-slate-900 flex items-center justify-end gap-2">
               {settings.phone} <Icon name="Phone" size={14} className="text-slate-300" />
            </span>
            <span className="text-xs font-black text-slate-900 flex items-center justify-end gap-2 lowercase">
               {settings.email} <Icon name="Mail" size={14} className="text-slate-300" />
            </span>
          </div>
        </div>
      </div>

      {/* Rota */}
      <div className="grid grid-cols-2 gap-6 mb-10">
        <div className="p-8 rounded-[3rem] bg-slate-50 border border-slate-100">
          <h3 className="text-[9px] font-black uppercase text-green-600 mb-4 tracking-widest flex items-center gap-2">
            <Icon name="CircleDot" size={12} /> Local de Origem
          </h3>
          <p className="text-slate-900 font-bold text-sm leading-snug">{os.pickupAddress || 'A definir'}</p>
        </div>
        <div className="p-8 rounded-[3rem] bg-slate-50 border border-slate-100">
          <h3 className="text-[9px] font-black uppercase text-blue-600 mb-4 tracking-widest flex items-center gap-2">
            <Icon name="MapPin" size={12} /> Local de Entrega
          </h3>
          <p className="text-slate-900 font-bold text-sm leading-snug">{os.deliveryAddress || 'A definir'}</p>
        </div>
      </div>

      {/* Dados Principais */}
      <div className="grid grid-cols-2 border-y-2 border-slate-100 mb-10 divide-x-2 divide-slate-100">
        <div className="p-10">
           <span className="text-[10px] font-black uppercase text-slate-300 block mb-3 tracking-widest">Contratante</span>
           <p className="text-2xl font-black text-slate-800 leading-none">{os.clientName || '---'}</p>
           <p className="text-sm text-slate-500 font-black mt-2">{os.clientPhone || 'Sem telefone'}</p>
        </div>
        <div className="p-10 pl-16">
           <span className="text-[10px] font-black uppercase text-slate-300 block mb-3 tracking-widest">Execução</span>
           <p className="text-2xl font-black text-slate-800 leading-none">{formatDate(os.serviceDate)}</p>
           <p className="text-sm text-slate-500 font-black mt-2">
             {os.serviceTime ? `Início: ${os.serviceTime}` : 'Horário a confirmar'}
           </p>
        </div>
      </div>

      {/* Manifesto */}
      <div className="flex-grow mb-10 overflow-hidden">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-[10px] font-black uppercase text-slate-300 tracking-[0.5em]">Manifesto de Carga</h3>
          <span className="text-[9px] font-black text-slate-200 uppercase">Itens: {os.items.length}</span>
        </div>
        <div className="border-2 border-slate-50 rounded-[2.5rem] overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b-2 border-slate-100">
              <tr>
                <th className="px-10 py-5 text-left font-black text-slate-400 uppercase tracking-widest">Descrição detalhada</th>
                <th className="px-10 py-5 text-center w-32 font-black text-slate-400 uppercase tracking-widest">Qtd</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {os.items.length > 0 ? os.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-10 py-4 text-slate-700 font-bold uppercase">{item.description}</td>
                  <td className="px-10 py-4 text-slate-900 text-center font-black">{item.quantity}</td>
                </tr>
              )) : (
                <tr><td colSpan={2} className="px-10 py-16 text-center text-slate-200 font-black italic uppercase tracking-widest">Sem itens registrados</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rodapé e Assinaturas */}
      <div className="mt-auto">
        <div className="flex justify-between items-stretch gap-8 mb-12">
          <div className="flex-grow bg-slate-50 p-8 rounded-[3rem] border border-slate-100">
             <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest block mb-2">Instruções Operacionais</span>
             <p className="text-[11px] text-slate-600 font-medium italic leading-relaxed">
               {os.notes || 'Sem observações registradas.'}
             </p>
          </div>
          
          {isClient ? (
            <div className="bg-slate-900 text-white p-10 rounded-[4rem] text-center min-w-[300px] shadow-2xl flex flex-col justify-center" style={{ backgroundColor: settings.primaryColor }}>
              <span className="text-[8px] font-black uppercase tracking-[0.5em] opacity-40 block mb-2">Valor Total</span>
              <span className="text-4xl font-black mb-1 leading-none">{formatCurrency(os.combinedValue)}</span>
              <div className="text-[10px] font-bold opacity-30 uppercase tracking-widest mt-2">{os.paymentMethod}</div>
            </div>
          ) : (
            <div className="bg-slate-100 p-10 rounded-[4rem] text-center min-w-[300px] border-2 border-slate-200 flex flex-col justify-center">
               <span className="text-xs font-black text-slate-400 uppercase tracking-widest">VIA OPERACIONAL</span>
               <span className="text-[10px] font-bold text-slate-300 mt-2">Valores Omitidos</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-40 pt-16 border-t-2 border-slate-100">
          <div className="text-center">
            <div className="border-t-2 border-slate-200 w-full mb-4"></div>
            <span className="text-[8px] font-black uppercase text-slate-300 tracking-[0.5em]">Assinatura do Cliente</span>
          </div>
          <div className="text-center">
            <div className="border-t-2 border-slate-200 w-full mb-4"></div>
            <span className="text-[8px] font-black uppercase text-slate-300 tracking-[0.5em]">Responsável / Empresa</span>
          </div>
        </div>

        <div className="mt-12 text-center">
           <p className="text-[7px] font-black text-slate-200 uppercase tracking-[2em]">{settings.name} — LOGÍSTICA DE PRECISÃO</p>
        </div>
      </div>
    </div>
  );
};

export default OSPreview;
