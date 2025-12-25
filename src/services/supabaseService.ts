import { supabase } from '@/lib/supabase';
import { safeOperation } from '@/lib/networkUtils';

export interface Item {
  id: string;
  name: string;
  description: string;
  price?: number;
  quantity: number;
  createdAt: Date;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  initialPayment: number;
  monthlyInstallment: number;
  createdAt: Date;
}

export interface Installment {
  id: string;
  customerId: string;
  customerName: string;
  itemId?: string;
  itemName?: string;
  amount: number;
  remainingAmount: number;
  paidAmount: number;
  status: 'pending' | 'paid';
  paymentDate?: Date;
  dueDate?: Date;
  notes?: string;
  createdAt: Date;
}

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  phone?: string;
  settings?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  color: string;
  icon: string;
  createdAt: Date;
}

export interface Payment {
  id: string;
  installmentId: string;
  customerId: string;
  amount: number;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'other';
  notes?: string;
  paymentDate: Date;
  createdAt: Date;
}

export interface Invoice {
  id: string;
  customerId: string;
  invoiceNumber: string;
  totalAmount: number;
  paidAmount: number;
  discount: number;
  tax: number;
  status: 'pending' | 'partial' | 'paid' | 'cancelled';
  dueDate?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  itemId?: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  createdAt: Date;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  isRead: boolean;
  relatedId?: string;
  relatedType?: string;
  createdAt: Date;
}

export interface UserSettings {
  id: string;
  dataSource: 'supabase' | 'parse' | 'firebase' | 'local';
  language: string;
  currency: string;
  theme: 'light' | 'dark' | 'auto';
  notificationsEnabled: boolean;
  emailNotifications: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Use global safeDbOperation from networkUtils
const safeDbOperation = <T>(operation: () => Promise<T>, defaultValue: T): Promise<T> => {
  return safeOperation(operation, defaultValue, { maxRetries: 3 });
};

// Items CRUD
export const getItems = async (): Promise<Item[]> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data) return [];

    return data.map(item => ({
      id: item.id,
      name: item.name,
      description: item.description || '',
      price: item.price,
      quantity: item.quantity || 0,
      createdAt: new Date(item.created_at),
    }));
  }, []);
};

export const createItem = async (name: string, description: string, price?: number, quantity: number = 0): Promise<Item> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  const { data, error } = await supabase
    .from('items')
    .insert({
      user_id: user.id,
      name,
      description,
      price,
      quantity,
    })
    .select()
    .single();

  if (error) throw new Error(error.message || 'فشل في إضافة الصنف');
  if (!data) throw new Error('فشل في إضافة الصنف');

  return {
    id: data.id,
    name: data.name,
    description: data.description || '',
    price: data.price,
    quantity: data.quantity || 0,
    createdAt: new Date(data.created_at),
  };
};

export const updateItem = async (id: string, name: string, description: string, price?: number, quantity?: number) => {
  const updateData: Record<string, unknown> = { name, description, price };
  if (quantity !== undefined) updateData.quantity = quantity;
  
  const { error } = await supabase
    .from('items')
    .update(updateData)
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في تحديث الصنف');
};

export const deleteItem = async (id: string) => {
  const { error } = await supabase
    .from('items')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في حذف الصنف');
};

// Customers CRUD
export const getCustomers = async (): Promise<Customer[]> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data) return [];

    return data.map(customer => ({
      id: customer.id,
      name: customer.name,
      phone: customer.phone || '',
      address: customer.address || '',
      initialPayment: Number(customer.initial_payment) || 0,
      monthlyInstallment: Number(customer.monthly_installment) || 0,
      createdAt: new Date(customer.created_at),
    }));
  }, []);
};

