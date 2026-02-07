
import { CompanySettings } from './types';

export const INITIAL_SETTINGS: CompanySettings = {
  name: "Frete Express Rio",
  phone: "(21) 99999-9999",
  email: "contato@freteexpressrio.com.br",
  address: "Av. Rio Branco, 100 - Centro, Rio de Janeiro - RJ",
  website: "www.freteexpressrio.com.br",
  logo: "https://picsum.photos/200/80?grayscale",
  primaryColor: "#0f172a", // slate-900
  secondaryColor: "#3b82f6", // blue-500
  accentColor: "#f59e0b", // amber-500
};

export const PAYMENT_METHODS = [
  'Dinheiro',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Transferência',
  'PIX'
];

export const UNITS = ['un', 'caixa', 'm³', 'kg', 'pacote'];
