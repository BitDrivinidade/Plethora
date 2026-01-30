// screens/RoomChatScreen.js
import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  FlatList, 
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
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

export default function RoomChat({ route, navigation }) {
  const { room, username } = route.params;
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [user, setUser] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [hasJoined, setHasJoined] = useState(false);
  const flatListRef = useRef(null);

  // Observa autenticação do usuário
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return unsubscribe;
  }, []);

  // Carrega mensagens em tempo real
  useEffect(() => {
    if (!room?.id) return;

    const messagesQuery = query(
      collection(db, 'rooms', room.id, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
      const messagesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(messagesData);
      
      // Scroll para baixo quando novas mensagens chegarem
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }, (error) => {
      console.error('Erro ao carregar mensagens:', error);
      Alert.alert('Erro', 'Não foi possível carregar as mensagens.');
    });

    return unsubscribe;
  }, [room?.id]);

  // Atualiza contador de participantes
  useEffect(() => {
    if (!room?.id) return;

    const roomRef = doc(db, 'rooms', room.id);
    const unsubscribe = onSnapshot(roomRef, (docSnap) => {
      if (docSnap.exists()) {
        const roomData = docSnap.data();
        setParticipants(roomData.participants || []);
      }
    });

    return unsubscribe;
  }, [room?.id]);

  // Entrar na sala quando o usuário estiver autenticado
  useEffect(() => {
    if (user && !hasJoined) {
      joinRoom();
    }
  }, [user, hasJoined]);

 async function joinRoom() {
  if (!user || hasJoined) return;

  try {
    const roomRef = doc(db, 'rooms', room.id);
    const userData = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || user.email.split('@')[0],
      joinedAt: new Date().toISOString()
    };

    // Primeiro verifica os participantes atuais
    const roomSnap = await getDoc(roomRef);
    const currentParticipants = roomSnap.data()?.participants || [];
    
    // Verifica se o usuário já está na sala
    const alreadyJoined = currentParticipants.some(p => p.uid === user.uid);
    if (alreadyJoined) {
      setHasJoined(true);
      return;
    }

    // Adiciona o usuário aos participantes
    await updateDoc(roomRef, {
      participants: arrayUnion(userData),
      lastActivity: serverTimestamp()
    });

    // Atualiza o contador baseado no array real
    const newParticipantCount = currentParticipants.length + 1;
    await updateDoc(roomRef, {
      participantCount: newParticipantCount
    });

    // Adiciona mensagem de entrada
    await addDoc(collection(db, 'rooms', room.id, 'messages'), {
      text: `${userData.displayName} entrou na sala`,
      type: 'system',
      createdAt: serverTimestamp()
    });

    setHasJoined(true);

  } catch (error) {
    console.error('Erro ao entrar na sala:', error);
    Alert.alert('Erro', 'Não foi possível entrar na sala.');
  }
}