export const createCustomer = async (customerData: Omit<Customer, 'id' | 'createdAt'>): Promise<Customer> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  const { data, error } = await supabase
    .from('customers')
    .insert({
      user_id: user.id,
      name: customerData.name,
      phone: customerData.phone,
      address: customerData.address,
      initial_payment: customerData.initialPayment,
      monthly_installment: customerData.monthlyInstallment,
    })
    .select()
    .single();

  if (error) throw new Error(error.message || 'فشل في إضافة العميل');
  if (!data) throw new Error('فشل في إضافة العميل');

  return {
    id: data.id,
    name: data.name,
    phone: data.phone || '',
    address: data.address || '',
    initialPayment: Number(data.initial_payment) || 0,
    monthlyInstallment: Number(data.monthly_installment) || 0,
    createdAt: new Date(data.created_at),
  };
};

export const updateCustomer = async (id: string, customerData: Partial<Customer>) => {
  const updateData: Record<string, unknown> = {};
  if (customerData.name !== undefined) updateData.name = customerData.name;
  if (customerData.phone !== undefined) updateData.phone = customerData.phone;
  if (customerData.address !== undefined) updateData.address = customerData.address;
  if (customerData.initialPayment !== undefined) updateData.initial_payment = customerData.initialPayment;
  if (customerData.monthlyInstallment !== undefined) updateData.monthly_installment = customerData.monthlyInstallment;

  const { error } = await supabase
    .from('customers')
    .update(updateData)
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في تحديث العميل');
};

export const deleteCustomer = async (id: string) => {
  const { error } = await supabase
    .from('customers')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في حذف العميل');
};

// Installments CRUD
export const getInstallments = async (): Promise<Installment[]> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('installments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data) return [];

    return data.map(installment => ({
      id: installment.id,
      customerId: installment.customer_id,
      customerName: installment.customer_name,
      itemId: installment.item_id || undefined,
      itemName: installment.item_name || undefined,
      amount: Number(installment.amount),
      remainingAmount: Number(installment.remaining_amount),
      status: installment.status as 'pending' | 'paid',
      paymentDate: installment.payment_date ? new Date(installment.payment_date) : undefined,
      createdAt: new Date(installment.created_at),
    }));
  }, []);
};

export const createInstallment = async (customerId: string, amount: number, itemId?: string, itemName?: string): Promise<Installment> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  // Get customer name
  const { data: customer, error: customerError } = await supabase
    .from('customers')
    .select('name')
    .eq('id', customerId)
    .single();

  if (customerError || !customer) throw new Error('العميل غير موجود');

  const { data, error } = await supabase
    .from('installments')
    .insert({
      user_id: user.id,
      customer_id: customerId,
      customer_name: customer.name,
      amount,
      remaining_amount: amount,
      status: 'pending',
      item_id: itemId || null,
      item_name: itemName || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message || 'فشل في إضافة القسط');
  if (!data) throw new Error('فشل في إضافة القسط');

  return {
    id: data.id,
    customerId: data.customer_id,
    customerName: data.customer_name,
    itemId: data.item_id || undefined,
    itemName: data.item_name || undefined,
    amount: Number(data.amount),
    remainingAmount: Number(data.remaining_amount),
    status: data.status as 'pending' | 'paid',
    paymentDate: data.payment_date ? new Date(data.payment_date) : undefined,
    createdAt: new Date(data.created_at),
  };
};

export const makePayment = async (installmentId: string, paymentAmount: number) => {
  // Get current installment
  const { data: installment, error: getError } = await supabase
    .from('installments')
    .select('remaining_amount')
    .eq('id', installmentId)
    .single();

  if (getError || !installment) throw new Error('القسط غير موجود');

  const newRemaining = Math.max(0, Number(installment.remaining_amount) - paymentAmount);
  const newStatus = newRemaining <= 0 ? 'paid' : 'pending';

  const { error } = await supabase
    .from('installments')
    .update({
      remaining_amount: newRemaining,
      status: newStatus,
      payment_date: new Date().toISOString(),
    })
    .eq('id', installmentId);

  if (error) throw new Error(error.message || 'فشل في تسديد القسط');
};

export const deleteInstallment = async (id: string) => {
  const { error } = await supabase
    .from('installments')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في حذف القسط');
};

