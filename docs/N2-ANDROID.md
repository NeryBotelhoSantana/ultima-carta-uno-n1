# Última Carta para Android — Projeto N2

Projetos de Sistemas Web I · 2026.2

## O que a N2 pede

Transformar o jogo web da N1 em um aplicativo Android instalável e demonstrar o APK em execução no celular ou emulador. A atividade do Classroom pede os links do repositório GitHub e do vídeo de apresentação, com entrega até **8 de dezembro de 2026**.

## Análise do exemplo do professor

A [Aula 03](https://www.youtube.com/watch?v=TRG66NmX4Is) passa pela revisão do jogo web (0:00–5:17), geração do APK com Java e Android Studio (5:18–6:43), instalação e teste do APK debug no BlueStacks (6:44–8:32), instalação e teste no celular (8:33–11:17) e orientações de apresentação e entrega (11:18–13:00).

No [repositório de referência](https://github.com/Henrile/21-black-versao-main/tree/821db50), a versão web usa Streamlit e Supabase para as salas. O projeto Android tem um módulo Gradle, um manifesto com a atividade de abertura e uma WebView em Java que carrega `blackjack.html` do próprio APK. Esse arquivo implementa a mesa local, o baralho, o dealer, o placar e os efeitos sonoros. As salas online ficam na versão web.

O Última Carta empacota os arquivos HTML, CSS e JavaScript do próprio jogo da N1. A WebView serve esses arquivos localmente em uma origem HTTPS, seguindo a [documentação do Android](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content). O treino contra dois adversários virtuais funciona em modo avião. Com internet, as salas usam a mesma API da N1, permitindo que uma pessoa entre pelo APK e outra pelo navegador. O Supabase continua acessível pelo servidor que já atende a versão web.

## Instalação e compilação

- **Instalação:** abra o APK de avaliação em um dispositivo Android 8.0 ou superior com Android System WebView atualizado. Também é possível instalar em um emulador com Android 8.0 ou superior. Permita a instalação pela origem que abriu o APK se o Android solicitar.
- **Compilação:** abra a pasta `android/` no Android Studio, configure JDK 17 ou 23 e instale a plataforma Android 35 e o Build Tools 35.0.0. Execute `.\gradlew.bat assembleDebug` dentro de `android/` no Windows ou `./gradlew assembleDebug` no macOS/Linux.
- **Saída:** `android/app/build/outputs/apk/debug/app-debug.apk`. A compilação de avaliação usa assinatura de depuração, como na aula.

## Demonstração sugerida

1. **Apresente o projeto.** “Meu projeto é o Última Carta. Na N1 ele rodava no navegador. Na N2, empacotei o mesmo jogo para instalar no Android.”
2. **Mostre o app instalado.** Abra Última Carta pela lista de aplicativos do celular ou do emulador.
3. **Demonstre o treino offline.** Desative a internet, informe seu nome, toque em **Experimentar contra o computador** e faça uma jogada. Mostre os adversários virtuais jogando.
4. **Demonstre uma sala online.** Reative a conexão, crie uma sala no app e entre pelo código em outro dispositivo ou navegador. Distribua as cartas e mostre uma jogada aparecer na outra sessão.
5. **Feche com a arquitetura.** “A interface e o treino vêm dentro do APK. As salas usam a API da versão web e o estado da partida fica salvo no Supabase.”
