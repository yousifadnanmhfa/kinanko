import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
  Timestamp,
  getDoc,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

interface User {
  id: string;
  username: string;
  email: string;
}

class FirebaseService {
  async getCurrentUser(): Promise<User | null> {
    const currentUser = auth.currentUser;
    if (!currentUser) return null;

    return {
      id: currentUser.uid,
      username: currentUser.displayName || currentUser.email?.split('@')[0] || 'مستخدم',
      email: currentUser.email || '',
    };
  }

  async login(email: string, password: string): Promise<User> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      return {
        id: user.uid,
        username: user.displayName || user.email?.split('@')[0] || 'مستخدم',
        email: user.email || '',
      };
    } catch (error: any) {
      throw new Error(error.message || 'فشل تسجيل الدخول');
    }
  }

  async register(username: string, email: string, password: string): Promise<User> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      await updateProfile(user, { displayName: username });
      
      return {
        id: user.uid,
        username: username,
        email: user.email || '',
      };
    } catch (error: any) {
      throw new Error(error.message || 'فشل التسجيل');
    }
  }

  async logout(): Promise<void> {
    await signOut(auth);
  }

  async resetPassword(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error: any) {
      throw new Error(error.message || 'فشل إرسال رابط إعادة التعيين');
    }
  }

  async updateUsername(newUsername: string): Promise<void> {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('المستخدم غير مسجل دخول');

    await updateProfile(currentUser, { displayName: newUsername });
  }

  // Items
  async getItems(): Promise<any[]> {
    const currentUser = auth.currentUser;
    if (!currentUser) return [];

    const q = query(collection(db, 'items'), where('userId', '==', currentUser.uid));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name,
      description: doc.data().description,
      createdAt: doc.data().createdAt?.toDate(),
    }));
  }

  async createItem(name: string, description: string): Promise<any> {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('المستخدم غير مسجل دخول');

    const docRef = await addDoc(collection(db, 'items'), {
      name,
      description,
      userId: currentUser.uid,
      createdAt: Timestamp.now(),
    });
    
    return {
      id: docRef.id,
      name,
      description,
      createdAt: new Date(),
    };
  }

  async updateItem(id: string, name: string, description: string): Promise<void> {
    const docRef = doc(db, 'items', id);
    await updateDoc(docRef, {
      name,
      description,
    });
  }

  async deleteItem(id: string): Promise<void> {
    await deleteDoc(doc(db, 'items', id));
  }

  // Customers
  async getCustomers(): Promise<any[]> {
    const currentUser = auth.currentUser;
    if (!currentUser) return [];

    const q = query(collection(db, 'customers'), where('userId', '==', currentUser.uid));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name,
      phone: doc.data().phone,
      address: doc.data().address,
      initialPayment: doc.data().initialPayment,
      monthlyInstallment: doc.data().monthlyInstallment,
      createdAt: doc.data().createdAt?.toDate(),
    }));
  }

  async createCustomer(data: any): Promise<any> {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('المستخدم غير مسجل دخول');

    const docRef = await addDoc(collection(db, 'customers'), {
      ...data,
      userId: currentUser.uid,
      createdAt: Timestamp.now(),
    });
    
    return {
      id: docRef.id,
      ...data,
      createdAt: new Date(),
    };
  }

  async updateCustomer(id: string, data: any): Promise<void> {
    const docRef = doc(db, 'customers', id);
    await updateDoc(docRef, data);
  }

  async deleteCustomer(id: string): Promise<void> {
    await deleteDoc(doc(db, 'customers', id));
  }

  // Installments
  async getInstallments(): Promise<any[]> {
    const currentUser = auth.currentUser;
    if (!currentUser) return [];

    const q = query(collection(db, 'installments'), where('userId', '==', currentUser.uid));
    const querySnapshot = await getDocs(q);
    
    const installments = await Promise.all(
      querySnapshot.docs.map(async (docSnapshot) => {
        const data = docSnapshot.data();
        const customerDoc = await getDoc(doc(db, 'customers', data.customerId));
        const customerName = customerDoc.exists() ? customerDoc.data().name : 'عميل محذوف';
        
        return {
          id: docSnapshot.id,
          customerId: data.customerId,
          customerName,
          amount: data.amount,
          remainingAmount: data.remainingAmount,
          status: data.status,
          paymentDate: data.paymentDate?.toDate(),
          createdAt: data.createdAt?.toDate(),
        };
      })
    );
    
    return installments;
  }

  async createInstallment(customerId: string, amount: number): Promise<any> {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('المستخدم غير مسجل دخول');

    const customerDoc = await getDoc(doc(db, 'customers', customerId));
    const customerName = customerDoc.exists() ? customerDoc.data().name : 'عميل محذوف';

    const docRef = await addDoc(collection(db, 'installments'), {
      customerId,
      amount,
      remainingAmount: amount,
      status: 'pending',
      userId: currentUser.uid,
      createdAt: Timestamp.now(),
    });
    
    return {
      id: docRef.id,
      customerId,
      customerName,
      amount,
      remainingAmount: amount,
      status: 'pending',
      createdAt: new Date(),
    };
  }

  async updateInstallment(id: string, data: any): Promise<void> {
    const docRef = doc(db, 'installments', id);
    const updateData: any = {};
    
    if (data.amount !== undefined) updateData.amount = data.amount;
    if (data.remainingAmount !== undefined) updateData.remainingAmount = data.remainingAmount;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.paymentDate !== undefined) updateData.paymentDate = Timestamp.fromDate(data.paymentDate);
    
    await updateDoc(docRef, updateData);
  }

  async payInstallment(id: string, paymentAmount: number): Promise<void> {
    const docRef = doc(db, 'installments', id);
    const docSnapshot = await getDoc(docRef);
    
    if (!docSnapshot.exists()) throw new Error('القسط غير موجود');
    
    const data = docSnapshot.data();
    const remaining = data.remainingAmount - paymentAmount;
    
    await updateDoc(docRef, {
      remainingAmount: Math.max(0, remaining),
      paymentDate: Timestamp.now(),
      status: remaining <= 0 ? 'paid' : 'pending',
    });
  }

  async deleteInstallment(id: string): Promise<void> {
    await deleteDoc(doc(db, 'installments', id));
  }
}

export const firebaseService = new FirebaseService();
