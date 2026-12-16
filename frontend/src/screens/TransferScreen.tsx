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

type Props = NativeStackScreenProps<RootStackParamList, 'Transfer'>;

type TransferResponse = {
  message: string;
  transaction: {
    referenceCode: string;
    amount: string;
  };
};

export default function TransferScreen({ navigation }: Props) {
  const [toAccountNumber, setToAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleTransfer = async () => {
    const trimmedAccountNumber = toAccountNumber.trim();
    const trimmedAmount = amount.trim();

    if (!trimmedAccountNumber || !trimmedAmount) {
      Alert.alert('Missing details', 'Enter the recipient account number and amount.');
      return;
    }

    const numericAmount = Number(trimmedAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      Alert.alert('Invalid amount', 'Enter an amount greater than zero.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.post<TransferResponse>('/api/transfer', {
        toAccountNumber: trimmedAccountNumber,
        amount: trimmedAmount,
      });

      Alert.alert(
        'Transfer successful',
        `${response.data.message}\nReference: ${response.data.transaction.referenceCode}`,
        [{ text: 'Done', onPress: () => navigation.goBack() }],
      );
      setToAccountNumber('');
      setAmount('');
    } catch (error) {
      Alert.alert('Transfer failed', getApiErrorMessage(error, 'Please try again.'));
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
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>‹  Back to dashboard</Text>
        </Pressable>

        <Text style={styles.eyebrow}>PAYMENTS</Text>
        <Text style={styles.title}>Transfer money</Text>
        <Text style={styles.subtitle}>
          Enter the destination account and the amount to send.
        </Text>

        <Text style={styles.label}>Recipient account number</Text>
        <TextInput
          style={styles.input}
          value={toAccountNumber}
          onChangeText={setToAccountNumber}
          placeholder="Account number"
          placeholderTextColor="#8A94A6"
          keyboardType="number-pad"
          autoCapitalize="none"
          accessibilityLabel="Recipient account number"
        />

        <Text style={styles.label}>Amount (PHP)</Text>
        <TextInput
          style={styles.input}
          value={amount}
          onChangeText={setAmount}
          placeholder="0.00"
          placeholderTextColor="#8A94A6"
          keyboardType="decimal-pad"
          accessibilityLabel="Transfer amount"
        />

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            (pressed || isLoading) && styles.buttonPressed,
          ]}
          onPress={handleTransfer}
          disabled={isLoading}
          accessibilityRole="button"
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Send transfer</Text>
          )}
        </Pressable>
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
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  backText: {
    color: '#145DA0',
    fontSize: 14,
    fontWeight: '700',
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
    fontSize: 29,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 26,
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
    marginBottom: 18,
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
    marginTop: 8,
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
});