// Export all data as JSON
export const exportData = async () => {
  try {
    const [items, customers, installments] = await Promise.all([
      getItems(),
      getCustomers(),
      getInstallments(),
    ]);

    return {
      items,
      customers,
      installments,
      exportDate: new Date().toISOString(),
    };
  } catch {
    return {
      items: [],
      customers: [],
      installments: [],
      exportDate: new Date().toISOString(),
    };
  }
};

// Import data from JSON
export const importData = async (importedData: { items: Item[]; customers: Customer[]; installments: Installment[] }) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  // Clear existing data
  await supabase.from('installments').delete().eq('user_id', user.id);
  await supabase.from('customers').delete().eq('user_id', user.id);
  await supabase.from('items').delete().eq('user_id', user.id);

  // Import items
  if (importedData.items && importedData.items.length > 0) {
    const itemsToInsert = importedData.items.map(item => ({
      user_id: user.id,
      name: item.name,
      description: item.description,
      price: item.price,
      quantity: item.quantity || 0,
    }));
    await supabase.from('items').insert(itemsToInsert);
  }

  // Import customers and track ID mapping
  const customerIdMap = new Map<string, string>();
  if (importedData.customers && importedData.customers.length > 0) {
    for (const customer of importedData.customers) {
      const { data: newCustomer } = await supabase
        .from('customers')
        .insert({
          user_id: user.id,
          name: customer.name,
          phone: customer.phone,
          address: customer.address,
          initial_payment: customer.initialPayment,
          monthly_installment: customer.monthlyInstallment,
        })
        .select()
        .single();
      
      if (newCustomer) {
        customerIdMap.set(customer.id, newCustomer.id);
      }
    }
  }

  // Import installments with new customer IDs
  if (importedData.installments && importedData.installments.length > 0) {
    for (const installment of importedData.installments) {
      const newCustomerId = customerIdMap.get(installment.customerId);
      if (newCustomerId) {
        await supabase.from('installments').insert({
          user_id: user.id,
          customer_id: newCustomerId,
          customer_name: installment.customerName,
          amount: installment.amount,
          remaining_amount: installment.remainingAmount,
          status: installment.status,
          payment_date: installment.paymentDate,
        });
      }
    }
  }
};

// Clear all data
export const clearAllData = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from('installments').delete().eq('user_id', user.id);
  await supabase.from('customers').delete().eq('user_id', user.id);
  await supabase.from('items').delete().eq('user_id', user.id);
};

// Profile CRUD
export const getProfile = async (): Promise<Profile | null> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error || !data) return null;

    return {
      id: data.id,
      email: data.email || '',
      fullName: data.full_name || '',
      avatarUrl: data.avatar_url || undefined,
      phone: data.phone || undefined,
      settings: data.settings || {},
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }, null);
};

export const updateProfile = async (profileData: Partial<Profile>) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  const updateData: Record<string, unknown> = {};
  if (profileData.fullName !== undefined) updateData.full_name = profileData.fullName;
  if (profileData.avatarUrl !== undefined) updateData.avatar_url = profileData.avatarUrl;
  if (profileData.phone !== undefined) updateData.phone = profileData.phone;
  if (profileData.settings !== undefined) updateData.settings = profileData.settings;

  const { error } = await supabase
    .from('profiles')
    .update(updateData)
    .eq('id', user.id);

  if (error) throw new Error(error.message || 'فشل في تحديث الملف الشخصي');
};

// Categories CRUD
export const getCategories = async (): Promise<Category[]> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data) return [];

    return data.map(cat => ({
      id: cat.id,
      name: cat.name,
      description: cat.description || '',
      color: cat.color || '#4361ee',
      icon: cat.icon || 'folder',
      createdAt: new Date(cat.created_at),
    }));
  }, []);
};

export const createCategory = async (name: string, description?: string, color?: string, icon?: string): Promise<Category> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: user.id,
      name,
      description: description || '',
      color: color || '#4361ee',
      icon: icon || 'folder',
    })
    .select()
    .single();

  if (error) throw new Error(error.message || 'فشل في إضافة الفئة');
  if (!data) throw new Error('فشل في إضافة الفئة');

  return {
    id: data.id,
    name: data.name,
    description: data.description || '',
    color: data.color || '#4361ee',
    icon: data.icon || 'folder',
    createdAt: new Date(data.created_at),
  };
};

