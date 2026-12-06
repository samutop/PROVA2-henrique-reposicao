# MeteoApp - Consulta de Clima Global (Avaliação UNASP)

Aplicação web dinâmica desenvolvida em **HTML5, CSS3, Bootstrap 5 e JavaScript puro**, criada como projeto prático avaliativo do UNASP. O sistema consome dados meteorológicos em tempo real através da API pública **Open-Meteo**.

---

## 🚀 Tecnologias Utilizadas

* **HTML5 & CSS3** (com paletas climáticas dinâmicas, gradientes fluidos em loop, barra futurística e tema claro suave *eye-care*)
* **Bootstrap 5** (Sistema de Grid, Componentes Cards, Alerts, Spinners e Navbar)
* **JavaScript Puro (Vanilla ES6+)** (`fetch()`, `async/await`, `URLSearchParams`, manipulação avançada do DOM)
* **Open-Meteo API** (Geocoding API & Weather Forecast API)

---

## 🌟 Funcionalidades Implementadas

1. **Hierarquia Geográfica Exata nos Cards:** Exibe **Continente**, **Coordenadas Reais**, **Cidade e Bairro** da estação meteorológica e o **País**, com todos os elementos clicáveis.
2. **Botões com Papel de Parede Climático Animado:** Cada botão exibe temperatura, condição climática e fundo gradiente animado em loop correspondente ao clima atual da localidade.
3. **Paginação Inteligente:** Navegação fluida entre os resultados retornados.
4. **Página de Detalhes com Dados Sincronizados:** Passagem de parâmetros via URL (`URLSearchParams`) com coordenadas reais, direção e velocidade do vento em km/h, fuso horário e elevação oficial.
5. **Alternância de Tema (Dark / Light Eye-Care):** Modo escuro e modo claro com brilho suavizado para conforto visual e persistência em `localStorage`.

---

## ⚙️ Como Executar o Projeto Localmente

1. Clone ou baixe este repositório para o seu computador.
2. Certifique-se de que a estrutura de pastas está correta:
   ```text
   ├── index.html
   ├── detalhes.html
   ├── css/
   │   └── style.css
   ├── js/
   │   ├── script.js
   │   └── detalhes.js
   └── README.md
   ```
3. Abra o arquivo `index.html` diretamente em qualquer navegador web moderno ou utilize uma extensão como o *Live Server* (VS Code).
