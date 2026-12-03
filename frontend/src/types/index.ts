export type UserRole = 'USER' | 'ADMIN';

export type InvoiceStatus = 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface BusinessProfile {
  id: string;
  userId: string;
  companyName: string;
  logo: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  currency: string;
  taxId: string | null;
  paymentDetails: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Client {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  country: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    invoices: number;
  };
}

export interface ClientInvoiceSummary {
  id: string;
  invoiceNumber: string;
  title: string;
  status: InvoiceStatus;
  subtotal: string;
  tax: string;
  total: string;
  currency: string;
  issueDate: string;
  dueDate: string | null;
  createdAt: string;
}

export interface ClientDetails extends Client {
  invoices: ClientInvoiceSummary[];
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  description: string;
  quantity: string;
  unitPrice: string;
  amount: string;
}

export interface Invoice {
  id: string;
  userId: string;
  clientId: string;
  invoiceNumber: string;
  title: string;
  description: string | null;
  status: InvoiceStatus;
  subtotal: string;
  taxRate: string | null;
  tax: string;
  total: string;
  currency: string;
  issueDate: string;
  dueDate: string | null;
  paymentTerms: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  client?: Pick<Client, 'id' | 'name' | 'email'> & Partial<Client>;
  items?: InvoiceItem[];
  businessProfile?: BusinessProfile | null;
  _count?: {
    items: number;
  };
}

export interface GeneratedInvoiceDraftItem {
  description: string;
  quantity: string;
  unitPrice: string;
  amount: string;
}

export interface GeneratedInvoiceDraft {
  title: string;
  description: string | null;
  currency: string | null;
  dueDate: string | null;
  paymentTerms: string | null;
  notes: string | null;
  taxRate: string | null;
  subtotal: string;
  tax: string;
  total: string;
  items: GeneratedInvoiceDraftItem[];
}

export interface DashboardStatusBreakdownItem {
  status: InvoiceStatus;
  count: number;
  totalAmount: string;
}

export interface DashboardRecentInvoice {
  id: string;
  invoiceNumber: string;
  title: string;
  status: InvoiceStatus;
  total: string;
  currency: string;
  issueDate: string;
  dueDate: string | null;
  createdAt: string;
  client: {
    id: string;
    name: string;
    email: string | null;
  };
}

export interface DashboardSummary {
  currency: string;
  totalRevenue: string;
  pendingRevenue: string;
  overdueRevenue: string;
  totalInvoices: number;
  paidInvoices: number;
  sentInvoices: number;
  draftInvoices: number;
  pendingInvoices: number;
  overdueInvoices: number;
  totalClients: number;
  statusBreakdown: DashboardStatusBreakdownItem[];
  recentInvoices: DashboardRecentInvoice[];
}

export interface AdminUser extends AuthUser {
  updatedAt: string;
  _count: {
    invoices: number;
    clients: number;
  };
  businessProfile?: BusinessProfile | null;
  stats?: {
    totalInvoices: number;
    paidInvoices: number;
    pendingInvoices: number;
    overdueInvoices: number;
    totalRevenue: string;
    totalClients: number;
  };
}

export interface AdminDashboardSummary {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  totalInvoices: number;
  totalClients: number;
  recentRegistrations: AdminUser[];
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorDetail {
  location?: string;
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[] | Record<string, unknown>;
  };
}