export const updateCategory = async (id: string, categoryData: Partial<Category>) => {
  const updateData: Record<string, unknown> = {};
  if (categoryData.name !== undefined) updateData.name = categoryData.name;
  if (categoryData.description !== undefined) updateData.description = categoryData.description;
  if (categoryData.color !== undefined) updateData.color = categoryData.color;
  if (categoryData.icon !== undefined) updateData.icon = categoryData.icon;

  const { error } = await supabase
    .from('categories')
    .update(updateData)
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في تحديث الفئة');
};

export const deleteCategory = async (id: string) => {
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في حذف الفئة');
};

// Payments CRUD
export const getPayments = async (customerId?: string): Promise<Payment[]> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    let query = supabase
      .from('payments')
      .select('*')
      .eq('user_id', user.id)
      .order('payment_date', { ascending: false });

    if (customerId) {
      query = query.eq('customer_id', customerId);
    }

    const { data, error } = await query;

    if (error) throw error;
    if (!data) return [];

    return data.map(payment => ({
      id: payment.id,
      installmentId: payment.installment_id,
      customerId: payment.customer_id,
      amount: Number(payment.amount),
      paymentMethod: payment.payment_method as 'cash' | 'card' | 'transfer' | 'other',
      notes: payment.notes || undefined,
      paymentDate: new Date(payment.payment_date),
      createdAt: new Date(payment.created_at),
    }));
  }, []);
};

export const createPayment = async (
  installmentId: string,
  customerId: string,
  amount: number,
  paymentMethod: 'cash' | 'card' | 'transfer' | 'other' = 'cash',
  notes?: string
): Promise<Payment> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  const { data, error } = await supabase
    .from('payments')
    .insert({
      user_id: user.id,
      installment_id: installmentId,
      customer_id: customerId,
      amount,
      payment_method: paymentMethod,
      notes: notes || '',
    })
    .select()
    .single();

  if (error) throw new Error(error.message || 'فشل في تسجيل الدفعة');
  if (!data) throw new Error('فشل في تسجيل الدفعة');

  // Update installment
  await makePayment(installmentId, amount);

  return {
    id: data.id,
    installmentId: data.installment_id,
    customerId: data.customer_id,
    amount: Number(data.amount),
    paymentMethod: data.payment_method as 'cash' | 'card' | 'transfer' | 'other',
    notes: data.notes || undefined,
    paymentDate: new Date(data.payment_date),
    createdAt: new Date(data.created_at),
  };
};

// Invoices CRUD
export const getInvoices = async (customerId?: string): Promise<Invoice[]> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    let query = supabase
      .from('invoices')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (customerId) {
      query = query.eq('customer_id', customerId);
    }

    const { data, error } = await query;

    if (error) throw error;
    if (!data) return [];

    return data.map(invoice => ({
      id: invoice.id,
      customerId: invoice.customer_id,
      invoiceNumber: invoice.invoice_number,
      totalAmount: Number(invoice.total_amount),
      paidAmount: Number(invoice.paid_amount) || 0,
      discount: Number(invoice.discount) || 0,
      tax: Number(invoice.tax) || 0,
      status: invoice.status as 'pending' | 'partial' | 'paid' | 'cancelled',
      dueDate: invoice.due_date ? new Date(invoice.due_date) : undefined,
      notes: invoice.notes || undefined,
      createdAt: new Date(invoice.created_at),
      updatedAt: new Date(invoice.updated_at),
    }));
  }, []);
};

