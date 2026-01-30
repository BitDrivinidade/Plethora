// screens/CadastroScreen.js
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import { Ionicons } from '@expo/vector-icons';

export default function Register({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Função para validar formato do email
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Função para verificar domínio de email válido
  const hasValidDomain = (email) => {
    const invalidDomains = [
      'tempmail.com', 'fake.com', 'example.com', 'test.com',
      'mailinator.com', 'guerrillamail.com', '10minutemail.com'
    ];
    
    const domain = email.split('@')[1];
    return !invalidDomains.includes(domain?.toLowerCase());
  };

  async function handleSignup() {
    // Validações básicas
    if (!email || !password || !confirmPassword || !displayName) {
      Alert.alert('Erro', 'Por favor, preencha todos os campos.');
      return;
    }

    if (!isValidEmail(email)) {
      Alert.alert('Erro', 'Por favor, insira um email válido.');
      return;
    }

    if (!hasValidDomain(email)) {
      Alert.alert('Email Temporário', 'Por favor, use um email permanente para verificação.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Erro', 'As senhas não coincidem.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Erro', 'A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (displayName.length < 2) {
      Alert.alert('Erro', 'O nome deve ter pelo menos 2 caracteres.');
      return;
    }

    setLoading(true);

    try {
      // Criar usuário no Firebase
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Atualizar perfil com display name
      await updateProfile(user, {
        displayName: displayName.trim()
      });

      // Enviar email de verificação
      await sendEmailVerification(user);
      
      setEmailSent(true);
      
      Alert.alert(
        'Verificação Necessária', 
        `Enviamos um email de verificação para ${email}. 
        
Por favor, verifique sua caixa de entrada e clique no link para ativar sua conta.`,
        [
          { 
            text: 'Entendi', 
            onPress: () => {
              // Não navega automaticamente - usuário precisa verificar email primeiro
              navigation.navigate('EmailVerificationScreen', { 
                email, 
                canResend: true 
              });
            }
          }
        ]
      );

    } catch (error) {
      console.log('Erro no cadastro:', error);
      
      let errorMessage = 'Erro ao criar conta. Tente novamente.';
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'Este email já está em uso.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Email inválido.';
          break;
        case 'auth/weak-password':
          errorMessage = 'Senha muito fraca. Use pelo menos 6 caracteres.';
          break;
        case 'auth/network-request-failed':
          errorMessage = 'Erro de conexão. Verifique sua internet.';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Muitas tentativas. Tente novamente mais tarde.';
          break;
      }
      
      Alert.alert('Erro no cadastro', errorMessage);
    } finally {
      setLoading(false);
    }
  }

  // Função para reenviar verificação
  const resendVerification = async () => {
    if (!auth.currentUser) return;
    
    setLoading(true);
    try {
      await sendEmailVerification(auth.currentUser);
      Alert.alert('Sucesso', 'Email de verificação reenviado!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível reenviar o email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Criar Conta</Text>
        </View>

        <View style={styles.formContainer}>
          {/* Nome */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome de Usuário</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color="#667eea" style={styles.inputIcon} />
              <TextInput
                placeholder="Seu nome de exibição"
                placeholderTextColor="#999"
                value={displayName}
                onChangeText={setDisplayName}
                style={styles.textInput}
                autoCapitalize="words"
                editable={!loading}
              />
            </View>
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color="#667eea" style={styles.inputIcon} />
              <TextInput
                placeholder="seu@email.com"
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                style={styles.textInput}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                editable={!loading}
              />
            </View>
            {email && !isValidEmail(email) && (
              <Text style={styles.errorText}>Formato de email inválido</Text>
            )}
          </View>

          {/* Senha */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Senha</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#667eea" style={styles.inputIcon} />
              <TextInput
                placeholder="Mínimo 6 caracteres"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                style={styles.textInput}
                editable={!loading}
              />
            </View>
            {password && password.length < 6 && (
              <Text style={styles.errorText}>Mínimo 6 caracteres</Text>
            )}
          </View>

          {/* Confirmar Senha */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirmar Senha</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#667eea" style={styles.inputIcon} />
              <TextInput
                placeholder="Digite novamente sua senha"
                placeholderTextColor="#999"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                style={styles.textInput}
                editable={!loading}
              />
            </View>
            {confirmPassword && password !== confirmPassword && (
              <Text style={styles.errorText}>Senhas não coincidem</Text>
            )}
          </View>

          {/* Botão de Cadastro */}
          <TouchableOpacity 
            style={[styles.primaryButton, loading && styles.buttonDisabled]}
            onPress={handleSignup}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.primaryButtonText}>Criar Conta</Text>
            )}
          </TouchableOpacity>

          {/* Link para Login */}
          <TouchableOpacity 
            onPress={() => navigation.navigate('Login')} 
            style={styles.loginLink}
            disabled={loading}
          >
            <Text style={styles.loginLinkText}>
              Já tem uma conta? <Text style={styles.loginLinkHighlight}>Fazer login</Text>
            </Text>
          </TouchableOpacity>

          {/* Informações sobre verificação */}
          
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121213ff',
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: '#121213ff',
    paddingVertical: 40,
    paddingTop:100,
    paddingHorizontal: 20,
 
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginTop: 8,
  },
  formContainer: {
    flex: 1,
    padding: 25,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffffff',
    marginBottom: 8,
    marginLeft: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 15,
    paddingHorizontal: 15,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    paddingVertical: 15,
  },
  errorText: {
    color: '#dc3545',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 5,
  },
  primaryButton: {
    backgroundColor: '#1e274eff',
    borderRadius: 15,
    padding: 18,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  loginLink: {
    alignItems: 'center',
    marginBottom: 20,
  },
  loginLinkText: {
    fontSize: 16,
    color: '#666',
  },
  loginLinkHighlight: {
    color: '#ffffffff',
    fontWeight: 'bold',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#e7f3ff',
    padding: 15,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#667eea',
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});