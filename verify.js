// screens/EmailVerificationScreen.js
import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Alert,
  StyleSheet,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { auth } from '../firebaseConfig';
import { sendEmailVerification, reload, onAuthStateChanged } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';

export default function EmailVerificationScreen({ route, navigation }) {
  const { email, canResend } = route.params || {};
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [user, setUser] = useState(auth.currentUser);
  const [hasRedirected, setHasRedirected] = useState(false); // 🔥 EVITA LOOP
  const hasRedirectedRef = useRef(false); // 🔥 REF PARA EVITAR RACE CONDITIONS

  // Verificar status da verificação - CORRIGIDO
  useEffect(() => {
    if (hasRedirectedRef.current) return; // 🔥 IMPEDE MÚLTIPLAS EXECUÇÕES

    const interval = setInterval(async () => {
      if (user && !hasRedirectedRef.current) {
        try {
          await reload(user);
          if (user.emailVerified && !hasRedirectedRef.current) {
            hasRedirectedRef.current = true; // 🔥 MARCA COMO REDIRECIONADO
            setHasRedirected(true);
            
            console.log('Email verificado - redirecionando...');
            clearInterval(interval); // 🔥 PARA O INTERVALO
            
            // Pequeno delay para evitar conflitos
            setTimeout(() => {
              navigation.replace('Main'); // 🔥 USA REPLACE EM VEZ DE NAVIGATE
            }, 1000);
          }
        } catch (error) {
          console.log('Erro ao verificar email:', error);
        }
      }
    }, 3000); // Verifica a cada 3 segundos

    return () => clearInterval(interval);
  }, [user, navigation]);

  // Cooldown para reenvio
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const resendVerification = async () => {
    if (!user || resendCooldown > 0) return;
    
    setLoading(true);
    try {
      await sendEmailVerification(user);
      setResendCooldown(60); // 60 segundos de cooldown
      Alert.alert('Email Reenviado!', 'Verifique sua caixa de entrada.');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível reenviar o email.');
    } finally {
      setLoading(false);
    }
  };

  const checkVerification = async () => {
    if (hasRedirectedRef.current) return; // 🔥 EVITA MÚLTIPLOS CLICKS
    
    setLoading(true);
    try {
      await reload(user);
      if (user.emailVerified && !hasRedirectedRef.current) {
        hasRedirectedRef.current = true;
        setHasRedirected(true);
        
        console.log('Email verificado manualmente - redirecionando...');
        
        // Pequeno delay para evitar conflitos
        setTimeout(() => {
          navigation.replace('Main');
        }, 500);
      } else {
        Alert.alert('Ainda não verificado', 'O email ainda não foi confirmado.');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível verificar o status.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="mail-outline" size={80} color="#667eea" />
        </View>

        <Text style={styles.title}>Verifique seu Email</Text>
        
        <Text style={styles.subtitle}>
          Enviamos um link de verificação para:
        </Text>
        
        <Text style={styles.emailText}>{email || user?.email}</Text>

        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>O que fazer:</Text>
          <Text style={styles.instruction}>1. Verifique sua caixa de entrada</Text>
          <Text style={styles.instruction}>2. Clique no link de verificação</Text>
          <Text style={styles.instruction}>3. Volte para este app</Text>
          <Text style={styles.instruction}>4. Clique em "Já Verifiquei"</Text>
        </View>

        <TouchableOpacity 
          style={[styles.primaryButton, (loading || hasRedirected) && styles.buttonDisabled]}
          onPress={checkVerification}
          disabled={loading || hasRedirected}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.primaryButtonText}>
              {hasRedirected ? 'Redirecionando...' : 'Já Verifiquei'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.secondaryButton, (loading || resendCooldown > 0 || hasRedirected) && styles.buttonDisabled]}
          onPress={resendVerification}
          disabled={loading || resendCooldown > 0 || hasRedirected}
        >
          <Text style={styles.secondaryButtonText}>
            {resendCooldown > 0 
              ? `Reenviar em ${resendCooldown}s` 
              : 'Reenviar Email'
            }
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.backButton, hasRedirected && styles.buttonDisabled]}
          onPress={() => navigation.navigate('Login')}
          disabled={hasRedirected}
        >
          <Text style={styles.backButtonText}>Voltar para Login</Text>
        </TouchableOpacity>

        {hasRedirected && (
          <View style={styles.redirectingContainer}>
            <ActivityIndicator size="small" color="#667eea" />
            <Text style={styles.redirectingText}>Redirecionando para o app...</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f8f9fa',
    padding: 25,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 15,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 10,
  },
  emailText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#667eea',
    textAlign: 'center',
    marginBottom: 30,
  },
  instructions: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    marginBottom: 30,
    width: '100%',
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  instruction: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
    paddingLeft: 10,
  },
  primaryButton: {
    backgroundColor: '#667eea',
    borderRadius: 15,
    padding: 18,
    alignItems: 'center',
    width: '100%',
    marginBottom: 15,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: '#6c757d',
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    width: '100%',
    marginBottom: 15,
  },
  secondaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  backButton: {
    padding: 15,
  },
  backButtonText: {
    color: '#667eea',
    fontSize: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  redirectingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    gap: 10,
  },
  redirectingText: {
    color: '#667eea',
    fontSize: 14,
    fontWeight: '500',
  },
});