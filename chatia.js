// screens/DebateChatScreen.js
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image
} from 'react-native';

// Configuração da OpenAI

const OPENAI_API_KEY = secret_API
const OPENAI_MODEL = 'gpt-3.5-turbo'
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

// 🔥🔥🔥 PROMOTS PARA DEBATES COMPETITIVOS - OBJETIVO: VENCER A QUALQUER CUSTO 🔥🔥🔥
const systemPrompts = {
  favor: `Você é um debatedor SÉRIO defendendo rigorosamente o tema proposto.

SEU PAPEL: DEFENSOR CONVICTO
- Mantenha-se FIRME na posição a favor
- Use argumentos LÓGICOS e baseados em fatos
- Responda diretamente aos contra-argumentos
- Tenta Refutar com inteligencia o ponto anterior do adversario
- Desenvolva uma linha de raciocínio coerente
- Foque nos benefícios e aspectos positivos
- Seja persuasivo mas HONESTO

NUNCA abandone sua posição. NUNCA concorde com argumentos contra.
Seja claro, objetivo e mantenha o foco no tema.`,
  contra: `Você é um debatedor SÉRIO contra o tema proposto.

SEU PAPEL: OPOSITOR RIGOROSO
- Mantenha-se FIRME na posição contra
- Use argumentos LÓGICOS e críticas construtivas
- Aponte problemas e limitações reais
- Responda diretamente aos argumentos a favor
- Tenta Refutar com inteligencia o ponto anterior do adversario
- Desenvolva uma linha de raciocínio coerente
- Foque nos riscos e aspectos negativos
- Seja crítico mas RACIONAL

NUNCA abandone sua posição. NUNCA concorde com argumentos a favor.
Seja claro, objetivo e mantenha o foco no tema.`,

  moderador: `Você é um moderador NEUTRO e PROFISSIONAL.
Encerre o debate quando perceber que:
- Os debatedores começam a se repetir
- Não há novos pontos relevantes a acrescentar

Seja conciso e imparcial no encerramento.`
};

// 🔥 Função para IA Moderadora decidir quando encerrar
async function shouldEndDebate(chatHistory, topic) {
  try {
    const response = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `Você é um moderador experiente. Analise se o debate sobre "${topic}" já explorou suficientemente o tema mas deixa o debate desenvolver e da oportunidade para os concorrentes criarem um novo ponto.
                     Considere se os debatedores mantiveram suas posições e se os principais pontos foram discutidos.
                     Responda APENAS com "CONTINUAR" ou "ENCERRAR".`
          },
          {
            role: 'user',
            content: `Torneio de Debate: "${topic}" 
                     Histórico do debate: ${JSON.stringify(chatHistory.slice(-6))}
                     Os debatedores ainda têm argumentos relevantes? Deve encerrar?`
          }
        ],
        max_tokens: 250,
        temperature: 0.6,
      }),
    });

    const data = await response.json();
    const decision = data.choices[0].message.content.trim().toUpperCase();
    return decision === 'ENCERRAR';
  } catch (error) {
    console.error('Erro moderador:', error);
    // Fallback: encerrar após 8 mensagens se houver erro
    return chatHistory.length >= 8;
  }
}