async function leaveRoom() {
  if (!user || !hasJoined) return;

  try {
    const roomRef = doc(db, 'rooms', room.id);
    const userData = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || user.email.split('@')[0],
      joinedAt: new Date().toISOString()
    };

    // Primeiro verifica os participantes atuais
    const roomSnap = await getDoc(roomRef);
    const currentParticipants = roomSnap.data()?.participants || [];
    
    // Remove o usuário dos participantes
    await updateDoc(roomRef, {
      participants: arrayRemove(userData),
      lastActivity: serverTimestamp()
    });

    // Atualiza o contador baseado no array real
    const newParticipantCount = Math.max(0, currentParticipants.length - 1);
    await updateDoc(roomRef, {
      participantCount: newParticipantCount
    });

    // Adiciona mensagem de saída
    await addDoc(collection(db, 'rooms', room.id, 'messages'), {
      text: `${userData.displayName} saiu da sala`,
      type: 'system',
      createdAt: serverTimestamp()
    });

  } catch (error) {
    console.error('Erro ao sair da sala:', error);
  }
}


  async function sendMessage() {
    if (!newMessage.trim() || !user || sending) return;

    setSending(true);
    try {
      const messageData = {
        text: newMessage.trim(),
        type: 'user',
        createdAt: serverTimestamp(),
        user: {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || user.email.split('@')[0]
        }
      };

      await addDoc(collection(db, 'rooms', room.id, 'messages'), messageData);
      
      // Atualiza última atividade da sala
      await updateDoc(doc(db, 'rooms', room.id), {
        lastActivity: serverTimestamp()
      });

      setNewMessage('');
      
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      Alert.alert('Erro', 'Não foi possível enviar a mensagem.');
    } finally {
      setSending(false);
    }
  }

  function formatTime(timestamp) {
    if (!timestamp) return '';
    try {
      const date = timestamp.toDate();
      return date.toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } catch (error) {
      return '';
    }
  }

  function isMyMessage(messageUser) {
    return user && messageUser?.uid === user.uid;
  }

  const renderMessage = ({ item }) => {
    if (item.type === 'system') {
      return (
        <View style={styles.systemMessage}>
          <Text style={styles.systemMessageText}>{item.text}</Text>
          <Text style={styles.systemMessageTime}>
            {formatTime(item.createdAt)}
          </Text>
        </View>
      );
    }

    const myMessage = isMyMessage(item.user);
    
    return (
      <View style={[
        styles.messageBubble,
        myMessage ? styles.myMessage : styles.otherMessage
      ]}>
        {!myMessage && (
          <Text style={styles.senderName}>
            {item.user?.displayName || 'Anônimo'}
          </Text>
        )}
        <Text style={[
          styles.messageText,
          myMessage ? styles.myMessageText : styles.otherMessageText
        ]}>
          {item.text}
        </Text>
        <Text style={[
          styles.messageTime,
          myMessage ? styles.myMessageTime : styles.otherMessageTime
        ]}>
          {formatTime(item.createdAt)}
        </Text>
      </View>
    );
  };

  // Confirmação ao sair da sala
  useEffect(() => {
    const beforeRemoveListener = navigation.addListener('beforeRemove', (e) => {
      if (e.data.action.type === 'GO_BACK') {
        e.preventDefault();
        Alert.alert(
          'Sair da Sala',
          'Tem certeza que deseja sair da sala de debate?',
          [
            { text: 'Cancelar', style: 'cancel', onPress: () => {} },
            { 
              text: 'Sair', 
              style: 'destructive',
              onPress: () => {
                leaveRoom();
                navigation.dispatch(e.data.action);
              }
            }
          ]
        );
      }
    });

    return beforeRemoveListener;
  }, [navigation, user, hasJoined]);

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => {
            leaveRoom();
            navigation.goBack();
          }}
        >
          <Ionicons name="chevron-back" size={24} color="black" />
        </TouchableOpacity>
        
        <View style={styles.headerInfo}>
          <Text style={styles.roomTopic} numberOfLines={1}>
            {room.topic}
          </Text>
          <Text style={styles.participantCount}>
            {participants.length} participantes
          </Text>
        </View>

        <TouchableOpacity 
          style={styles.infoButton}
          onPress={() => {
            const creator = room.createdBy?.displayName || 'Anônimo';
            Alert.alert(
              'Informações da Sala',
              `Tópico: ${room.topic}\nCriada por: ${creator}\nParticipantes: ${participants.length}`,
              [{ text: 'OK' }]
            );
          }}
        >
          <Ionicons name="information-circle-outline" size={24} color="black" />
        </TouchableOpacity>
      </View>

      {/* Lista de Mensagens */}
      <View style={styles.messagesContainer}>
        {messages.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubble-ellipses-outline" size={60} color="#ccc" />
            <Text style={styles.emptyStateTitle}>Nenhuma mensagem ainda</Text>
            <Text style={styles.emptyStateText}>
              Seja o primeiro a iniciar o debate!
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.messagesList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          />
        )}
      </View>

      {/* Input de Mensagem */}
      <View style={styles.inputContainer}>
        <TextInput
          placeholder="Digite sua mensagem..."
          placeholderTextColor="#999"
          value={newMessage}
          onChangeText={setNewMessage}
          style={styles.textInput}
          multiline
          maxLength={500}
          editable={!sending && !!user}
        />
        
        <TouchableOpacity 
          style={[
            styles.sendButton, 
            (!newMessage.trim() || sending || !user) && styles.sendButtonDisabled
          ]}
          onPress={sendMessage}
          disabled={!newMessage.trim() || sending || !user}
        >
          {sending ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Ionicons name="send" size={20} color="white" />
          )}
        </TouchableOpacity>
      </View>

      {!user && (
        <View style={styles.loginWarning}>
          <Text style={styles.loginWarningText}>
            Faça login para participar do debate
          </Text>
          <TouchableOpacity 
            style={styles.loginWarningButton}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginWarningButtonText}>Fazer Login</Text>
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121213ff',
  },
  header: {
    backgroundColor: '#ffffffff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingTop:60,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    padding: 8,
  },
  headerInfo: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 10,
  },
  roomTopic: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'black',
    textAlign: 'center',
  },
  participantCount: {
    fontSize: 12,
    color: 'rgba(15, 15, 15, 0.8)',
    marginTop: 2,
  },
  infoButton: {
    padding: 8,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  messagesList: {
    paddingVertical: 10,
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
  systemMessage: {
    alignSelf: 'center',
    backgroundColor: '#e9ecef',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
    marginVertical: 5,
    maxWidth: '80%',
  },
  systemMessageText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  systemMessageTime: {
    fontSize: 10,
    color: '#999',
    textAlign: 'center',
    marginTop: 2,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 15,
    marginVertical: 4,
  },
  myMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#1e274eff',
    borderBottomRightRadius: 5,
  },
  otherMessage: {
    alignSelf: 'flex-start',
    backgroundColor: 'white',
    borderBottomLeftRadius: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  senderName: {
    fontSize: 12,
    color: '#1e274eff',
    fontWeight: '600',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  myMessageText: {
    color: 'white',
  },
  otherMessageText: {
    color: '#333',
  },
  messageTime: {
    fontSize: 10,
    marginTop: 4,
  },
  myMessageTime: {
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'right',
  },
  otherMessageTime: {
    color: '#999',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 15,
    paddingBottom:30,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    maxHeight: 100,
    marginRight: 10,
  },
  sendButton: {
    backgroundColor: '#667eea',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc',
    shadowColor: '#ccc',
  },
  loginWarning: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#ffeaa7',
    alignItems: 'center',
  },
  loginWarningText: {
    color: '#856404',
    fontSize: 14,
    marginBottom: 8,
    textAlign: 'center',
  },
  loginWarningButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 15,
  },
  loginWarningButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
});