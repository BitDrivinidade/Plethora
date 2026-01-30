// screens/HomeScreen.js
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity, Alert } from 'react-native';
import { signOut, deleteUser, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { auth, db } from '../firebaseConfig';
import { deleteDoc, doc, collection, query, where, getDocs, writeBatch } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import AntDesign from '@expo/vector-icons/AntDesign';

export default function ProfileScreen({ navigation }) {
  const handleLogout = () => {
    Alert.alert(
      'Sair',
      'Tem certeza que deseja sair da sua conta?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
              navigation.replace('Login');
            } catch (error) {
              console.log('Erro ao fazer logout:', error);
              Alert.alert('Erro', 'Não foi possível fazer logout.');
            }
          },
        },
      ]
    );
  };

  // Função para eliminar todos os dados do usuário
  const deleteUserData = async (userId) => {
    try {
      const batch = writeBatch(db);

      // 1. Deletar salas criadas pelo usuário
      const roomsQuery = query(
        collection(db, 'rooms'),
        where('createdBy.uid', '==', userId)
      );
      const roomsSnapshot = await getDocs(roomsQuery);
      
      for (const roomDoc of roomsSnapshot.docs) {
        // Deletar todas as mensagens da sala
        const messagesQuery = query(collection(db, 'rooms', roomDoc.id, 'messages'));
        const messagesSnapshot = await getDocs(messagesQuery);
        
        messagesSnapshot.forEach((messageDoc) => {
          batch.delete(messageDoc.ref);
        });
        
        // Deletar a sala
        batch.delete(roomDoc.ref);
      }

      // 2. Remover usuário de participantes de outras salas
      const allRoomsQuery = query(collection(db, 'rooms'));
      const allRoomsSnapshot = await getDocs(allRoomsQuery);
      
      for (const roomDoc of allRoomsSnapshot.docs) {
        const roomData = roomDoc.data();
        if (roomData.participants) {
          const updatedParticipants = roomData.participants.filter(
            participant => participant.uid !== userId
          );
          
          if (updatedParticipants.length !== roomData.participants.length) {
            batch.update(roomDoc.ref, {
              participants: updatedParticipants,
              participantCount: updatedParticipants.length
            });
          }
        }
      }

      await batch.commit();
      console.log('Dados do usuário deletados com sucesso');
    } catch (error) {
      console.error('Erro ao deletar dados do usuário:', error);
      throw new Error('Não foi possível deletar todos os dados');
    }
  };

  // Função principal para eliminar conta
  const handleDeleteAccount = () => {
    Alert.alert(
      'Eliminar Conta',
      'Esta ação é IRREVERSÍVEL. Todos os seus dados serão permanentemente apagados.\n\nTem certeza absoluta?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Continuar',
          style: 'destructive',
          onPress: () => showPasswordConfirmation(),
        },
      ]
    );
  };

  // Confirmação com senha
  const showPasswordConfirmation = () => {
    Alert.prompt(
      'Confirmação Final',
      'Digite sua senha para confirmar a eliminação da conta:',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'ELIMINAR CONTA',
          style: 'destructive',
          onPress: async (password) => {
            if (!password) {
              Alert.alert('Erro', 'Por favor, digite sua senha.');
              return;
            }
            await confirmAccountDeletion(password);
          },
        },
      ],
      'secure-text'
    );
  };

  // Confirmação final e eliminação
  const confirmAccountDeletion = async (password) => {
    const user = auth.currentUser;
    
    if (!user) {
      Alert.alert('Erro', 'Usuário não encontrado.');
      return;
    }

    try {
      // 1. Reautenticar o usuário
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);

      // 2. Mostrar loading
      Alert.alert(
        'Processando...',
        'Eliminando sua conta e todos os dados. Esta operação pode levar alguns segundos.',
        [],
        { cancelable: false }
      );

      // 3. Deletar dados do Firestore
      await deleteUserData(user.uid);

      // 4. Deletar conta do Authentication
      await deleteUser(user);

      // 5. Sucesso
      Alert.alert(
        'Conta Eliminada',
        'Sua conta e todos os dados foram permanentemente eliminados.',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.replace('Login');
            },
          },
        ]
      );

    } catch (error) {
      console.error('Erro ao eliminar conta:', error);
      
      let errorMessage = 'Erro ao eliminar conta. Tente novamente.';
      
      switch (error.code) {
        case 'auth/wrong-password':
          errorMessage = 'Senha incorreta.';
          break;
        case 'auth/requires-recent-login':
          errorMessage = 'Por favor, faça login novamente antes de eliminar a conta.';
          break;
        case 'auth/network-request-failed':
          errorMessage = 'Erro de conexão. Verifique sua internet.';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Muitas tentativas. Tente novamente mais tarde.';
          break;
      }
      
      Alert.alert('Erro', errorMessage);
    }
  };

  const user = auth.currentUser;

  return (
    <View style={styles.screenContainer}>
      <StatusBar barStyle="light-content" backgroundColor="#121213" />
      
      {/* Header do Perfil */}
      <View style={styles.profileHeader}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatar}>
            {user?.email?.charAt(0).toUpperCase() || 'U'}
          </Text>
        </View>
        <Text style={styles.userEmail}>{user?.email}</Text>
        <Text style={styles.welcomeText}>Bem-vindo ao Plethora</Text>
      </View>

      {/* Botão de Logout */}
      <TouchableOpacity 
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <Ionicons name="log-out-outline" size={20} color="#fff" />
        <Text style={styles.logoutButtonText}>Sair da Conta</Text>
      </TouchableOpacity>

      {/* Botão de Eliminar Conta */}
      <TouchableOpacity 
        style={styles.deleteAccountButton}
        onPress={handleDeleteAccount}
      >
        <Ionicons name="trash-outline" size={20} color="#fff" />
        <Text style={styles.deleteAccountButtonText}>Eliminar Conta</Text>
      </TouchableOpacity>

      {/* Informações importantes */}
      <View style={styles.warningBox}>
        <Ionicons name="warning-outline" size={16} color="#ff6b6b" />
        <Text style={styles.warningText}>
          Eliminar a conta apaga permanentemente todos os seus dados
        </Text>
      </View>

      {/* Versão do App */}
      <Text style={styles.versionText}>Criado Por Pedro Gongo</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#121213',
    paddingHorizontal: 20,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingTop: 80,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
    marginBottom: 20,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    backgroundColor: '#667eea',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  avatar: {
    fontSize: 30,
    color: 'white',
    fontWeight: 'bold',
  },
  userEmail: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 5,
  },
  welcomeText: {
    fontSize: 14,
    color: '#888',
  },
  logoutButton: {
    backgroundColor: '#dc3545',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#dc3545',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  deleteAccountButton: {
    backgroundColor: '#6c757d',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#495057',
  },
  deleteAccountButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    padding: 15,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#ff6b6b',
    marginBottom: 20,
    gap: 10,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#ff6b6b',
    lineHeight: 16,
  },
  versionText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    marginTop: 'auto',
    marginBottom: 20,
  },
});