export type SiteType = 'Inside' | 'Sub Area' | 'Outside';

export interface Merchant {
  id: string;
  name: string;
  pageName: string;
  pageLink?: string;
  phone: string;
  address: string;
  deliveryCharges: {
    inside: number;
    subArea: number;
    outside: number;
  };
  codCharges: {
    inside: number;
    outside: number;
  };
  weightCharges: {
    inside: number;
    subArea: number;
    outside: number;
  };
}

export interface Area {
  id: string;
  siteType: SiteType;
  district: string;
  area: string;
  postCode: string;
  homeDelivery: boolean;
}

export interface Parcel {
  id: string;
  date: string;
  merchantId: string;
  invoiceNumber: string;
  merchantInvoice: string;
  customerName: string;
  phone: string;
  address: string;
  areaId: string;
  weight: number;
  amount: number;
  status: 'Pending' | 'Delivered' | 'Returned';
}

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'user';
  name: string;
  password?: string;
}

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  pendingDeliveries: number;
}
