import { useState } from 'react';
import { View,Text,TextInput,TouchableOpacity,Alert,KeyboardAvoidingView,Platform,ScrollView,ActivityIndicator,StyleSheet,Image} from 'react-native';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import {  sendEmailVerification } from 'firebase/auth';
export default function Login({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // No topo do Login.js


  // screens/Login.js - FUNÇÃO handleLogin CORRIGIDA
async function handleLogin() {
  if (!email || !password) {
    Alert.alert('Erro', 'Por favor, preencha todos os campos.');
    return;
  }

  setLoading(true);

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // 🔥 VERIFICAÇÃO CRÍTICA: Bloquear login se email não estiver verificado
    if (!user.emailVerified) {
      // Faz logout imediatamente
      await auth.signOut();
      
      Alert.alert(
        'Email Não Verificado',
        `Você precisa verificar seu email antes de fazer login.
        
Enviamos um link de verificação para:
${user.email}

Por favor, verifique sua caixa de entrada e spam.`,
        [
          { 
            text: 'Reenviar Verificação', 
            onPress: async () => {
              try {
                await sendEmailVerification(user);
                navigation.navigate('EmailVerificationScreen', { 
                  email: user.email,
                  canResend: true 
                });
              } catch (error) {
                Alert.alert('Erro', 'Não foi possível reenviar o email.');
              }
            }
          },
          { 
            text: 'Entendi',
            onPress: () => navigation.navigate('EmailVerificationScreen', { 
              email: user.email,
              canResend: true 
            })
          }
        ]
      );
      return;
    }

    // 🔥 Só permite login se email estiver verificado
    Alert.alert('Sucesso', 'Login realizado com sucesso!');
    navigation.replace('Main');

  } catch (error) {
    console.log('Erro no login:', error);
    
    let errorMessage = 'Erro ao fazer login. Tente novamente.';
    
    switch (error.code) {
      case 'auth/invalid-credential':
        errorMessage = 'Email ou senha incorretos.';
        break;
      case 'auth/user-not-found':
        errorMessage = 'Nenhuma conta encontrada com este email.';
        break;
      case 'auth/wrong-password':
        errorMessage = 'Senha incorreta.';
        break;
      case 'auth/too-many-requests':
        errorMessage = 'Muitas tentativas. Tente novamente mais tarde.';
        break;
      case 'auth/network-request-failed':
        errorMessage = 'Erro de conexão. Verifique sua internet.';
        break;
      case 'auth/user-disabled':
        errorMessage = 'Esta conta foi desativada.';
        break;
    }
    
    Alert.alert('Erro no login', errorMessage);
  } finally {
    setLoading(false);
  }
}

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollView}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <View style={styles.logo}>
                            <Image 
                              source={require('../../assets/icon.png')} // 🔥 ALTERE O CAMINHO
                              style={styles.logo}
                              resizeMode="contain"
                            />
              </View>
            </View>
            <Text style={styles.title}>Plethora</Text>
            <Text style={styles.subtitle}>Faça login para continuar</Text>
          </View>

          {/* Form Container */}
          <View style={styles.formContainer}>
            
            {/* Email Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email</Text>
              <View style={styles.inputContainer}>
                
                <TextInput
                  placeholder="seu@email.com"
                  placeholderTextColor="#999"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={styles.textInput}
                  editable={!loading}
                />
              </View>
            </View>

            {/* Password Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Senha</Text>
              <View style={styles.inputContainer}>
                
                <TextInput
                  placeholder="Sua senha"
                  placeholderTextColor="#999"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  style={[styles.textInput, { flex: 1 }]}
                  editable={!loading}
                />
                <TouchableOpacity 
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                >
                  <Text style={styles.eyeIcon}>
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Login Button */}
            <TouchableOpacity 
              style={[
                styles.loginButton,
                loading && styles.loginButtonDisabled
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.loginButtonText}>Entrar</Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>ou</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Create Account */}
            <TouchableOpacity 
              onPress={() => navigation.navigate('Register')} 
              style={styles.createAccountButton}
              disabled={loading}
            >
              <Text style={styles.createAccountText}>
                Não tem uma conta? <Text style={styles.createAccountHighlight}>Criar conta</Text>
              </Text>
            </TouchableOpacity>

            {/* Forgot Password */}
            <TouchableOpacity 
              onPress={() => navigation.navigate('Reset')} 
              style={styles.forgotPasswordButton}
              disabled={loading}
            >
              <Text style={styles.forgotPasswordText}>
                Esqueceu sua senha?
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121213ff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 50,
    paddingHorizontal: 20,
  },
  logoContainer: {
    
  },
  logo: {
    width: 100,
    height: 100,
    backgroundColor: 'rgba(255,255,255,0.2)',
    
    justifyContent: 'center',
    alignItems: 'center',
    
   
  },
  logoText: {
    fontSize: 35,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    lineHeight: 22,
  },
  formContainer: {
    backgroundColor: 'white',
    borderRadius: 25,
    padding: 30,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 25,
    elevation: 15,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#121213ff',
    marginBottom: 8,
    marginLeft: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 15,
    paddingHorizontal: 15,
    borderWidth: 2,
    borderColor: '#e9ecef',
    height: 55,
  },
  inputIcon: {
    fontSize: 18,
    marginRight: 10,
    color: '#121213ff',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    paddingVertical: 8,
  },
  eyeButton: {
    padding: 5,
  },
  eyeIcon: {
    fontSize: 16,
  },
  loginButton: {
    backgroundColor: '#121213ff',
    borderRadius: 15,
    height: 55,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#121213ff',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 5,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 25,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e9ecef',
  },
  dividerText: {
    color: '#999',
    paddingHorizontal: 15,
    fontSize: 14,
    fontWeight: '500',
  },
  createAccountButton: {
    marginBottom: 15,
  },
  createAccountText: {
    color: '#666',
    fontSize: 16,
    textAlign: 'center',
  },
  createAccountHighlight: {
    color: '#667eea',
    fontWeight: 'bold',
  },
  forgotPasswordButton: {
    alignItems: 'center',
  },
  forgotPasswordText: {
    color: '#667eea',
    fontSize: 14,
    fontWeight: '500',
  },
});