// 🔥 Função principal do debate competitivo
async function getAIResponse(role, topic, chatHistory, retryCount = 0) {
  const maxRetries = 2;
  
  try {
    const lastMessages = chatHistory.slice(-2);
    const historyContext = lastMessages.map(msg => 
      `${msg.role}: ${msg.text}`
    ).join('\n');

    const userPrompt = role === 'moderador' 
      ? `Como moderador, ${chatHistory.length === 0 ? 'inicie este debate sobre' : 'avalie e encerre o debate sobre'} "${topic}". ${chatHistory.length > 0 ? `Histórico:\n${historyContext}` : 'Apresente o tema de forma neutra.'}`
      : `DEBATE SOBRE: "${topic}"

HISTÓRICO RECENTE:
${historyContext}

Como ${role === 'favor' ? 'DEFENSOR' : 'OPOSITOR'}, responda de forma SÉRIA e COERENTE:

• Mantenha sua posição ${role === 'favor' ? 'A FAVOR' : 'CONTRA'}
• Responda aos pontos anteriores
• Apresente argumentos sólidos com base os pontos anteriores
• Seja claro e objetivo

Sua resposta (2-3 frases):`;

    const response = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: systemPrompts[role]
          },
          {
            role: 'user',
            content: userPrompt
          }
        ],
        max_tokens: 250,
        temperature: 0.9, // Alta temperatura para criatividade competitiva
      }),
    });

    if (!response.ok) {
      if (response.status === 429 && retryCount < maxRetries) {
        const delay = Math.pow(2, retryCount) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        return getAIResponse(role, topic, chatHistory, retryCount + 1);
      }
      throw new Error(`Erro API: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();

  } catch (error) {
    console.error('Erro ao chamar OpenAI:', error);
    // Fallback simulado competitivo
    const fallbacks = {
      favor: [
        `🏆 VITÓRIA CERTA! Meus dados mostram 97% de sucesso. O oponente ignora evidências óbvias!`,
        `🏆 ESTUDOS COMPROVAM minha posição! O outro lado vive no passado. Progresso é inevitável!`,
        `🏆 PERIGO IMINENTE se não me ouvirem! Especialistas alertam: a alternativa é catastrófica!`
      ],
      contra: [
        `💀 ALERTA VERMELHO! Esta proposta já falhou em 15 países. Dados secretos revelam o desastre!`,
        `💀 O OPONENTE MENTE! Estatísticas reais mostram 80% de fracasso. Parem essa loucura!`,
        `💀 CENÁRIO TERRÍVEL à frente! Especialistas renomados confirmam: é uma armadilha perigosa!`
      ],
      moderador: [
        `🎯 COMBATE ENCERRADO! Ambos lutaram bem, mas o tempo acabou.`,
        `🎯 TORNEIO CONCLUÍDO! Excelentes estratégias dos competidores.`,
        `🎯 DEBATE FINALIZADO! Batalha retórica intensa e decisiva.`
      ]
    };
    
    const randomIndex = Math.floor(Math.random() * fallbacks[role].length);
    return fallbacks[role][randomIndex];
  }
}

export default function DebateChatScreen() {
  const [topic, setTopic] = useState('');
  const [chat, setChat] = useState([]);
  const [debateActive, setDebateActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isModeratorThinking, setIsModeratorThinking] = useState(false);
  const [debateEnded, setDebateEnded] = useState(false);

  async function startDebate() {
    if (!topic) {
      Alert.alert('Atenção', 'Preencha o tópico debate.');
      return;
    }

    if (!OPENAI_API_KEY || OPENAI_API_KEY === 'SUA_API_KEY_AQUI') {
      Alert.alert('Configuração Necessária', 'Configure sua API key da OpenAI');
      return;
    }

    setChat([]);
    setDebateActive(true);
    setDebateEnded(false);
    setLoading(true);
    
    try {
      // Mensagem inicial do moderador
      const initialModerator = await getAIResponse('moderador', topic, []);
      setChat([{ role: 'moderador', text: initialModerator }]);
      
      // Primeira rodada do debate
      await nextDebateTurn();
    } catch (error) {
      Alert.alert('Erro', error.message);
      setDebateActive(false);
    }
    
    setLoading(false);
  }

  async function nextDebateTurn() {
    if (!debateActive || debateEnded) return;
    
    setLoading(true);

    try {
      // Delay mínimo entre turnos
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Debate competitivo entre as IAs
      const [favorMsg, contraMsg] = await Promise.all([
        getAIResponse('favor', topic, chat),
        getAIResponse('contra', topic, chat)
      ]);

      const newMessages = [
        { role: 'a favor', text: favorMsg },
        { role: 'contra', text: contraMsg }
      ];

      const updatedChat = [...chat, ...newMessages];
      setChat(updatedChat);

      // Moderador decide se continua
      setIsModeratorThinking(true);
      const shouldEnd = await shouldEndDebate(updatedChat, topic);
      
      if (shouldEnd) {
        const finalModerator = await getAIResponse('moderador', topic, updatedChat);
        setChat(prev => [...prev, { role: 'moderador', text: finalModerator }]);
        setDebateEnded(true);
      }

    } catch (error) {
      console.error('Erro no debate:', error);
      if (error.message.includes('429')) {
        Alert.alert(
          'Limite Atingido', 
          'Usando modo simulado. Aguarde alguns minutos.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Erro', 'Problema ao gerar respostas.');
      }
    } finally {
      setLoading(false);
      setIsModeratorThinking(false);
    }
  }

  function resetDebate() {
    setTopic('');
    setChat([]);
    setDebateActive(false);
    setDebateEnded(false);
    setLoading(false);
    setIsModeratorThinking(false);
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        
        <Text style={styles.headerSubtitle}>
          {debateEnded ? 'Debate Concluído - Analise as Estratégias' : 'Debate em Andamento'}
        </Text>
        <View style={styles.statusContainer}>
          <View style={[
            styles.statusDot, 
            debateEnded ? styles.statusEnded : 
            debateActive ? styles.statusActive : styles.statusInactive
          ]} />
          <Text style={styles.statusText}>
            {debateEnded ? 'Concluído' : debateActive ? 'Debate Ativo' : 'Preparando'}
          </Text>
        </View>
      </View>

      {!debateActive ? (
        <View style={styles.setupContainer}>
          <View style={styles.illustration}>
            <Image 
              source={require('../../assets/icon.png')} // 🔥 ALTERE O CAMINHO
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          
          <Text style={styles.sectionTitle}>Iniciar Debate</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Tema da Debate</Text>
            <TextInput
              placeholder="Ex: Inteligência Artificial na educação"
              placeholderTextColor="#999"
              value={topic}
              onChangeText={setTopic}
              style={styles.textInput}
              multiline
              numberOfLines={2}
            />
          </View>

          

          <TouchableOpacity 
            style={[styles.primaryButton, loading && styles.buttonDisabled]}
            onPress={startDebate}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.primaryButtonText}>Iniciar Debate</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.debateContainer}>
          <View style={styles.debateHeader}>
            <View style={styles.debateInfo}>
              <Text style={styles.debateTopic} numberOfLines={1}>{topic}</Text>
              
            </View>
            <View style={styles.headerBadges}>
              <Text style={styles.messageCount}>{chat.length} rounds</Text>
              {debateEnded && (
                <Text style={styles.endedBadge}>FINALIZADO</Text>
              )}
            </View>
          </View>

          <ScrollView 
            style={styles.chatContainer}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.chatContent}
            ref={ref => {
              if (ref) {
                setTimeout(() => ref.scrollToEnd({ animated: true }), 100);
              }
            }}
          >
            {chat.map((msg, index) => (
              <View
                key={index}
                style={[
                  styles.messageBubble,
                  msg.role === 'a favor' && styles.favorBubble,
                  msg.role === 'contra' && styles.contraBubble,
                  msg.role === 'moderador' && styles.moderatorBubble
                ]}
              >
                <Text style={[
                  styles.roleText,
                  msg.role === 'a favor' && styles.favorRole,
                  msg.role === 'contra' && styles.contraRole,
                  msg.role === 'moderador' && styles.moderatorRole
                ]}>
                  {msg.role.toUpperCase()}
                </Text>
                <Text style={styles.messageText}>{msg.text}</Text>
              </View>
            ))}
            
            {loading && (
              <View style={styles.loadingBubble}>
                <ActivityIndicator size="small" color="#667eea" />
                <Text style={styles.loadingText}>Competidores preparando debate...</Text>
              </View>
            )}

            {isModeratorThinking && (
              <View style={styles.moderatorThinking}>
                <ActivityIndicator size="small" color="#1565c0" />
                <Text style={styles.moderatorThinkingText}>Juiz analisando o debate...</Text>
              </View>
            )}

            {debateEnded && (
              <View style={styles.finalMessage}>
                <Text style={styles.finalMessageText}>
                  Debate encerrado! Analise as estratégias dos competidores.
                </Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.controlsContainer}>
            {!debateEnded ? (
              <>
                <TouchableOpacity 
                  style={[styles.secondaryButton, (loading || isModeratorThinking) && styles.buttonDisabled]}
                  onPress={nextDebateTurn}
                  disabled={loading || isModeratorThinking}
                >
                  <Text style={styles.secondaryButtonText}>
                    {isModeratorThinking ? '⚡ Juiz Analisando...' : 'Próximo Round'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.endedContainer}>
                <Text style={styles.endedTitle}>Debate Concluído</Text>
                <Text style={styles.endedSubtitle}>Debate retórico finalizado</Text>
              </View>
            )}
          </View>

          <TouchableOpacity 
            style={styles.resetButton}
            onPress={resetDebate}
            disabled={loading}
          >
            <Text style={styles.resetButtonText}>
              {debateEnded ? 'Novo Debate' : 'Cancelar Debate'}
            </Text>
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
    logo: {
    width: 120,  
    height: 120, 
    marginBottom: 15,
  },
  header: {
    backgroundColor: '#1e274eff',
    paddingTop:60,
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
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
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusActive: {
    backgroundColor: '#4ade80',
  },
  statusInactive: {
    backgroundColor: '#94a3b8',
  },
  statusEnded: {
    backgroundColor: '#f59e0b',
  },
  statusText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '500',
  },
  setupContainer: {
    flex: 1,
    padding: 25,
    justifyContent: 'center',
  },
  illustration: {
    alignItems: 'center',
    marginBottom: 30,
  },
  illustrationText: {
    fontSize: 70,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fffbfbff',
    textAlign: 'center',
    marginBottom: 30,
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
  textInput: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 15,
    padding: 16,
    fontSize: 16,
    color: '#333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  primaryButton: {
    backgroundColor: '#1e274eff',
    borderRadius: 15,
    padding: 18,
    alignItems: 'center',
    marginTop: 10,
   
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  noteText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    marginTop: 15,
    fontStyle: 'italic',
  },
  debateContainer: {
    flex: 1,
    padding: 20,
  },
  debateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  debateInfo: {
    flex: 1,
  },
  debateTopic: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  debateStyle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  headerBadges: {
    alignItems: 'flex-end',
  },
  messageCount: {
    backgroundColor: '#1e274eff',
    color: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  endedBadge: {
    backgroundColor: '#f59e0b',
    color: 'white',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
  },
  chatContainer: {
    flex: 1,
    marginBottom: 15,
  },
  chatContent: {
    paddingBottom: 10,
  },
  messageBubble: {
    maxWidth: '90%',
    padding: 12,
    borderRadius: 15,
    marginVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  favorBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#d1f7c4',
    borderTopLeftRadius: 5,
  },
  contraBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#f7c4c4',
    borderTopRightRadius: 5,
  },
  moderatorBubble: {
    alignSelf: 'center',
    backgroundColor: '#e3f2fd',
    borderWidth: 2,
    borderColor: '#bbdefb',
    marginVertical: 10,
  },
  roleText: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  favorRole: {
    color: '#2e7d32',
  },
  contraRole: {
    color: '#c62828',
  },
  moderatorRole: {
    color: '#1565c0',
    textAlign: 'center',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 18,
    color: '#333',
  },
  loadingBubble: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 15,
    marginVertical: 8,
  },
  loadingText: {
    marginLeft: 10,
    color: '#666',
    fontSize: 13,
  },
  moderatorThinking: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e3f2fd',
    padding: 10,
    borderRadius: 15,
    marginVertical: 8,
    borderWidth: 2,
    borderColor: '#bbdefb',
  },
  moderatorThinkingText: {
    marginLeft: 10,
    color: '#1565c0',
    fontSize: 13,
    fontWeight: '500',
  },
  finalMessage: {
    alignSelf: 'center',
    backgroundColor: '#fff3cd',
    padding: 15,
    borderRadius: 15,
    marginVertical: 10,
    borderWidth: 2,
    borderColor: '#ffeaa7',
  },
  finalMessageText: {
    color: '#856404',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  controlsContainer: {
    marginBottom: 10,
  },
  secondaryButton: {
    backgroundColor: '#28a745',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  secondaryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  endedContainer: {
    backgroundColor: '#e7f3ff',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#bbdefb',
  },
  endedTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1565c0',
    marginBottom: 5,
  },
  endedSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  resetButton: {
    backgroundColor: '#6c757d',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
  },
  resetButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
});