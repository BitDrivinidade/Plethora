// screens/RoomsScreen.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  FlatList, 
  TouchableOpacity, 
  Alert,
  StyleSheet,
  Modal,
  ActivityIndicator
} from 'react-native';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  orderBy, 
  query, 
  serverTimestamp,
  updateDoc,
  doc,
  arrayUnion,
  arrayRemove,
  getDoc,
  deleteDoc
} from 'firebase/firestore';
import { db, auth } from '../firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';

export default function RoomsScreen({ navigation }) {
  const [rooms, setRooms] = useState([]);
  const [newRoom, setNewRoom] = useState('');
  const [loading, setLoading] = useState(false);
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [user, setUser] = useState(null);

  // Observa autenticação do usuário
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return unsubscribe;
  }, []);

  // Carrega salas em tempo real do Firebase
  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const unsubscribe = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).sort((a, b) => b.createdAt - a.createdAt);
      
      setRooms(roomsData);
      setLoading(false);
    }, (error) => {
      console.error('Erro ao carregar salas:', error);
      setLoading(false);
      Alert.alert('Erro', 'Não foi possível carregar as salas.');
    });

    return unsubscribe;
  }, [user]);

// screens/RoomsScreen.js (parte da criação de sala)
async function createRoom() {
  if (!newRoom.trim()) {
    Alert.alert('Atenção', 'Digite um tema para a sala.');
    return;
  }

  if (!user) {
    Alert.alert('Atenção', 'Você precisa estar logado para criar uma sala.');
    return;
  }

  setLoading(true);
  try {
    const roomData = {
      topic: newRoom.trim(),
      createdAt: serverTimestamp(),
      createdBy: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || user.email.split('@')[0]
      },
      participants: [], // Inicia com array vazio
      participantCount: 0, // Inicia com 0
      lastActivity: serverTimestamp(),
      isPublic: true
    };

    const docRef = await addDoc(collection(db, 'rooms'), roomData);
    
    setNewRoom('');
    setShowTopicModal(false);
    
    // Entrar automaticamente na sala criada
    navigation.navigate('RoomChat', { 
      room: { id: docRef.id, ...roomData },
      username: user.displayName || user.email.split('@')[0]
    });
    
  } catch (error) {
    console.error('Erro ao criar sala:', error);
    Alert.alert('Erro', 'Não foi possível criar a sala.');
  } finally {
    setLoading(false);
  }
}

  async function joinRoom(room) {
    if (!user) {
      Alert.alert('Atenção', 'Você precisa estar logado para entrar em uma sala.');
      return;
    }

    navigation.navigate('RoomChat', { 
      room, 
      username: user.displayName || user.email.split('@')[0] 
    });
  }

  async function deleteRoom(roomId, roomCreator) {
    if (!user || user.uid !== roomCreator) {
      Alert.alert('Ação não permitida', 'Apenas o criador da sala pode excluí-la.');
      return;
    }

    Alert.alert(
      'Excluir Sala',
      'Tem certeza que deseja excluir esta sala? Todos os dados serão perdidos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Excluir', 
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'rooms', roomId));
            } catch (error) {
              console.error('Erro ao excluir sala:', error);
              Alert.alert('Erro', 'Não foi possível excluir a sala.');
            }
          }
        }
      ]
    );
  }

  function formatDate(timestamp) {
    if (!timestamp) return 'Agora mesmo';
    
    const date = timestamp.toDate();
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Agora mesmo';
    if (diffMins < 60) return `${diffMins} min atrás`;
    if (diffHours < 24) return `${diffHours} h atrás`;
    if (diffDays === 1) return 'Ontem';
    return `${diffDays} dias atrás`;
  }

  const canDeleteRoom = (roomCreator) => {
    return user && user.uid === roomCreator;
  };

  const renderRoom = ({ item }) => (
    <TouchableOpacity
      onPress={() => joinRoom(item)}
      onLongPress={() => canDeleteRoom(item.createdBy.uid) && deleteRoom(item.id, item.createdBy.uid)}
      style={styles.roomCard}
    >
      <View style={styles.roomHeader}>
        <Text style={styles.roomTopic} numberOfLines={2}>{item.topic}</Text>
        {canDeleteRoom(item.createdBy.uid) && (
          <TouchableOpacity 
            onPress={() => deleteRoom(item.id, item.createdBy.uid)}
            style={styles.deleteButton}
          >
            <Ionicons name="trash-outline" size={16} color="#dc2626" />
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.roomDetails}>
        <View style={styles.detailItem}>
          <Ionicons name="person-outline" size={14} color="#666" />
          <Text style={styles.detailText}>{item.createdBy.displayName}</Text>
        </View>
        
        <View style={styles.detailItem}>
          <Ionicons name="people-outline" size={14} color="#666" />
          <Text style={styles.detailText}>{item.participantCount || 0} participantes</Text>
        </View>
        
        <View style={styles.detailItem}>
          <Ionicons name="time-outline" size={14} color="#666" />
          <Text style={styles.detailText}>{formatDate(item.createdAt)}</Text>
        </View>
      </View>

      <View style={styles.joinButton}>
        <Text style={styles.joinButtonText}>
          {user ? 'Entrar no Debate' : 'Fazer Login para Entrar'}
        </Text>
        <Ionicons name="chevron-forward" size={16} color='#1e274eff' />
      </View>
    </TouchableOpacity>
  );

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🏛️ Salas de Debate</Text>
          <Text style={styles.headerSubtitle}>Conecte-se para participar</Text>
        </View>
        
        <View style={styles.loginRequired}>
          <Ionicons name="log-in-outline" size={80} color='#1e274eff' />
          <Text style={styles.loginRequiredTitle}>Login Necessário</Text>
          <Text style={styles.loginRequiredText}>
            Faça login para ver e participar das salas de debate públicas
          </Text>
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginButtonText}>Fazer Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        
      </View>

      {/* Botão Criar Nova Sala */}
      <View style={styles.createSection}>
        <TouchableOpacity 
          style={styles.createButton}
          onPress={() => setShowTopicModal(true)}
        >
          <Ionicons name="add-circle" size={24} color="white" />
          <Text style={styles.createButtonText}>Criar Nova Sala</Text>
        </TouchableOpacity>
      </View>

      {/* Lista de Salas */}
      <View style={styles.roomsSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Salas Públicas</Text>
          <Text style={styles.roomCount}>{rooms.length} salas</Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color='#1e274eff' />
            <Text style={styles.loadingText}>Carregando salas...</Text>
          </View>
        ) : rooms.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubble-ellipses-outline" size={60} color="#ccc" />
            <Text style={styles.emptyStateTitle}>Nenhuma sala pública</Text>
            <Text style={styles.emptyStateText}>
              Seja o primeiro a criar uma sala de debate!
            </Text>
          </View>
        ) : (
          <FlatList
            data={rooms}
            renderItem={renderRoom}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.roomsList}
          />
        )}
      </View>

      {/* Modal para criar sala */}
      <Modal
        visible={showTopicModal}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Criar Nova Sala</Text>
            <Text style={styles.modalSubtitle}>
              Digite o tema para o debate público
            </Text>
            
            <TextInput
              placeholder="Ex: Inteligência Artificial no futuro da educação..."
              placeholderTextColor="#999"
              value={newRoom}
              onChangeText={setNewRoom}
              style={styles.modalInput}
              multiline
              numberOfLines={3}
              autoFocus
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={() => {
                  setShowTopicModal(false);
                  setNewRoom('');
                }}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalConfirmButton, (!newRoom.trim() || loading) && styles.buttonDisabled]}
                onPress={createRoom}
                disabled={!newRoom.trim() || loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.modalConfirmText}>Criar Sala</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121213ff',
  },
  header: {
    backgroundColor: '#121213ff',
    paddingVertical: 30,
    paddingHorizontal: 20,
 
   
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginTop: 5,
  },
  loginRequired: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loginRequiredTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  loginRequiredText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  loginButton: {
    backgroundColor: '#1e274eff',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 12,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  createSection: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  createButton: {
    backgroundColor: '#1e274eff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 15,
    gap: 10,
    shadowColor: '#1e274eff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  roomsSection: {
    flex: 1,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  roomCount: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 20,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },
  roomsList: {
    paddingBottom: 20,
  },
  roomCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  roomTopic: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 10,
    lineHeight: 22,
  },
  deleteButton: {
    padding: 4,
  },
  roomDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#666',
  },
  joinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f0f4ff',
    padding: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#e0e7ff',
  },
  joinButtonText: {
    color: '#1e274eff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  modalInput: {
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
    marginBottom: 20,
    textAlignVertical: 'top',
    minHeight: 100,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  modalCancelText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  modalConfirmButton: {
    flex: 1,
    backgroundColor: '#1e274eff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#1e274eff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  modalConfirmText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});