export const createInvoice = async (
  customerId: string,
  totalAmount: number,
  discount?: number,
  tax?: number,
  dueDate?: Date,
  notes?: string
): Promise<Invoice> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  // Generate invoice number
  const { data: invoiceNumber } = await supabase.rpc('generate_invoice_number', { p_user_id: user.id });

  const { data, error } = await supabase
    .from('invoices')
    .insert({
      user_id: user.id,
      customer_id: customerId,
      invoice_number: invoiceNumber || `INV-${Date.now()}`,
      total_amount: totalAmount,
      discount: discount || 0,
      tax: tax || 0,
      due_date: dueDate?.toISOString() || null,
      notes: notes || '',
    })
    .select()
    .single();

  if (error) throw new Error(error.message || 'فشل في إنشاء الفاتورة');
  if (!data) throw new Error('فشل في إنشاء الفاتورة');

  return {
    id: data.id,
    customerId: data.customer_id,
    invoiceNumber: data.invoice_number,
    totalAmount: Number(data.total_amount),
    paidAmount: Number(data.paid_amount) || 0,
    discount: Number(data.discount) || 0,
    tax: Number(data.tax) || 0,
    status: data.status as 'pending' | 'partial' | 'paid' | 'cancelled',
    dueDate: data.due_date ? new Date(data.due_date) : undefined,
    notes: data.notes || undefined,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
};

export const updateInvoice = async (id: string, invoiceData: Partial<Invoice>) => {
  const updateData: Record<string, unknown> = {};
  if (invoiceData.totalAmount !== undefined) updateData.total_amount = invoiceData.totalAmount;
  if (invoiceData.paidAmount !== undefined) updateData.paid_amount = invoiceData.paidAmount;
  if (invoiceData.discount !== undefined) updateData.discount = invoiceData.discount;
  if (invoiceData.tax !== undefined) updateData.tax = invoiceData.tax;
  if (invoiceData.status !== undefined) updateData.status = invoiceData.status;
  if (invoiceData.dueDate !== undefined) updateData.due_date = invoiceData.dueDate?.toISOString();
  if (invoiceData.notes !== undefined) updateData.notes = invoiceData.notes;

  const { error } = await supabase
    .from('invoices')
    .update(updateData)
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في تحديث الفاتورة');
};

export const deleteInvoice = async (id: string) => {
  const { error } = await supabase
    .from('invoices')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في حذف الفاتورة');
};

// Invoice Items CRUD
export const getInvoiceItems = async (invoiceId: string): Promise<InvoiceItem[]> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('invoice_items')
      .select('*')
      .eq('user_id', user.id)
      .eq('invoice_id', invoiceId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    if (!data) return [];

    return data.map(item => ({
      id: item.id,
      invoiceId: item.invoice_id,
      itemId: item.item_id || undefined,
      itemName: item.item_name,
      quantity: item.quantity,
      unitPrice: Number(item.unit_price),
      totalPrice: Number(item.total_price),
      createdAt: new Date(item.created_at),
    }));
  }, []);
};

export const createInvoiceItem = async (
  invoiceId: string,
  itemName: string,
  quantity: number,
  unitPrice: number,
  itemId?: string
): Promise<InvoiceItem> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  const totalPrice = quantity * unitPrice;

  const { data, error } = await supabase
    .from('invoice_items')
    .insert({
      user_id: user.id,
      invoice_id: invoiceId,
      item_id: itemId || null,
      item_name: itemName,
      quantity,
      unit_price: unitPrice,
      total_price: totalPrice,
    })
    .select()
    .single();

  if (error) throw new Error(error.message || 'فشل في إضافة عنصر الفاتورة');
  if (!data) throw new Error('فشل في إضافة عنصر الفاتورة');

  return {
    id: data.id,
    invoiceId: data.invoice_id,
    itemId: data.item_id || undefined,
    itemName: data.item_name,
    quantity: data.quantity,
    unitPrice: Number(data.unit_price),
    totalPrice: Number(data.total_price),
    createdAt: new Date(data.created_at),
  };
};

// Notifications CRUD
export const getNotifications = async (): Promise<Notification[]> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data) return [];

    return data.map(notif => ({
      id: notif.id,
      title: notif.title,
      message: notif.message,
      type: notif.type as 'info' | 'warning' | 'error' | 'success',
      isRead: notif.is_read,
      relatedId: notif.related_id || undefined,
      relatedType: notif.related_type || undefined,
      createdAt: new Date(notif.created_at),
    }));
  }, []);
};

