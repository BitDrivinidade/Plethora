// Importacao das depencias
import React, { useEffect, useRef, useState } from 'react';
import { Button, View, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Criacao do stack navigator para gerenciar a navegacao entre telas
const Stack = createNativeStackNavigator();

// Importacao das paginas/components da aplicacao
import Login from './Paginas/auth/login';
import Register from './Paginas/auth/register';
import Main from './Paginas/section/main';
import Room from './Paginas/section/room';
import RoomChat from './Paginas/section/roomchat';
import Reset from './Paginas/auth/reset';
import AnimatedSplash from './componentes/animation';
import EmailVerificationScreen from './Paginas/auth/verify';

// --- App principal com navegacao ---
export default function App() {
    // Estado para controlar o carregamento da tela de splash
    const [isLoading, setIsLoading] = useState(true);

    // Se ainda estiver carregando, exibe a tela de splash animada
    if (isLoading) {
        return <AnimatedSplash onAnimationFinish={() => setIsLoading(false)} />;
    }

    // Retorna a navegacao principal apos o carregamento
    return (
        <NavigationContainer>
            <Stack.Navigator initialRouteName="Login">
                {/* 
                  Configuracao das rotas da aplicacao
                  headerShown: false - oculta o cabecalho padrao do React Navigation
                */}
                <Stack.Screen 
                    name="Login" 
                    component={Login} 
                    options={{ headerShown: false }} 
                />
                <Stack.Screen 
                    name="Register" 
                    component={Register} 
                    options={{ headerShown: false }} 
                />
                <Stack.Screen 
                    name="Main" 
                    component={Main} 
                    options={{ headerShown: false }} 
                />
                <Stack.Screen 
                    name="Room" 
                    component={Room} 
                    options={{ headerShown: false }} 
                />
                <Stack.Screen 
                    name="RoomChat" 
                    component={RoomChat} 
                    options={{ headerShown: false }} 
                />
                <Stack.Screen 
                    name="Reset" 
                    component={Reset} 
                    options={{ headerShown: false }} 
                />
                <Stack.Screen 
                    name="EmailVerificationScreen" 
                    component={EmailVerificationScreen} 
                    options={{ headerShown: false }} 
                />
            </Stack.Navigator>
        </NavigationContainer>
    );
}