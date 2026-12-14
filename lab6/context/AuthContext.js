import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FIREBASE_CONFIG } from '../config/firebase';

const AuthContext = createContext({});
const STORAGE_KEY = '@firebase_user_session';

const AUTH_URL = 'https://identitytoolkit.googleapis.com/v1/accounts';
const FIRESTORE_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/users`;

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const currentUser = JSON.parse(saved);
          setUser(currentUser);
          await fetchUserProfile(currentUser.uid, currentUser.idToken);
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error('Помилка відновлення сесії:', error);
      } finally {
        setLoading(false);
      }
    };

   restoreSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchUserProfile = async (uid, customToken) => {
    if (!uid) return;
    const token = customToken || user?.idToken;
    try {
      const response = await fetch(`${FIRESTORE_URL}/${uid}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.fields) {
          setProfile({
            name: data.fields.name?.stringValue || '',
            age: Number(data.fields.age?.integerValue ?? data.fields.age?.doubleValue ?? 0),
            city: data.fields.city?.stringValue || '',
          });
          return;
        }
      }
      setProfile({ name: '', age: '', city: '' });
    } catch (error) {
      console.error('Помилка завантаження профілю:', error);
    }
  };

  const register = async (email, password) => {
    const response = await fetch(`${AUTH_URL}:signUp?key=${FIREBASE_CONFIG.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Помилка реєстрації');
    }

    const newUser = {
      uid: data.localId,
      email: data.email,
      idToken: data.idToken,
    };

    await fetch(`${FIRESTORE_URL}/${newUser.uid}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${newUser.idToken}`,
      },
      body: JSON.stringify({
        fields: {
          name: { stringValue: '' },
          age: { integerValue: '0' },
          city: { stringValue: '' },
        },
      }),
    });

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newUser));
    setUser(newUser);
    setProfile({ name: '', age: 0, city: '' });
    return { user: newUser };
  };

  const login = async (email, password) => {
    const response = await fetch(`${AUTH_URL}:signInWithPassword?key=${FIREBASE_CONFIG.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Невірний email або пароль');
    }

    const loggedUser = {
      uid: data.localId,
      email: data.email,
      idToken: data.idToken,
    };

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(loggedUser));
    setUser(loggedUser);
    await fetchUserProfile(loggedUser.uid, loggedUser.idToken);
    return { user: loggedUser };
  };

  const logout = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setProfile(null);
  };

  const resetPassword = async (email) => {
    const response = await fetch(`${AUTH_URL}:sendOobCode?key=${FIREBASE_CONFIG.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Не вдалося надіслати лист для скидання пароля');
    }
  };

  const updateUserProfile = async (data) => {
    if (!user?.uid) throw new Error('Користувач не авторизований');

    const payload = {
      name: data.name.trim(),
      age: Number(data.age),
      city: data.city.trim(),
    };

    const response = await fetch(`${FIRESTORE_URL}/${user.uid}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.idToken}`,
      },
      body: JSON.stringify({
        fields: {
          name: { stringValue: payload.name },
          age: { integerValue: String(payload.age) },
          city: { stringValue: payload.city },
        },
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || 'Помилка збереження профілю');
    }

    setProfile(payload);
  };

  const deleteAccountWithReauth = async (currentPassword) => {
    if (!user || !user.email) {
      throw new Error('Користувач не знайдений');
    }

    const reauthResponse = await fetch(`${AUTH_URL}:signInWithPassword?key=${FIREBASE_CONFIG.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        password: currentPassword,
        returnSecureToken: true,
      }),
    });
    const reauthData = await reauthResponse.json();
    if (!reauthResponse.ok) {
      throw new Error('Невірний поточний пароль');
    }

    const freshToken = reauthData.idToken;

    await fetch(`${FIRESTORE_URL}/${user.uid}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${freshToken}` },
    });

    const deleteResponse = await fetch(`${AUTH_URL}:delete?key=${FIREBASE_CONFIG.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: freshToken }),
    });
    if (!deleteResponse.ok) {
      throw new Error('Помилка видалення акаунта');
    }

    await logout();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        register,
        login,
        logout,
        resetPassword,
        updateUserProfile,
        deleteAccountWithReauth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};