export const markNotificationRead = async (id: string) => {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id);

  if (error) throw new Error(error.message || 'فشل في تحديث الإشعار');
};

export const markAllNotificationsRead = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false);

  if (error) throw new Error(error.message || 'فشل في تحديث الإشعارات');
};

export const createNotification = async (
  title: string,
  message: string,
  type: 'info' | 'warning' | 'error' | 'success' = 'info',
  relatedId?: string,
  relatedType?: string
): Promise<Notification> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  const { data, error } = await supabase
    .from('notifications')
    .insert({
      user_id: user.id,
      title,
      message,
      type,
      related_id: relatedId || null,
      related_type: relatedType || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message || 'فشل في إنشاء الإشعار');
  if (!data) throw new Error('فشل في إنشاء الإشعار');

  return {
    id: data.id,
    title: data.title,
    message: data.message,
    type: data.type as 'info' | 'warning' | 'error' | 'success',
    isRead: data.is_read,
    relatedId: data.related_id || undefined,
    relatedType: data.related_type || undefined,
    createdAt: new Date(data.created_at),
  };
};

// User Settings CRUD
export const getUserSettings = async (): Promise<UserSettings | null> => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error || !data) return null;

    return {
      id: data.id,
      dataSource: data.data_source as 'supabase' | 'parse' | 'firebase' | 'local',
      language: data.language || 'ar',
      currency: data.currency || 'IQD',
      theme: data.theme as 'light' | 'dark' | 'auto',
      notificationsEnabled: data.notifications_enabled,
      emailNotifications: data.email_notifications,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }, null);
};

export const updateUserSettings = async (settings: Partial<UserSettings>) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('غير مسجل الدخول');

  const updateData: Record<string, unknown> = {};
  if (settings.dataSource !== undefined) updateData.data_source = settings.dataSource;
  if (settings.language !== undefined) updateData.language = settings.language;
  if (settings.currency !== undefined) updateData.currency = settings.currency;
  if (settings.theme !== undefined) updateData.theme = settings.theme;
  if (settings.notificationsEnabled !== undefined) updateData.notifications_enabled = settings.notificationsEnabled;
  if (settings.emailNotifications !== undefined) updateData.email_notifications = settings.emailNotifications;

  const { error } = await supabase
    .from('user_settings')
    .update(updateData)
    .eq('user_id', user.id);

  if (error) throw new Error(error.message || 'فشل في تحديث الإعدادات');
};

// Statistics
export const getStatistics = async () => {
  return safeDbOperation(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const [items, customers, installments, payments] = await Promise.all([
      getItems(),
      getCustomers(),
      getInstallments(),
      getPayments(),
    ]);

    const totalDebt = installments.reduce((sum, i) => sum + i.remainingAmount, 0);
    const totalPaid = installments.reduce((sum, i) => sum + (i.amount - i.remainingAmount), 0);
    const pendingInstallments = installments.filter(i => i.status === 'pending').length;
    const paidInstallments = installments.filter(i => i.status === 'paid').length;

    return {
      totalItems: items.length,
      totalCustomers: customers.length,
      totalInstallments: installments.length,
      totalPayments: payments.length,
      totalDebt,
      totalPaid,
      pendingInstallments,
      paidInstallments,
      collectionRate: totalDebt + totalPaid > 0 ? (totalPaid / (totalDebt + totalPaid)) * 100 : 0,
    };
  }, null);
};

export const supabaseService = {
  // Items
  getItems,
  createItem,
  updateItem,
  deleteItem,
  // Customers
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  // Installments
  getInstallments,
  createInstallment,
  makePayment,
  deleteInstallment,
  // Profile
  getProfile,
  updateProfile,
  // Categories
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  // Payments
  getPayments,
  createPayment,
  // Invoices
  getInvoices,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  getInvoiceItems,
  createInvoiceItem,
  // Notifications
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  createNotification,
  // Settings
  getUserSettings,
  updateUserSettings,
  // Statistics
  getStatistics,
  // Data management
  exportData,
  importData,
  clearAllData,
};

export default supabaseService;
