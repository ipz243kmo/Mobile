import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';

export default function ProfileScreen() {
  const { user, profile, updateUserProfile, logout, deleteAccountWithReauth } = useAuth();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [city, setCity] = useState('');
  const [saving, setSaving] = useState(false);

  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Стан для повторної автентифікації при видаленні акаунта
  const [reauthModalVisible, setReauthModalVisible] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [modalError, setModalError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setAge(profile.age ? String(profile.age) : '');
      setCity(profile.city || '');
    }
  }, [profile]);

  const handleSaveProfile = async () => {
    setStatusMessage({ type: '', text: '' });
    if (!name.trim() || !city.trim() || isNaN(Number(age)) || Number(age) <= 0) {
      setStatusMessage({
        type: 'error',
        text: 'Заповніть ім’я, місто та вкажіть коректний вік.',
      });
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile({ name, age, city });
      setStatusMessage({
        type: 'success',
        text: 'Дані профілю збережено у Cloud Firestore.',
      });
    } catch (error) {
      setStatusMessage({
        type: 'error',
        text: 'Помилка збереження: ' + error.message,
      });
    } finally {
      setSaving(false);
    }
  };

  // Відкриваємо модальне вікно підтвердження видалення
  const openDeleteModal = () => {
    setConfirmPassword('');
    setModalError('');
    setReauthModalVisible(true);
  };

  // Повторна автентифікація та остаточне видалення
  const handleFinalDelete = async () => {
    setModalError('');
    if (!confirmPassword) {
      setModalError('Введіть поточний пароль для підтвердження.');
      return;
    }

    setDeleting(true);
    try {
      await deleteAccountWithReauth(confirmPassword);
      setReauthModalVisible(false);
    } catch (error) {
      setModalError('Помилка: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.infoBox}>
        <Text style={styles.labelSmall}>Email:</Text>
        <Text style={styles.infoText}>{user?.email}</Text>
        <Text style={styles.labelSmall}>UID (ID документа Firestore):</Text>
        <Text style={styles.infoText}>{user?.uid}</Text>
      </View>

      <Text style={styles.sectionTitle}>Персональні дані</Text>

      {statusMessage.text ? (
        <Text
          style={[
            styles.statusText,
            statusMessage.type === 'error' ? styles.errorText : styles.successText,
          ]}
        >
          {statusMessage.text}
        </Text>
      ) : null}

      <Text style={styles.label}>Ім&apos;я</Text>
      <TextInput
        style={styles.input}
        placeholder="Введіть ім'я"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Вік</Text>
      <TextInput
        style={styles.input}
        placeholder="Введіть вік"
        keyboardType="numeric"
        value={age}
        onChangeText={setAge}
      />

      <Text style={styles.label}>Місто</Text>
      <TextInput
        style={styles.input}
        placeholder="Введіть місто"
        value={city}
        onChangeText={setCity}
      />

      <TouchableOpacity style={styles.saveButton} onPress={handleSaveProfile} disabled={saving}>
        <Text style={styles.buttonText}>{saving ? 'Збереження...' : 'Зберегти зміни'}</Text>
      </TouchableOpacity>

      <View style={styles.divider} />

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Вийти із системи</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteButton} onPress={openDeleteModal}>
        <Text style={styles.buttonText}>Видалити акаунт</Text>
      </TouchableOpacity>

      {/* Модальне вікно повторної автентифікації */}
      <Modal visible={reauthModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Видалення акаунта</Text>
            <Text style={styles.modalSubtitle}>
              Усі ваші дані буде видалено безповоротно. Для підтвердження введіть поточний пароль:
            </Text>

            {modalError ? <Text style={styles.modalError}>{modalError}</Text> : null}

            <TextInput
              style={styles.input}
              placeholder="Поточний пароль"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setReauthModalVisible(false)}
                disabled={deleting}
              >
                <Text style={styles.cancelBtnText}>Скасувати</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.confirmDeleteBtn]}
                onPress={handleFinalDelete}
                disabled={deleting}
              >
                <Text style={styles.buttonText}>{deleting ? 'Видалення...' : 'Видалити'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#fff', paddingTop: 40 },
  infoBox: { backgroundColor: '#f2f4f7', padding: 12, borderRadius: 8, marginBottom: 20 },
  labelSmall: { fontSize: 12, color: '#666' },
  infoText: { fontSize: 14, fontWeight: '600', marginBottom: 6, color: '#111' },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 14 },
  statusText: { marginBottom: 12, fontWeight: '500', textAlign: 'center' },
  errorText: { color: '#D32F2F' },
  successText: { color: '#2E7D32' },
  label: { fontSize: 14, fontWeight: '500', marginBottom: 4, color: '#333' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 14 },
  saveButton: { backgroundColor: '#007AFF', padding: 14, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  divider: { height: 1, backgroundColor: '#e5e5e5', marginVertical: 24 },
  logoutButton: {
    borderWidth: 1,
    borderColor: '#007AFF',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  logoutText: { color: '#007AFF', fontWeight: '600', fontSize: 16 },
  deleteButton: { backgroundColor: '#FF3B30', padding: 14, borderRadius: 8, alignItems: 'center' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 12, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  modalSubtitle: { fontSize: 14, color: '#555', marginBottom: 14 },
  modalError: { color: '#D32F2F', marginBottom: 10, fontWeight: '500' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
  cancelBtn: { backgroundColor: '#e5e5ea' },
  cancelBtnText: { color: '#111', fontWeight: '600' },
  confirmDeleteBtn: { backgroundColor: '#FF3B30' },
});