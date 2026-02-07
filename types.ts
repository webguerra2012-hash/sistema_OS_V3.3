
export interface OSItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
}

export type PaymentMethod = 'Dinheiro' | 'Cartão de Crédito' | 'Cartão de Débito' | 'Transferência' | 'PIX';

export interface TollInfo {
  location: string;
  price: number;
}

export interface GroundingLink {
  title: string;
  uri: string;
}

export interface ServiceOrder {
  id: string;
  orderNumber: string;
  date: string;
  clientName: string;
  clientPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  serviceDate: string;
  serviceTime: string;
  combinedValue: number;
  paymentMethod: PaymentMethod;
  notes: string;
  items: OSItem[];
  status: 'Pendente' | 'Concluído' | 'Cancelado';
  // Novos campos logísticos
  distanceKm?: number;
  tolls?: TollInfo[];
  groundingLinks?: GroundingLink[];
}

export interface CompanySettings {
  name: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  logo: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface AppState {
  orders: ServiceOrder[];
  settings: CompanySettings;
}
