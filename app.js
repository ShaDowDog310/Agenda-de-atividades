import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Button, FlatList, TouchableOpacity, Alert, StyleSheet, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

// Configurar notificações
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const [listas, setListas] = useState({
    'Dia a dia': [],
    'Para semana': [],
    'Nas férias': [],
  });
  const [listaAtiva, setListaAtiva] = useState(null);
  const [nomeTarefa, setNomeTarefa] = useState('');
  const [horarioTarefa, setHorarioTarefa] = useState('');
  const [notificacaoAtivada, setNotificacaoAtivada] = useState(false);
  const [novaListaNome, setNovaListaNome] = useState('');

  // Carregar dados do AsyncStorage
  useEffect(() => {
    const carregarDados = async () => {
      try {
        const dados = await AsyncStorage.getItem('listas');
        if (dados) setListas(JSON.parse(dados));
      } catch (error) {
        console.error(error);
      }
    };
    carregarDados();
    // Solicitar permissões para notificações
    Notifications.requestPermissionsAsync();
  }, []);

  // Salvar dados no AsyncStorage
  const salvarDados = async (novasListas) => {
    try {
      await AsyncStorage.setItem('listas', JSON.stringify(novasListas));
      setListas(novasListas);
    } catch (error) {
      console.error(error);
    }
  };

  // Adicionar tarefa
  const adicionarTarefa = async () => {
    if (!nomeTarefa || !horarioTarefa) return;
    const novasListas = { ...listas };
    novasListas[listaAtiva].push({
      id: Date.now().toString(),
      nome: nomeTarefa,
      horario: horarioTarefa,
      notificacao: notificacaoAtivada,
      concluida: false,
    });
    salvarDados(novasListas);
    setNomeTarefa('');
    setHorarioTarefa('');
    setNotificacaoAtivada(false);
    if (notificacaoAtivada) agendarNotificacao(nomeTarefa, horarioTarefa);
  };

  // Agendar notificação
  const agendarNotificacao = async (nome, horario) => {
    const [hora, minuto] = horario.split(':').map(Number);
    const trigger = new Date();
    trigger.setHours(hora, minuto, 0, 0);
    if (trigger < new Date()) trigger.setDate(trigger.getDate() + 1);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Lembrete de Tarefa',
        body: `${nome} - ${horario}`,
      },
      trigger,
    });
  };

  // Marcar tarefa como concluída
  const marcarConcluida = (id) => {
    const novasListas = { ...listas };
    const tarefa = novasListas[listaAtiva].find(t => t.id === id);
    tarefa.concluida = !tarefa.concluida;
    salvarDados(novasListas);
  };

  // Apagar tarefa
  const apagarTarefa = (id) => {
    const novasListas = { ...listas };
    novasListas[listaAtiva] = novasListas[listaAtiva].filter(t => t.id !== id);
    salvarDados(novasListas);
  };

  // Criar nova lista
  const criarLista = () => {
    if (!novaListaNome || listas[novaListaNome]) return;
    const novasListas = { ...listas, [novaListaNome]: [] };
    salvarDados(novasListas);
    setNovaListaNome('');
  };

  // Apagar lista
  const apagarLista = (nome) => {
    Alert.alert('Apagar Lista', `Deseja apagar "${nome}"?`, [
      { text: 'Cancelar' },
      { text: 'Apagar', onPress: () => {
        const novasListas = { ...listas };
        delete novasListas[nome];
        salvarDados(novasListas);
        if (listaAtiva === nome) setListaAtiva(null);
      }},
    ]);
  };

  // Renderizar listas
  if (!listaAtiva) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Organizador de Tarefas</Text>
        <Text style={styles.subtitle}>Listas Disponíveis</Text>
        <FlatList
          data={Object.keys(listas)}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.listaBtn} onPress={() => setListaAtiva(item)}>
              <Text style={styles.btnText}>{item}</Text>
            </TouchableOpacity>
          )}
        />
        <TextInput
          style={styles.input}
          placeholder="Nome da nova lista"
          value={novaListaNome}
          onChangeText={setNovaListaNome}
        />
        <Button title="Criar Nova Lista" onPress={criarLista} />
      </View>
    );
  }

  // Renderizar lista ativa
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{listaAtiva}</Text>
      <Button title="Voltar às Listas" onPress={() => setListaAtiva(null)} />
      <TextInput
        style={styles.input}
        placeholder="Nome da tarefa"
        value={nomeTarefa}
        onChangeText={setNomeTarefa}
      />
      <TextInput
        style={styles.input}
        placeholder="Horário (HH:MM)"
        value={horarioTarefa}
        onChangeText={setHorarioTarefa}
      />
      <TouchableOpacity onPress={() => setNotificacaoAtivada(!notificacaoAtivada)}>
        <Text style={styles.checkbox}>
          {notificacaoAtivada ? '☑' : '☐'} Ativar notificação
        </Text>
      </TouchableOpacity>
      <Button title="Adicionar Tarefa" onPress={adicionarTarefa} />
      <Text style={styles.subtitle}>Suas Tarefas</Text>
      <FlatList
        data={listas[listaAtiva]}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.tarefa, item.concluida && styles.concluida]}>
            <TouchableOpacity onPress={() => marcarConcluida(item.id)}>
              <Text style={styles.checkbox}>{item.concluida ? '☑' : '☐'}</Text>
            </TouchableOpacity>
            <Text style={styles.tarefaText}>{item.nome} - {item.horario}</Text>
            <Button title="Apagar" onPress={() => apagarTarefa(item.id)} />
          </View>
        )}
      />
      <Button title="Apagar Lista" onPress={() => apagarLista(listaAtiva)} color="red" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f4f4f4' },
  title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  subtitle: { fontSize: 18, marginVertical: 10 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 10, marginVertical: 5, borderRadius: 5 },
  listaBtn: { backgroundColor: '#28a745', padding: 15, marginVertical: 5, borderRadius: 5 },
  btnText: { color: 'white', textAlign: 'center' },
  tarefa: { flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: 'white', marginVertical: 5, borderRadius: 5 },
  tarefaText: { flex: 1, marginLeft: 10 },
  concluida: { textDecorationLine: 'line-through', opacity: 0.6 },
  checkbox: { fontSize: 18, marginRight: 10 },
});