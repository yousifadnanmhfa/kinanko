// Local Storage Service for offline data management
const KEYS = {
  ITEMS: 'kananko_items',
  CUSTOMERS: 'kananko_customers',
  INSTALLMENTS: 'kananko_installments',
  USER: 'kananko_user',
};

interface Item {
  id: string;
  name: string;
  description: string;
  price?: number;
  createdAt: Date;
}

interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  initialPayment: number;
  monthlyInstallment: number;
  createdAt: Date;
}

interface Installment {
  id: string;
  customerId: string;
  customerName: string;
  amount: number;
  remainingAmount: number;
  status: 'pending' | 'paid';
  paymentDate?: Date;
  createdAt: Date;
}

interface User {
  id: string;
  username: string;
  email: string;
}

// Helper functions
const generateId = () => `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const getFromStorage = <T>(key: string): T[] => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const saveToStorage = <T>(key: string, data: T[]) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// User functions
export const getCurrentUser = (): User | null => {
  try {
    const data = localStorage.getItem(KEYS.USER);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const login = (email: string, password: string): User => {
  // For local storage, we just create/retrieve a user
  const existingUser = getCurrentUser();
  if (existingUser && existingUser.email === email) {
    return existingUser;
  }
  
  const user: User = {
    id: generateId(),
    username: email.split('@')[0],
    email,
  };
  localStorage.setItem(KEYS.USER, JSON.stringify(user));
  return user;
};

export const register = (username: string, email: string, _password: string): User => {
  const user: User = {
    id: generateId(),
    username,
    email,
  };
  localStorage.setItem(KEYS.USER, JSON.stringify(user));
  return user;
};

export const logout = () => {
  localStorage.removeItem(KEYS.USER);
};

export const updateUsername = (newUsername: string) => {
  const user = getCurrentUser();
  if (user) {
    user.username = newUsername;
    localStorage.setItem(KEYS.USER, JSON.stringify(user));
  }
};

export const resetPassword = (_email: string) => {
  // Not applicable for local storage
  console.log('Password reset not applicable for local storage');
};

// Items CRUD
export const getItems = (): Item[] => {
  return getFromStorage<Item>(KEYS.ITEMS);
};

export const createItem = (name: string, description: string, price?: number): Item => {
  const items = getItems();
  const newItem: Item = {
    id: generateId(),
    name,
    description,
    price,
    createdAt: new Date(),
  };
  items.push(newItem);
  saveToStorage(KEYS.ITEMS, items);
  return newItem;
};

export const updateItem = (id: string, name: string, description: string, price?: number) => {
  const items = getItems();
  const index = items.findIndex(i => i.id === id);
  if (index !== -1) {
    items[index] = { ...items[index], name, description, price };
    saveToStorage(KEYS.ITEMS, items);
  }
};

export const deleteItem = (id: string) => {
  const items = getItems().filter(i => i.id !== id);
  saveToStorage(KEYS.ITEMS, items);
};

// Customers CRUD
export const getCustomers = (): Customer[] => {
  return getFromStorage<Customer>(KEYS.CUSTOMERS);
};

export const createCustomer = (data: Omit<Customer, 'id' | 'createdAt'>): Customer => {
  const customers = getCustomers();
  const newCustomer: Customer = {
    ...data,
    id: generateId(),
    createdAt: new Date(),
  };
  customers.push(newCustomer);
  saveToStorage(KEYS.CUSTOMERS, customers);
  return newCustomer;
};

export const updateCustomer = (id: string, data: Partial<Customer>) => {
  const customers = getCustomers();
  const index = customers.findIndex(c => c.id === id);
  if (index !== -1) {
    customers[index] = { ...customers[index], ...data };
    saveToStorage(KEYS.CUSTOMERS, customers);
  }
};

export const deleteCustomer = (id: string) => {
  const customers = getCustomers().filter(c => c.id !== id);
  saveToStorage(KEYS.CUSTOMERS, customers);
  
  // Also delete related installments
  const installments = getInstallments().filter(i => i.customerId !== id);
  saveToStorage(KEYS.INSTALLMENTS, installments);
};

// Installments CRUD
export const getInstallments = (): Installment[] => {
  return getFromStorage<Installment>(KEYS.INSTALLMENTS);
};

export const createInstallment = (customerId: string, amount: number): Installment => {
  const customers = getCustomers();
  const customer = customers.find(c => c.id === customerId);
  
  if (!customer) {
    throw new Error('العميل غير موجود');
  }

  const installments = getInstallments();
  const newInstallment: Installment = {
    id: generateId(),
    customerId,
    customerName: customer.name,
    amount,
    remainingAmount: amount,
    status: 'pending',
    createdAt: new Date(),
  };
  installments.push(newInstallment);
  saveToStorage(KEYS.INSTALLMENTS, installments);
  return newInstallment;
};

export const makePayment = (installmentId: string, paymentAmount: number) => {
  const installments = getInstallments();
  const index = installments.findIndex(i => i.id === installmentId);
  
  if (index !== -1) {
    const newRemaining = Math.max(0, installments[index].remainingAmount - paymentAmount);
    installments[index].remainingAmount = newRemaining;
    installments[index].paymentDate = new Date();
    
    if (newRemaining <= 0) {
      installments[index].status = 'paid';
    }
    
    saveToStorage(KEYS.INSTALLMENTS, installments);
  }
};

export const deleteInstallment = (id: string) => {
  const installments = getInstallments().filter(i => i.id !== id);
  saveToStorage(KEYS.INSTALLMENTS, installments);
};

// Export all data as JSON
export const exportData = () => {
  return {
    items: getItems(),
    customers: getCustomers(),
    installments: getInstallments(),
    exportDate: new Date().toISOString(),
  };
};

// Import data from JSON
export const importData = (data: { items: Item[]; customers: Customer[]; installments: Installment[] }) => {
  if (data.items) saveToStorage(KEYS.ITEMS, data.items);
  if (data.customers) saveToStorage(KEYS.CUSTOMERS, data.customers);
  if (data.installments) saveToStorage(KEYS.INSTALLMENTS, data.installments);
};

// Clear all data
export const clearAllData = () => {
  localStorage.removeItem(KEYS.ITEMS);
  localStorage.removeItem(KEYS.CUSTOMERS);
  localStorage.removeItem(KEYS.INSTALLMENTS);
};

export const localStorageService = {
  // User
  getCurrentUser,
  login,
  register,
  logout,
  updateUsername,
  resetPassword,
  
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
  
  // Data management
  exportData,
  importData,
  clearAllData,
};

export default localStorageService;
