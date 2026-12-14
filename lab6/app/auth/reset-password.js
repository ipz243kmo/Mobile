import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from '../../context/AuthContext';

export default function ResetPasswordScreen({ onSwitchScreen }) {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [successText, setSuccessText] = useState('');

  const handleReset = async () => {
    setErrorText('');
    setSuccessText('');
    if (!email) {
      setErrorText('Введіть ваш email');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setSuccessText('Інструкції для скидання пароля відправлено на вашу електронну пошту.');
    } catch (error) {
      setErrorText(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Скидання пароля</Text>

      {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
      {successText ? <Text style={styles.success}>{successText}</Text> : null}

      <TextInput
        style={styles.input}
        placeholder="Ваш Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TouchableOpacity style={styles.button} onPress={handleReset} disabled={submitting}>
        <Text style={styles.buttonText}>{submitting ? 'Надсилання...' : 'Надіслати лист'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => onSwitchScreen('login')}>
        <Text style={styles.link}>Повернутися до входу</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  error: { color: '#D32F2F', marginBottom: 12, textAlign: 'center', fontWeight: '500' },
  success: { color: '#2E7D32', marginBottom: 12, textAlign: 'center', fontWeight: '500' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 12 },
  button: { backgroundColor: '#007AFF', padding: 14, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  link: { color: '#007AFF', fontSize: 14, marginTop: 20, textAlign: 'center' },
});