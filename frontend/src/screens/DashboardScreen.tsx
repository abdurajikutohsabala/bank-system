import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, getApiErrorMessage } from '../api';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;

type BalanceResponse = {
  accountNumber: string;
  balance: string;
  currency: string;
};

export default function DashboardScreen({ navigation }: Props) {
  const [account, setAccount] = useState<BalanceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadBalance = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await api.get<BalanceResponse>('/api/account/balance');
      setAccount(response.data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Unable to load your balance.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadBalance();
    }, [loadBalance]),
  );

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('authToken');
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch {
      setErrorMessage('Could not clear the saved login. Please try again.');
    }
  };

  const formattedBalance = account
    ? Number(account.balance).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4,
      })
    : '0.00';

  return (
    <View style={styles.screen}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.eyebrow}>BANK SYSTEM</Text>
          <Text style={styles.title}>Dashboard</Text>
        </View>
        <Pressable
          onPress={handleLogout}
          style={styles.logoutButton}
          accessibilityRole="button"
        >
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Available balance</Text>
        {isLoading ? (
          <ActivityIndicator style={styles.loader} color="#FFFFFF" />
        ) : (
          <Text style={styles.balance}>
            {account?.currency ?? 'PHP'} {formattedBalance}
          </Text>
        )}
        <Text style={styles.accountNumber}>
          Account number: {account?.accountNumber ?? '—'}
        </Text>
      </View>

      {errorMessage ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable
            onPress={() => void loadBalance()}
            accessibilityRole="button"
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Text style={styles.sectionTitle}>Quick actions</Text>
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => navigation.navigate('Transfer')}
          accessibilityRole="button"
        >
          <Text style={styles.primaryButtonText}>Transfer Money</Text>
        </Pressable>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => void loadBalance()}
          disabled={isLoading}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryButtonText}>Refresh balance</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 24,
    paddingTop: 62,
    backgroundColor: '#F3F6FB',
  },
  topRow: {
    marginBottom: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    color: '#2364AA',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  title: {
    marginTop: 7,
    color: '#132238',
    fontSize: 30,
    fontWeight: '800',
  },
  logoutButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#D8E0EA',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  logoutText: {
    color: '#26364A',
    fontSize: 14,
    fontWeight: '700',
  },
  balanceCard: {
    minHeight: 190,
    justifyContent: 'center',
    padding: 24,
    borderRadius: 20,
    backgroundColor: '#145DA0',
    shadowColor: '#102A43',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  balanceLabel: {
    color: '#D7E8F8',
    fontSize: 15,
    fontWeight: '600',
  },
  balance: {
    marginTop: 12,
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },
  loader: {
    marginTop: 18,
    alignSelf: 'flex-start',
  },
  accountNumber: {
    marginTop: 18,
    color: '#D7E8F8',
    fontSize: 13,
  },
  errorBox: {
    marginTop: 18,
    padding: 15,
    borderRadius: 12,
    backgroundColor: '#FDECEC',
  },
  errorText: {
    color: '#9B1C1C',
    fontSize: 14,
  },
  retryText: {
    marginTop: 8,
    color: '#145DA0',
    fontSize: 14,
    fontWeight: '800',
  },
  actions: {
    marginTop: 32,
  },
  sectionTitle: {
    marginBottom: 14,
    color: '#26364A',
    fontSize: 18,
    fontWeight: '800',
  },
  primaryButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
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
  secondaryButton: {
    minHeight: 50,
    marginTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C8D4E2',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    color: '#145DA0',
    fontSize: 15,
    fontWeight: '700',
  },
});
