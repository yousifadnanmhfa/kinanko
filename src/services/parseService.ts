import Parse from 'parse';

// Initialize Parse
Parse.initialize(
  import.meta.env.VITE_PARSE_APP_ID || 'YOUR_PARSE_APP_ID',
  import.meta.env.VITE_PARSE_JS_KEY || 'YOUR_PARSE_JS_KEY'
);
Parse.serverURL = import.meta.env.VITE_PARSE_SERVER_URL || 'https://parseapi.back4app.com';

interface User {
  id: string;
  username: string;
  email: string;
}

class ParseService {
  async getCurrentUser(): Promise<User | null> {
    const currentUser = Parse.User.current();
    if (!currentUser) return null;

    return {
      id: currentUser.id,
      username: currentUser.get('username'),
      email: currentUser.get('email'),
    };
  }

  async login(email: string, password: string): Promise<User> {
    try {
      const user = await Parse.User.logIn(email, password);
      return {
        id: user.id,
        username: user.get('username'),
        email: user.get('email'),
      };
    } catch (error: any) {
      throw new Error(error.message || 'فشل تسجيل الدخول');
    }
  }

  async register(username: string, email: string, password: string): Promise<User> {
    try {
      const user = new Parse.User();
      user.set('username', username);
      user.set('email', email);
      user.set('password', password);
      
      await user.signUp();
      
      return {
        id: user.id,
        username: user.get('username'),
        email: user.get('email'),
      };
    } catch (error: any) {
      throw new Error(error.message || 'فشل التسجيل');
    }
  }

  async logout(): Promise<void> {
    await Parse.User.logOut();
  }

  async resetPassword(email: string): Promise<void> {
    try {
      await Parse.User.requestPasswordReset(email);
    } catch (error: any) {
      throw new Error(error.message || 'فشل إرسال رابط إعادة التعيين');
    }
  }

  async updateUsername(newUsername: string): Promise<void> {
    const currentUser = Parse.User.current();
    if (!currentUser) throw new Error('المستخدم غير مسجل دخول');

    currentUser.set('username', newUsername);
    await currentUser.save();
  }

  // Items
  async getItems(): Promise<any[]> {
    const Item = Parse.Object.extend('Item');
    const query = new Parse.Query(Item);
    query.equalTo('user', Parse.User.current());
    const results = await query.find();
    
    return results.map(item => ({
      id: item.id,
      name: item.get('name'),
      description: item.get('description'),
      createdAt: item.createdAt,
    }));
  }

  async createItem(name: string, description: string): Promise<any> {
    const Item = Parse.Object.extend('Item');
    const item = new Item();
    item.set('name', name);
    item.set('description', description);
    item.set('user', Parse.User.current());
    await item.save();
    
    return {
      id: item.id,
      name: item.get('name'),
      description: item.get('description'),
      createdAt: item.createdAt,
    };
  }

  async updateItem(id: string, name: string, description: string): Promise<void> {
    const Item = Parse.Object.extend('Item');
    const query = new Parse.Query(Item);
    const item = await query.get(id);
    item.set('name', name);
    item.set('description', description);
    await item.save();
  }

  async deleteItem(id: string): Promise<void> {
    const Item = Parse.Object.extend('Item');
    const query = new Parse.Query(Item);
    const item = await query.get(id);
    await item.destroy();
  }

  // Customers
  async getCustomers(): Promise<any[]> {
    const Customer = Parse.Object.extend('Customer');
    const query = new Parse.Query(Customer);
    query.equalTo('user', Parse.User.current());
    const results = await query.find();
    
    return results.map(customer => ({
      id: customer.id,
      name: customer.get('name'),
      phone: customer.get('phone'),
      address: customer.get('address'),
      initialPayment: customer.get('initialPayment'),
      monthlyInstallment: customer.get('monthlyInstallment'),
      createdAt: customer.createdAt,
    }));
  }

