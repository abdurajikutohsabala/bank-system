import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, getApiErrorMessage } from '../api';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing details', 'Email and password are required.');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Password too short', 'Use at least 8 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const payload: { email: string; password: string; phone?: string } = {
        email: email.trim(),
        password,
      };
      if (phone.trim()) {
        payload.phone = phone.trim();
      }

      await api.post('/api/auth/register', payload);
      Alert.alert('Account created', 'You can now log in.', [
        {
          text: 'Continue',
          onPress: () => navigation.replace('Login'),
        },
      ]);
    } catch (error) {
      Alert.alert('Registration failed', getApiErrorMessage(error, 'Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.eyebrow}>BANK SYSTEM</Text>
        <Text style={styles.title}>Create account</Text>
        <Text style={styles.subtitle}>Your new bank account starts here.</Text>

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor="#8A94A6"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="emailAddress"
          accessibilityLabel="Email"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="At least 8 characters"
          placeholderTextColor="#8A94A6"
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
          accessibilityLabel="Password"
        />

        <Text style={styles.label}>Phone (optional)</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          placeholder="09171234567"
          placeholderTextColor="#8A94A6"
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          accessibilityLabel="Phone"
        />

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            (pressed || isLoading) && styles.buttonPressed,
          ]}
          onPress={handleRegister}
          disabled={isLoading}
          accessibilityRole="button"
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Create account</Text>
          )}
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already registered?</Text>
          <Pressable onPress={() => navigation.navigate('Login')}>
            <Text style={styles.link}> Log in</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F3F6FB',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: 26,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#102A43',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  eyebrow: {
    color: '#2364AA',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  title: {
    marginTop: 12,
    color: '#132238',
    fontSize: 30,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 24,
    color: '#66758A',
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    marginBottom: 8,
    color: '#26364A',
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    height: 52,
    marginBottom: 16,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#D8E0EA',
    borderRadius: 11,
    color: '#132238',
    backgroundColor: '#FFFFFF',
    fontSize: 16,
  },
  primaryButton: {
    minHeight: 52,
    marginTop: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: '#145DA0',
  },
  buttonPressed: {
    opacity: 0.75,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  footer: {
    marginTop: 22,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  footerText: {
    color: '#66758A',
    fontSize: 14,
  },
  link: {
    color: '#145DA0',
    fontSize: 14,
    fontWeight: '800',
  },
});
