
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AppState, ServiceOrder, OSItem, CompanySettings } from './types';
import { INITIAL_SETTINGS, PAYMENT_METHODS } from './constants';
import Icon from './components/Icon';
import Logo from './components/Logo';
import Input from './components/Input';
import OSPreview from './components/OSPreview';
import { parseTextToOS, enrichRouteData } from './services/geminiService';

const App: React.FC = () => {
  // Helpers
  const generateNewOSNumber = () => {
    const now = new Date();
    const year = now.getFullYear();
    const timestamp = now.getTime().toString().slice(-4);
    const random = String(Math.floor(Math.random() * 999)).padStart(3, '0');
    return `OS-${year}-${timestamp}-${random}`;
  };

  const getTodayDate = () => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  };

  // Auth / Key State
  const [isKeySelected, setIsKeySelected] = useState<boolean | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (typeof (window as any).aistudio !== 'undefined') {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        setIsKeySelected(hasKey);
      } else {
        // Fallback para ambientes onde o seletor não existe (ex: local com process.env)
        setIsKeySelected(!!process.env.API_KEY);
      }
    };
    checkKey();
  }, []);

  const handleOpenSelectKey = async () => {
    if ((window as any).aistudio?.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
      // Assume sucesso após acionar o diálogo conforme regras de race condition
      setIsKeySelected(true);
    }
  };

  // Application State
  const [activeTab, setActiveTab] = useState<'create' | 'history' | 'settings' | 'preview'>('create');
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [settings, setSettings] = useState<CompanySettings>(INITIAL_SETTINGS);
  const [isImporting, setIsImporting] = useState(false);
  const [importText, setImportText] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewType, setPreviewType] = useState<'client' | 'driver' | 'helper'>('client');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Responsive scale logic
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const handleResize = () => {
      if (activeTab !== 'create' && activeTab !== 'preview') return;
      const a4WidthPx = 794; 
      const padding = 40;
      let availableWidth;

      if (window.innerWidth >= 1280) {
        const containerWidth = Math.min(window.innerWidth, 1280);
        availableWidth = (containerWidth / 2) - 60;
      } else {
        availableWidth = window.innerWidth - padding;
      }

      const newScale = Math.min(availableWidth / a4WidthPx, 1);
      setScale(newScale);
    };

    window.addEventListener('resize', handleResize);
    handleResize(); 
    return () => window.removeEventListener('resize', handleResize);
  }, [activeTab, isKeySelected]);

  // Load persistence
  useEffect(() => {
    const savedData = localStorage.getItem('frete_express_rio_state');
    if (savedData) {
      try {
        const parsed: AppState = JSON.parse(savedData);
        if (parsed.orders) setOrders(parsed.orders);
        if (parsed.settings) setSettings(parsed.settings);
      } catch (e) {
        console.error("Failed to load state", e);
      }
    }
  }, []);

  // Save persistence
  useEffect(() => {
    const state: AppState = { orders, settings };
    localStorage.setItem('frete_express_rio_state', JSON.stringify(state));
  }, [orders, settings]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    let processedValue: any = value;
    
    if (name === 'combinedValue' || name === 'distanceKm') {
      processedValue = value === '' ? 0 : parseFloat(value);
      if (isNaN(processedValue)) processedValue = 0;
    }
    
    setCurrentOS(prev => ({ ...prev, [name]: processedValue }));
  };

  const handleSettingsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings(prev => ({ ...prev, logo: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const addItem = () => {
    const newItem: OSItem = { id: crypto.randomUUID(), description: '', quantity: 1, unit: 'un' };
    setCurrentOS(prev => ({ ...prev, items: [...prev.items, newItem] }));
  };

  const updateItem = (id: string, field: keyof OSItem, value: any) => {
    setCurrentOS(prev => ({
      ...prev,
      items: prev.items.map(item => item.id === id ? { ...item, [field]: value } : item)
    }));
  };

  const removeItem = (id: string) => {
    setCurrentOS(prev => ({ ...prev, items: prev.items.filter(item => item.id !== id) }));
  };

  const resetForm = () => {
    setCurrentOS({
      id: crypto.randomUUID(),
      orderNumber: generateNewOSNumber(),
      date: getTodayDate(),
      clientName: '',
      clientPhone: '',
      pickupAddress: '',
      deliveryAddress: '',
      serviceDate: getTodayDate(),
      serviceTime: '',
      combinedValue: 0,
      paymentMethod: 'PIX',
      notes: '',
      items: [],
      status: 'Pendente',
      distanceKm: 0,
      tolls: [],
      groundingLinks: []
    });
  };

  const shareOnWhatsApp = (os: ServiceOrder) => {
    const formattedDate = os.serviceDate ? os.serviceDate.split('-').reverse().join('/') : 'A definir';
    const text = `*📦 ${settings.name.toUpperCase()} - ORDEM DE SERVIÇO*%0A%0A` +
      `*Protocolo:* ${os.orderNumber}%0A` +
      `*Cliente:* ${os.clientName}%0A` +
      `*Telefone:* ${os.clientPhone}%0A` +
      `*Data:* ${formattedDate} às ${os.serviceTime || 'Horário Comercial'}%0A%0A` +
      `*🚚 LOGÍSTICA:*%0A` +
      `*Origem:* ${os.pickupAddress}%0A` +
      `*Destino:* ${os.deliveryAddress}%0A%0A` +
      `*💰 INVESTIMENTO:* R$ ${os.combinedValue.toFixed(2)} (${os.paymentMethod})%0A%0A` +
      `*📝 NOTAS:* ${os.notes || 'Sem observações'}%0A%0A` +
      `_Documento gerado eletronicamente._`;
    
    const phone = os.clientPhone.replace(/\D/g, '');
    window.open(`https://wa.me/${phone.length >= 10 ? '55' + phone : ''}?text=${text}`, '_blank');
  };

  const getLogisticsData = async () => {
    if (!currentOS.pickupAddress || !currentOS.deliveryAddress) {
      alert("Informe Origem e Destino para calcular a rota.");
      return;
    }
    setIsAiLoading(true);
    let coords: { latitude: number, longitude: number } | undefined;
    if ("geolocation" in navigator) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 4000 });
        });
        coords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      } catch (e) { console.debug("GPS bypass ou negado"); }
    }
    try {
      const routeData = await enrichRouteData(currentOS.pickupAddress, currentOS.deliveryAddress, coords);
      setCurrentOS(prev => ({
        ...prev,
        distanceKm: routeData.distanceKm || prev.distanceKm,
        groundingLinks: routeData.groundingLinks || prev.groundingLinks
      }));
    } catch (e: any) {
      // O erro já é tratado no service para re-selecionar a chave se necessário
    } finally {
      setIsAiLoading(false);
    }
  };

  const saveOrder = () => {
    if (!currentOS.clientName) {
      alert("Por favor, informe pelo menos o nome do cliente.");
      return;
    }
    const existingIndex = orders.findIndex(o => o.id === currentOS.id);
    if (existingIndex >= 0) {
      const newOrders = [...orders];
      newOrders[existingIndex] = { ...currentOS, status: 'Concluído' };
      setOrders(newOrders);
    } else {
      setOrders([{ ...currentOS, status: 'Concluído' }, ...orders]);
    }
    alert("Ordem de Serviço salva no histórico!");
    resetForm();
    setActiveTab('history');
  };

  const generatePDF = async (type: 'client' | 'driver') => {
    const element = document.getElementById('os-printable-area');
    if (!element) return;
    
    setPreviewType(type === 'client' ? 'client' : 'driver');
    setIsGeneratingPdf(true);
    
    setTimeout(async () => {
      const opt = {
        margin: 0,
        filename: `${currentOS.orderNumber}-${currentOS.clientName}-${type.toUpperCase()}.pdf`,
        image: { type: 'jpeg', quality: 1.0 },
        html2canvas: { 
          scale: 4, 
          useCORS: true, 
          letterRendering: true,
          backgroundColor: '#ffffff',
          scrollY: 0,
          scrollX: 0
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      try {
        // @ts-ignore
        await html2pdf().set(opt).from(element).save();
      } catch (error) {
        console.error("PDF Export Error:", error);
        alert("Erro ao gerar PDF.");
      } finally {
        setIsGeneratingPdf(false);
      }
    }, 300);
  };

  const handleAiImport = async () => {
    if (!importText.trim()) return;
    setIsAiLoading(true);
    try {
      const data = await parseTextToOS(importText);
      
      setCurrentOS(prev => {
        const mergedItems = data.items && data.items.length > 0 
          ? data.items.map((item: any) => ({ ...item, id: crypto.randomUUID() })) 
          : prev.items;

        return {
          ...prev,
          clientName: data.clientName || prev.clientName,
          clientPhone: data.clientPhone || prev.clientPhone,
          pickupAddress: data.pickupAddress || prev.pickupAddress,
          deliveryAddress: data.deliveryAddress || prev.deliveryAddress,
          serviceDate: (data.serviceDate && data.serviceDate.length >= 8) ? data.serviceDate : prev.serviceDate,
          serviceTime: data.serviceTime || prev.serviceTime,
          combinedValue: data.combinedValue || prev.combinedValue,
          paymentMethod: (data.paymentMethod as any) || prev.paymentMethod,
          notes: data.notes || prev.notes,
          items: mergedItems,
          date: (data.date && data.date.length >= 8) ? data.date : prev.date,
        };
      });

      setIsImporting(false);
      setImportText('');
    } catch (e: any) {
       // O erro é tratado no geminiService.ts
    } finally {
      setIsAiLoading(false);
    }
  };

  const filteredOrders = useMemo(() => {
    if (!searchQuery) return orders;
    const q = searchQuery.toLowerCase();
    return orders.filter(o => o.clientName.toLowerCase().includes(q) || o.orderNumber.toLowerCase().includes(q));
  }, [orders, searchQuery]);

  // Current OS form state
  const [currentOS, setCurrentOS] = useState<ServiceOrder>({
    id: crypto.randomUUID(),
    orderNumber: generateNewOSNumber(),
    date: getTodayDate(),
    clientName: '',
    clientPhone: '',
    pickupAddress: '',
    deliveryAddress: '',
    serviceDate: getTodayDate(),
    serviceTime: '',
    combinedValue: 0,
    paymentMethod: 'PIX',
    notes: '',
    items: [],
    status: 'Pendente',
    distanceKm: 0,
    tolls: [],
    groundingLinks: []
  });

  // Render components
  const ConnectionScreen = () => (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-slate-900 p-10 rounded-[3rem] border border-slate-800 shadow-2xl animate-in zoom-in-95 duration-500">
        <div className="w-24 h-24 bg-blue-600/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
          <Icon name="Zap" size={48} className="text-blue-500" />
        </div>
        <h1 className="text-3xl font-black text-white mb-4">Bem-vindo ao Gerador OS</h1>
        <p className="text-slate-400 font-medium mb-10 leading-relaxed">
          Para ativar o assistente de Inteligência Artificial e o cálculo de rotas, conecte sua conta Google Cloud.
        </p>
        
        <button 
          onClick={handleOpenSelectKey}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-5 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl shadow-blue-600/20"
        >
          <Icon name="Key" size={20} /> ATIVAR CHAVE GOOGLE AI
        </button>
        
        <div className="mt-8 pt-8 border-t border-slate-800">
          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-[10px] font-black text-slate-500 hover:text-blue-400 uppercase tracking-widest transition-colors"
          >
            Saiba mais sobre faturamento e cotas →
          </a>
        </div>
      </div>
    </div>
  );

  const PreviewSection = () => (
    <section className="flex flex-col gap-4 pb-10 w-full overflow-visible">
      <div className="flex flex-col gap-4 no-print min-w-full">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex bg-slate-200 p-1 rounded-xl shadow-inner w-full md:w-auto">
            <button onClick={() => setPreviewType('client')} className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all ${previewType === 'client' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}>VIA CLIENTE</button>
            <button onClick={() => setPreviewType('driver')} className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all ${previewType === 'driver' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>VIA MOTORISTA</button>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <button 
              onClick={() => generatePDF('client')} 
              disabled={isGeneratingPdf} 
              className="flex-1 md:flex-none bg-blue-600 text-white font-black px-4 py-3 rounded-xl hover:bg-blue-700 flex items-center justify-center gap-2 text-[10px] transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-blue-600/20"
            >
              <Icon name="User" size={14} /> PDF CLIENTE
            </button>
            <button 
              onClick={() => generatePDF('driver')} 
              disabled={isGeneratingPdf} 
              className="flex-1 md:flex-none bg-slate-900 text-white font-black px-4 py-3 rounded-xl hover:bg-black flex items-center justify-center gap-2 text-[10px] transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-slate-900/20"
            >
              <Icon name="Truck" size={14} /> PDF MOTORISTA
            </button>
          </div>
        </div>
      </div>
      
      <div className="flex justify-center overflow-visible py-4">
        <div 
          style={{ 
            transform: `scale(${scale})`, 
            transformOrigin: 'top center',
            transition: 'transform 0.1s ease-out',
            width: '210mm',
            height: `${297 * scale}mm` 
          }}
          className="shadow-2xl"
        >
          <OSPreview os={currentOS} settings={settings} mode={previewType} />
        </div>
      </div>
    </section>
  );

  // Se ainda estamos verificando a chave, mostramos um loader simples
  if (isKeySelected === null) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center"><Icon name="Loader2" className="text-blue-500 animate-spin" size={48} /></div>;
  }

  // Se a chave não foi selecionada, mostramos a tela de conexão
  if (!isKeySelected) {
    return <ConnectionScreen />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white border-b sticky top-0 z-40 no-print shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Logo src={settings.logo} name={settings.name} className="h-10 md:h-12" />
          
          <nav className="hidden lg:flex items-center gap-1">
            <button onClick={() => { resetForm(); setActiveTab('create'); }} className={`px-4 py-2 rounded-xl flex items-center gap-2 font-bold transition-all ${activeTab === 'create' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-100'}`}>
              <Icon name="FilePlus" size={18} /> Criar OS
            </button>
            <button onClick={() => setActiveTab('history')} className={`px-4 py-2 rounded-xl flex items-center gap-2 font-bold transition-all ${activeTab === 'history' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-100'}`}>
              <Icon name="Archive" size={18} /> Histórico
            </button>
            <button onClick={() => setActiveTab('settings')} className={`px-4 py-2 rounded-xl flex items-center gap-2 font-bold transition-all ${activeTab === 'settings' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-100'}`}>
              <Icon name="Settings" size={18} /> Ajustes
            </button>
          </nav>

          <div className="flex items-center gap-2">
             <button onClick={() => setIsImporting(true)} className="bg-amber-500 text-white px-4 md:px-5 py-2.5 rounded-xl text-xs md:text-sm font-black flex items-center gap-2 hover:bg-amber-600 shadow-xl shadow-amber-200/50 transition-all">
                <Icon name="Sparkles" size={18} /> <span className="hidden sm:inline">Assistente IA</span>
             </button>
             <button onClick={handleOpenSelectKey} className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all" title="Trocar Chave API">
                <Icon name="Key" size={18} />
             </button>
          </div>
        </div>
      </header>

      {/* Navegação Mobile com Aba de Prévia */}
      <nav className="lg:hidden flex bg-white border-b sticky top-16 z-30 no-print overflow-x-auto px-2 py-2 gap-1 scrollbar-hide">
        <button onClick={() => setActiveTab('create')} className={`flex-1 px-2 py-3 rounded-xl text-[10px] font-black whitespace-nowrap flex flex-col items-center gap-1 transition-all ${activeTab === 'create' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400'}`}>
          <Icon name="FilePlus" size={16} /> NOVO
        </button>
        <button onClick={() => setActiveTab('preview')} className={`flex-1 px-2 py-3 rounded-xl text-[10px] font-black whitespace-nowrap flex flex-col items-center gap-1 transition-all ${activeTab === 'preview' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400'}`}>
          <Icon name="Eye" size={16} /> PRÉVIA
        </button>
        <button onClick={() => setActiveTab('history')} className={`flex-1 px-2 py-3 rounded-xl text-[10px] font-black whitespace-nowrap flex flex-col items-center gap-1 transition-all ${activeTab === 'history' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400'}`}>
          <Icon name="Archive" size={16} /> HISTÓRICO
        </button>
        <button onClick={() => setActiveTab('settings')} className={`flex-1 px-2 py-3 rounded-xl text-[10px] font-black whitespace-nowrap flex flex-col items-center gap-1 transition-all ${activeTab === 'settings' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400'}`}>
          <Icon name="Settings" size={16} /> AJUSTES
        </button>
      </nav>

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 py-6 md:py-10">
        {activeTab === 'create' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-10 items-start">
            {/* Formulário */}
            <section className="bg-slate-900 p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] shadow-2xl border border-slate-800 no-print">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl md:text-2xl font-black flex items-center gap-3 text-white">
                  <Icon name="FileText" className="text-blue-400" /> Detalhes da OS
                </h2>
                <div className="flex gap-2">
                  <button onClick={() => shareOnWhatsApp(currentOS)} className="p-3 bg-green-500 text-white rounded-xl hover:bg-green-600 shadow-lg shadow-green-500/20 transition-all active:scale-95" title="Enviar WhatsApp">
                    <Icon name="MessageCircle" size={18} />
                  </button>
                  <button onClick={resetForm} className="text-[10px] font-black uppercase text-red-400 hover:bg-red-900/30 px-4 py-2 rounded-xl border border-red-900/50">Limpar</button>
                </div>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input label="Protocolo Nº" name="orderNumber" value={currentOS.orderNumber} onChange={handleInputChange} icon="Hash" />
                  <Input label="Data de Emissão" type="date" name="date" value={currentOS.date} onChange={handleInputChange} icon="Calendar" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input label="Nome do Cliente" name="clientName" value={currentOS.clientName} onChange={handleInputChange} icon="User" placeholder="Ex: João Silva" />
                  <Input label="Telefone / WhatsApp" name="clientPhone" value={currentOS.clientPhone} onChange={handleInputChange} icon="Phone" placeholder="(21) 98888-8888" />
                </div>
                <Input label="Endereço de Origem" name="pickupAddress" value={currentOS.pickupAddress} onChange={handleInputChange} icon="MapPin" placeholder="Rua, Número, Bairro, Cidade..." />
                <Input label="Endereço de Destino" name="deliveryAddress" value={currentOS.deliveryAddress} onChange={handleInputChange} icon="Flag" placeholder="Rua, Número, Bairro, Cidade..." />

                <div className="grid grid-cols-2 gap-4">
                  <Input label="Data do Frete" type="date" name="serviceDate" value={currentOS.serviceDate} onChange={handleInputChange} icon="CalendarDays" />
                  <Input label="Horário Início" type="time" name="serviceTime" value={currentOS.serviceTime} onChange={handleInputChange} icon="Clock" />
                </div>

                <div className="p-5 bg-slate-800/40 rounded-2xl border border-slate-700/50">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Rota Inteligente</span>
                    <button onClick={getLogisticsData} disabled={isAiLoading} className="text-[10px] font-black bg-white text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-400 hover:text-white transition-all flex items-center gap-2 shadow-sm">
                      {isAiLoading ? <Icon name="Loader2" className="animate-spin" size={12} /> : <Icon name="Zap" size={12} />} Calcular Distância
                    </button>
                  </div>
                  <Input label="Km Total Estimado" type="number" name="distanceKm" value={currentOS.distanceKm} onChange={handleInputChange} icon="Navigation" />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Lista de Carga</span>
                    <button onClick={addItem} className="text-[10px] font-black bg-slate-800 text-slate-300 px-4 py-2 rounded-xl hover:bg-slate-700 transition-all border border-slate-700 flex items-center gap-1">
                      <Icon name="Plus" size={12} /> Adicionar Item
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                    {currentOS.items.map((item) => (
                      <div key={item.id} className="flex gap-2 items-center bg-slate-800/20 p-3 rounded-xl border border-slate-800 group">
                        <input placeholder="Descrição..." className="flex-grow text-xs font-bold bg-transparent border-b border-slate-700 text-white outline-none focus:border-blue-400" value={item.description} onChange={(e) => updateItem(item.id, 'description', e.target.value)} />
                        <input type="number" className="w-12 text-xs font-black text-center bg-transparent border-b border-slate-700 text-white outline-none focus:border-blue-400" value={item.quantity} onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 1)} />
                        <button onClick={() => removeItem(item.id)} className="text-slate-600 hover:text-red-400 p-1 opacity-50 group-hover:opacity-100 transition-opacity"><Icon name="Trash2" size={16} /></button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                  <Input label="Valor do Frete (R$)" type="number" step="0.01" name="combinedValue" value={currentOS.combinedValue} onChange={handleInputChange} icon="DollarSign" />
                  <Input label="Forma de Pagamento" options={PAYMENT_METHODS} name="paymentMethod" value={currentOS.paymentMethod} onChange={handleInputChange} icon="CreditCard" />
                </div>
                
                <Input label="Observações e Dados do Veículo" multiline name="notes" value={currentOS.notes} onChange={handleInputChange} placeholder="Ex: Caminhão VUC, Bau 4.5m, subir 3 lances de escada..." />
                
                <div className="flex flex-col md:flex-row gap-4 pt-4">
                  <button onClick={saveOrder} className="flex-grow bg-blue-600 text-white font-black py-4 rounded-2xl hover:bg-blue-700 shadow-xl shadow-blue-600/20 transition-all active:scale-[0.98] flex items-center justify-center gap-3 text-base md:text-lg">
                    <Icon name="CheckCircle" size={24} /> SALVAR NO HISTÓRICO
                  </button>
                </div>
              </div>
            </section>

            {/* Preview Desktop (Side-by-side) */}
            <div className="hidden xl:block sticky top-24 overflow-visible">
              <PreviewSection />
            </div>
          </div>
        )}

        {activeTab === 'preview' && (
          <div className="xl:hidden animate-in fade-in zoom-in duration-300">
            <PreviewSection />
          </div>
        )}

        {activeTab === 'history' && (
           <div className="space-y-6 animate-in fade-in duration-500">
             <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h2 className="text-2xl md:text-3xl font-black text-slate-900">Histórico de Movimentação</h2>
                <div className="relative w-full md:w-80">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="Search" size={18}/></div>
                  <input placeholder="Filtrar por nome ou nº..." className="w-full pl-12 pr-6 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm outline-none focus:ring-2 focus:ring-blue-500 font-medium" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                </div>
             </div>
             <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden overflow-x-auto">
                <table className="w-full text-left min-w-[700px]">
                  <thead className="bg-slate-50 border-b">
                    <tr>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Protocolo</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Cliente</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Valor</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Ações Rápidas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredOrders.length > 0 ? filteredOrders.map(order => (
                      <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-5 font-black text-blue-600">{order.orderNumber}</td>
                        <td className="px-8 py-5 font-bold text-slate-700">{order.clientName}</td>
                        <td className="px-8 py-5 font-black text-slate-900">R$ {order.combinedValue.toFixed(2)}</td>
                        <td className="px-8 py-5 flex gap-2">
                           <button onClick={() => shareOnWhatsApp(order)} className="p-3 text-green-500 hover:bg-green-50 rounded-xl transition-all" title="Enviar WhatsApp"><Icon name="MessageCircle" size={18} /></button>
                           <button onClick={() => {setCurrentOS(order); setActiveTab('create');}} className="p-3 text-slate-400 hover:text-blue-600 rounded-xl transition-all" title="Editar"><Icon name="Edit" size={18} /></button>
                           <button onClick={() => {if(confirm("Deseja realmente excluir esta OS?")) setOrders(prev => prev.filter(o => o.id !== order.id))}} className="p-3 text-slate-400 hover:text-red-600 rounded-xl transition-all" title="Excluir"><Icon name="Trash2" size={18} /></button>
                        </td>
                      </tr>
                    )) : (
                      <tr><td colSpan={5} className="px-8 py-20 text-center text-slate-300 font-black uppercase tracking-[0.3em]">Nenhum registro encontrado</td></tr>
                    )}
                  </tbody>
                </table>
             </div>
           </div>
        )}

        {activeTab === 'settings' && (
           <div className="max-w-4xl mx-auto animate-in slide-in-from-bottom-4 duration-500">
             <div className="bg-slate-900 rounded-[2.5rem] p-6 md:p-12 border border-slate-800 shadow-2xl">
                <h2 className="text-2xl md:text-3xl font-black text-white mb-10 flex items-center gap-3">
                  <Icon name="Settings" className="text-amber-400" /> Ajustes do Sistema
                </h2>
                
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                  <div className="lg:col-span-4 space-y-6">
                    <div className="p-6 bg-slate-800/50 rounded-3xl border border-slate-700 flex flex-col items-center gap-6">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest self-start">Logotipo Corporativo</span>
                      <div className="w-full aspect-square bg-slate-900 rounded-2xl flex items-center justify-center overflow-hidden border border-slate-700">
                        {settings.logo ? (
                          <img src={settings.logo} alt="Logo Preview" className="max-w-[80%] max-h-[80%] object-contain" />
                        ) : (
                          <Icon name="Image" size={48} className="text-slate-700" />
                        )}
                      </div>
                      <input type="file" ref={fileInputRef} onChange={handleLogoUpload} accept="image/*" className="hidden" />
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-600/20"
                      >
                        <Icon name="Upload" size={14} /> CARREGAR LOGO
                      </button>
                    </div>

                    <div className="p-6 bg-slate-800/50 rounded-3xl border border-slate-700 space-y-4">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Cores da Marca</span>
                      <Input label="Cor Primária" type="color" name="primaryColor" value={settings.primaryColor} onChange={handleSettingsChange} className="!bg-transparent h-16 p-1 border-none" />
                    </div>
                  </div>

                  <div className="lg:col-span-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Input label="Nome Fantasia" name="name" value={settings.name} onChange={handleSettingsChange} icon="Building" />
                      <Input label="Telefone de Contato" name="phone" value={settings.phone} onChange={handleSettingsChange} icon="Phone" />
                    </div>
                    <Input label="E-mail Administrativo" name="email" value={settings.email} onChange={handleSettingsChange} icon="Mail" />
                    <Input label="Endereço Fiscal / Completo" multiline name="address" value={settings.address} onChange={handleSettingsChange} icon="MapPin" />
                  </div>
                </div>

                <div className="mt-12 pt-8 border-t border-slate-800 flex justify-end">
                   <button onClick={() => { alert("Configurações atualizadas!"); setActiveTab('create'); }} className="w-full md:w-auto bg-green-500 text-white font-black px-12 py-5 rounded-2xl hover:bg-green-600 shadow-lg shadow-green-500/20 transition-all flex items-center justify-center gap-3">
                     <Icon name="Save" size={20} /> SALVAR ALTERAÇÕES
                   </button>
                </div>
             </div>
           </div>
        )}
      </main>

      {/* Assistente IA - Modal */}
      {isImporting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="bg-amber-500 p-6 md:p-8 text-white flex items-center justify-between">
              <h3 className="text-xl md:text-2xl font-black flex items-center gap-3"><Icon name="Sparkles" /> Assistente Inteligente</h3>
              <button onClick={() => setIsImporting(false)} className="hover:rotate-90 transition-transform"><Icon name="X" /></button>
            </div>
            <div className="p-6 md:p-10 space-y-6">
              <p className="text-slate-400 text-sm font-medium leading-relaxed">Cole a mensagem do cliente. A IA irá extrair o telefone, endereços, itens e até o tipo de veículo automaticamente.</p>
              <textarea className="w-full h-40 md:h-48 p-6 border-2 border-slate-800 rounded-3xl bg-slate-800/50 text-white outline-none focus:border-amber-500 font-medium placeholder:text-slate-600" placeholder="Ex: Oi, quero um frete pra amanhã cedo de Niterói pro Flamengo. Meu tel é 21 988... Precisa de um caminhão Bau. Valor combinado 350." value={importText} onChange={(e) => setImportText(e.target.value)} />
              <button onClick={handleAiImport} disabled={isAiLoading || !importText.trim()} className="w-full py-5 rounded-2xl font-black bg-amber-500 text-white flex items-center justify-center gap-3 disabled:opacity-50 hover:bg-amber-600 transition-colors shadow-xl shadow-amber-500/20">
                {isAiLoading ? <Icon name="Loader2" className="animate-spin" /> : <Icon name="Zap" />} PROCESSAR MENSAGEM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Overlay de Geração de PDF */}
      {isGeneratingPdf && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white/95 backdrop-blur-sm">
           <div className="relative">
             <div className="w-24 h-24 border-4 border-slate-100 border-t-slate-900 rounded-full animate-spin"></div>
             <div className="absolute inset-0 flex items-center justify-center">
               <Icon name="Printer" size={28} className="text-slate-900" />
             </div>
           </div>
           <h4 className="mt-8 text-2xl font-black text-slate-900 animate-pulse uppercase tracking-[0.2em]">Exportando Documento</h4>
           <p className="mt-2 text-slate-400 font-bold text-sm">Otimizando layout e renderizando via {previewType === 'client' ? 'Cliente' : 'Motorista'}...</p>
        </div>
      )}
    </div>
  );
};

export default App;