  async createCustomer(data: any): Promise<any> {
    const Customer = Parse.Object.extend('Customer');
    const customer = new Customer();
    customer.set('name', data.name);
    customer.set('phone', data.phone);
    customer.set('address', data.address);
    customer.set('initialPayment', data.initialPayment);
    customer.set('monthlyInstallment', data.monthlyInstallment);
    customer.set('user', Parse.User.current());
    await customer.save();
    
    return {
      id: customer.id,
      name: customer.get('name'),
      phone: customer.get('phone'),
      address: customer.get('address'),
      initialPayment: customer.get('initialPayment'),
      monthlyInstallment: customer.get('monthlyInstallment'),
      createdAt: customer.createdAt,
    };
  }

  async updateCustomer(id: string, data: any): Promise<void> {
    const Customer = Parse.Object.extend('Customer');
    const query = new Parse.Query(Customer);
    const customer = await query.get(id);
    customer.set('name', data.name);
    customer.set('phone', data.phone);
    customer.set('address', data.address);
    customer.set('initialPayment', data.initialPayment);
    customer.set('monthlyInstallment', data.monthlyInstallment);
    await customer.save();
  }

  async deleteCustomer(id: string): Promise<void> {
    const Customer = Parse.Object.extend('Customer');
    const query = new Parse.Query(Customer);
    const customer = await query.get(id);
    await customer.destroy();
  }

  // Installments
  async getInstallments(): Promise<any[]> {
    const Installment = Parse.Object.extend('Installment');
    const query = new Parse.Query(Installment);
    query.equalTo('user', Parse.User.current());
    query.include('customer');
    const results = await query.find();
    
    return results.map(installment => ({
      id: installment.id,
      customerId: installment.get('customer').id,
      customerName: installment.get('customer').get('name'),
      amount: installment.get('amount'),
      remainingAmount: installment.get('remainingAmount'),
      status: installment.get('status'),
      paymentDate: installment.get('paymentDate'),
      createdAt: installment.createdAt,
    }));
  }

  async createInstallment(customerId: string, amount: number): Promise<any> {
    const Installment = Parse.Object.extend('Installment');
    const Customer = Parse.Object.extend('Customer');
    
    const customer = new Customer();
    customer.id = customerId;
    
    const installment = new Installment();
    installment.set('customer', customer);
    installment.set('amount', amount);
    installment.set('remainingAmount', amount);
    installment.set('status', 'pending');
    installment.set('user', Parse.User.current());
    await installment.save();
    
    const query = new Parse.Query(Installment);
    query.include('customer');
    const result = await query.get(installment.id);
    
    return {
      id: result.id,
      customerId: result.get('customer').id,
      customerName: result.get('customer').get('name'),
      amount: result.get('amount'),
      remainingAmount: result.get('remainingAmount'),
      status: result.get('status'),
      paymentDate: result.get('paymentDate'),
      createdAt: result.createdAt,
    };
  }

  async updateInstallment(id: string, data: any): Promise<void> {
    const Installment = Parse.Object.extend('Installment');
    const query = new Parse.Query(Installment);
    const installment = await query.get(id);
    
    if (data.amount !== undefined) installment.set('amount', data.amount);
    if (data.remainingAmount !== undefined) installment.set('remainingAmount', data.remainingAmount);
    if (data.status !== undefined) installment.set('status', data.status);
    if (data.paymentDate !== undefined) installment.set('paymentDate', data.paymentDate);
    
    await installment.save();
  }

  async payInstallment(id: string, paymentAmount: number): Promise<void> {
    const Installment = Parse.Object.extend('Installment');
    const query = new Parse.Query(Installment);
    const installment = await query.get(id);
    
    const remaining = installment.get('remainingAmount') - paymentAmount;
    installment.set('remainingAmount', Math.max(0, remaining));
    installment.set('paymentDate', new Date());
    
    if (remaining <= 0) {
      installment.set('status', 'paid');
    }
    
    await installment.save();
  }

  async deleteInstallment(id: string): Promise<void> {
    const Installment = Parse.Object.extend('Installment');
    const query = new Parse.Query(Installment);
    const installment = await query.get(id);
    await installment.destroy();
  }
}

export const parseService = new ParseService();
