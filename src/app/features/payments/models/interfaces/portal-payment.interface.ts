export interface PaymentSplit {
  id?: string;
  paymentMethodId: string | null;
  paymentMethodName?: string | null;
  source: string;
  amount: number;
  referenceNumber?: string | null;
  voucherUrl?: string | null;
}

export interface PortalPaymentList {
  id: string;
  paymentNumber: string;
  customerId: string;
  amount: number;
  balanceAmount?: number;
  cashAmount?: number;
  paymentMethodId: string | null;
  referenceNumber: string | null;
  paymentDate: string;
  status: string;
  appliedAmount: number;
  createdAt: string;
  voucherUrl: string | null;
  targetInvoiceId: string | null;
  isAdvance?: boolean;
  paymentSplits?: PaymentSplit[];
}

export interface PortalPaymentDetail {
  id: string;
  paymentNumber: string;
  amount: number;
  balanceAmount?: number;
  cashAmount?: number;
  paymentMethodId: string;
  referenceNumber: string | null;
  paymentDate: string;
  notes: string | null;
  status: string;
  appliedAmount: number;
  createdAt: string;
  voucherUrl: string | null;
  targetInvoiceId: string | null;
  isAdvance?: boolean;
  paymentSplits?: PaymentSplit[];
}
