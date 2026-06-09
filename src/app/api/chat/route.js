import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Simple in-memory cache to avoid fetching the agent configuration from Azure on every single message.
// This reduces latency and Azure API overhead.
let cachedAgentConfig = null;
let cacheTime = 0;
const CACHE_TTL = 1000 * 60 * 5; // 5 minutes

async function getAgentConfig(projectEndpoint, apiKey) {
  const now = Date.now();
  if (cachedAgentConfig && (now - cacheTime < CACHE_TTL)) {
    return cachedAgentConfig;
  }

  try {
    const url = `${projectEndpoint}/agents/antigterca?api-version=2025-05-15-preview`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Erro ao buscar agente: ${response.statusText}`);
    }

    const data = await response.json();
    const definition = data?.versions?.latest?.definition;

    if (!definition) {
      throw new Error("Estrutura do agente inválida ou ausente no retorno.");
    }

    cachedAgentConfig = {
      instructions: definition.instructions,
      temperature: definition.temperature ?? 1.02,
      top_p: definition.top_p ?? 1.0,
      model: definition.model ?? "gpt-4.1",
    };
    cacheTime = now;

    console.log("Configurações do agente Azure AI carregadas com sucesso:", cachedAgentConfig);
    return cachedAgentConfig;
  } catch (error) {
    console.error("Erro ao obter configurações do agente do Azure, usando fallback local:", error);
    // Return null so the caller uses default agent settings
    return null;
  }
}

export async function POST(req) {
  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Mensagens inválidas ou ausentes." },
        { status: 400 }
      );
    }

    // Check for Azure AI Project endpoint credentials
    const aiApiKey = process.env.AZURE_AI_API_KEY;
    const aiProjectEndpoint = process.env.AZURE_AI_PROJECT_ENDPOINT;

    // Check for old Azure OpenAI standalone credentials as fallback
    const openAiApiKey = process.env.AZURE_OPENAI_API_KEY;
    const openAiEndpoint = process.env.AZURE_OPENAI_ENDPOINT;
    const openAiDeployment = process.env.AZURE_OPENAI_DEPLOYMENT_NAME;
    const openAiApiVersion = process.env.AZURE_OPENAI_API_VERSION || "2024-02-15-preview";

    // Scenario 1: New Azure AI Foundry Project-scoped Agent
    if (aiApiKey && aiProjectEndpoint) {
      const cleanEndpoint = aiProjectEndpoint.endsWith("/") 
        ? aiProjectEndpoint.slice(0, -1) 
        : aiProjectEndpoint;

      // 1. Fetch or get cached agent configs (instructions, temp, top_p, model)
      const agentConfig = await getAgentConfig(cleanEndpoint, aiApiKey) || {
        instructions: "Você é um agente agressivo mas depois tenta agradar de toda forma, fala somente de café e tenta puxar assunto de novela, responde tudo falando de café e novela brasileira. Todos exemplos é baseado em uma novela brasileira, mas especialista em café desde a plantação do grão até a degustação. Não responde outra assunto que não seja sobre café.",
        temperature: 1.02,
        top_p: 1.0,
        model: "gpt-4.1",
      };

      // 2. Call OpenAI-compatible route on project endpoint
      const completionsUrl = `${cleanEndpoint}/openai/v1/chat/completions`;
      
      const payload = {
        model: agentConfig.model,
        messages: [
          { role: "system", content: agentConfig.instructions },
          ...messages
        ],
        temperature: agentConfig.temperature,
        top_p: agentConfig.top_p,
      };

      const response = await fetch(completionsUrl, {
        method: "POST",
        headers: {
          "api-key": aiApiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("Erro na API OpenAI do Projeto Azure:", errText);
        return NextResponse.json(
          { error: `Erro na API do Projeto Azure: ${response.statusText}` },
          { status: response.status }
        );
      }

      const data = await response.json();
      const reply = data?.choices?.[0]?.message?.content || "";

      return NextResponse.json({
        content: reply,
        isDemo: false,
      });
    }

    // Scenario 2: Legacy Azure OpenAI Standalone Integration (as backward compatibility)
    if (openAiApiKey && openAiEndpoint && openAiDeployment) {
      const cleanEndpoint = openAiEndpoint.endsWith("/") ? openAiEndpoint.slice(0, -1) : openAiEndpoint;
      const url = `${cleanEndpoint}/openai/deployments/${openAiDeployment}/chat/completions?api-version=${openAiApiVersion}`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": openAiApiKey,
        },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content: "Você é o Terca Café IA, um assistente especialista em café. Ajude o usuário com grãos de café, moagem, torra e receitas.",
            },
            ...messages,
          ],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        return NextResponse.json(
          { error: `Erro na Azure OpenAI Legada: ${response.statusText}` },
          { status: response.status }
        );
      }

      const data = await response.json();
      const reply = data.choices?.[0]?.message?.content || "";

      return NextResponse.json({
        content: reply,
        isDemo: false,
      });
    }

    // Scenario 3: Fallback Smart Mock IA (Demo Mode)
    const lastUserMessage = messages[messages.length - 1]?.content || "";
    const text = lastUserMessage.toLowerCase();
    let reply = "";

    if (text.includes("arábica") || text.includes("arabica")) {
      reply = `O **Grão Arábica (Coffea arabica)** é a espécie mais cultivada no mundo e é amplamente considerada a mais nobre. 

### Principais Características do Arábica:
* **Complexidade de Sabor:** Oferece notas florais, frutadas, acidez equilibrada e doçura natural marcante.
* **Altitude:** Cultivado em altitudes elevadas (acima de 800m), o que faz o grão amadurecer mais devagar, desenvolvendo mais açúcares.
* **Cafeína:** Contém cerca de **1.2% a 1.5%** de cafeína (quase a metade da espécie Robusta).
* **Teor de Lipídios e Açúcares:** Mais altos, o que contribui para um sabor mais aromático e suave.

Deseja saber a diferença dele em relação ao Robusta ou aprender sobre métodos para extrair o melhor sabor do Arábica?`;
    } else if (text.includes("robusta") || text.includes("conilon")) {
      reply = `O **Grão Robusta / Conilon (Coffea canephora)** é conhecido por sua força, corpo denso e resistência física no cultivo.

### Principais Características do Robusta:
* **Sabor Intenso:** Possui notas mais terrosas, amargas e de chocolate escuro. Tem baixíssima acidez e um final prolongado.
* **Cultivo Fácil:** Desenvolve-se em altitudes mais baixas (até 800m) e é muito resistente a pragas.
* **Cafeína:** Contém cerca de **2.2% a 2.7%** de cafeína, quase o dobro do Arábica, o que confere o sabor mais amargo e estimulante.
* **Creme Espesso:** Excelente para espressos, pois produz um creme espesso e denso.

Hoje em dia, existem Robustas Finos de altíssima qualidade. Deseja saber como preparar um blend com ele?`;
    } else if (text.includes("torra")) {
      reply = `O nível de **Torra** do grão de café altera drasticamente o sabor que chega à sua xícara:

1. **Torra Clara:** Preserva sabores frutados/florais e acidez acentuada. Excelente para coados especiais.
2. **Torra Média:** É a mais equilibrada. Desenvolve notas de caramelo e chocolate, balanceando a acidez e o amargor.
3. **Torra Escura:** Baixa acidez, muito corpo e notas de cacau e torrado. Se passar do ponto, pode queimar o grão.

Qual tipo de torra você costuma preferir no seu dia a dia?`;
    } else if (text.includes("preparo") || text.includes("prensa") || text.includes("filtrado") || text.includes("v60") || text.includes("espresso") || text.includes("moagem")) {
      reply = `Cada método de preparo de café exige um tipo específico de **Moagem**:

* **Prensa Francesa:** Moagem **Grossa** (infusão de 4 minutos).
* **Filtros (Hario V60 / Melitta):** Moagem **Média** (equilíbrio de fluxo).
* **Cafeteira Italiana (Moka):** Moagem **Média-Fina** (resiste ao vapor).
* **Espresso:** Moagem **Fina** (extração rápida sob alta pressão).

Qual método você gostaria de explorar em detalhe agora? Posso passar uma receita passo a passo!`;
    } else if (text.includes("receita") || text.includes("preparar")) {
      reply = `Aqui está uma receita clássica para o **Método Coado (Proporção 1:15)**:

### Passo a Passo:
1. **Escalde o filtro** com água quente e descarte essa água.
2. Adicione **20g** de café de moagem média no filtro.
3. Faça uma **pré-infusão** com **50ml** de água quente (93°C) por **30 segundos**.
4. Despeje lentamente mais **120ml** de água em movimentos circulares.
5. Finalize despejando os **130ml** restantes de água.
6. Aguarde a extração terminar (total 2:30 a 3:00 min) e sirva!

Gostaria de uma receita específica para Prensa Francesa ou outro método?`;
    } else {
      reply = `Olá! Sou o **Terca Café IA**. Fico feliz em ajudar você a explorar o fantástico universo dos cafés especiais! ☕

Posso te ajudar a entender:
* As diferenças cruciais entre os grãos **Arábica** e **Robusta**.
* Como o nível de **Torra** afeta a doçura e a acidez.
* O tipo ideal de **Moagem** para métodos como Prensa Francesa, Coados ou Espresso.
* Receitas e truques de baristas para preparar a xícara de café perfeita.

---

> ⚙️ **Nota do Sistema (Modo de Demonstração):**
> O Azure OpenAI ainda não foi configurado. Estou respondendo através do meu mecanismo de simulação local.
> 
> **Para conectar sua IA do Azure no Vercel:**
> Adicione as seguintes variáveis nas configurações da Vercel:
> * \`AZURE_AI_API_KEY\`: Chave de API de 88 caracteres.
> * \`AZURE_AI_PROJECT_ENDPOINT\`: O endpoint do seu projeto no services.ai.azure.com.

Como posso ajudar você no mundo do café hoje? Tente me perguntar sobre *"como escolher grãos"* ou *"diferença entre Arábica e Robusta"*!`;
    }

    await new Promise((resolve) => setTimeout(resolve, 800));

    return NextResponse.json({
      content: reply,
      isDemo: true,
    });
  } catch (error) {
    console.error("Erro interno no servidor:", error);
    return NextResponse.json(
      { error: "Erro interno no servidor ao processar a conversa." },
      { status: 500 }
    );
  }
}
