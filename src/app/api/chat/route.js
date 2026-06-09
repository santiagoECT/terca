import { NextResponse } from "next/server";

// Dynamic configuration to allow Vercel edge runtime if desired, but default Node.js is fine.
export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Mensagens inválidas ou ausentes no corpo da requisição." },
        { status: 400 }
      );
    }

    // Capture environment variables
    const apiKey = process.env.AZURE_OPENAI_API_KEY;
    const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
    const deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT_NAME;
    const apiVersion = process.env.AZURE_OPENAI_API_VERSION || "2024-02-15-preview";

    const isAzureConfigured = apiKey && endpoint && deploymentName;

    if (isAzureConfigured) {
      // Clean up endpoint trailing slash if exists
      const cleanEndpoint = endpoint.endsWith("/") ? endpoint.slice(0, -1) : endpoint;
      const url = `${cleanEndpoint}/openai/deployments/${deploymentName}/chat/completions?api-version=${apiVersion}`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": apiKey,
        },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content: "Você é o Terca Café IA, um assistente especialista em café. Seu objetivo é ajudar os usuários a entenderem sobre grãos (Arábica, Robusta, etc.), métodos de extração, moagem, níveis de torra e receitas. Seja simpático, prestativo e use um tom moderno e premium.",
            },
            ...messages,
          ],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Erro na API da Azure:", errorText);
        return NextResponse.json(
          { error: `Erro da Azure OpenAI: ${response.statusText}` },
          { status: response.status }
        );
      }

      const data = await response.json();
      const assistantMessage = data.choices?.[0]?.message?.content || "";

      return NextResponse.json({
        content: assistantMessage,
        isDemo: false,
      });
    } else {
      // --- SMART MOCK FALLBACK ---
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
      } 
      
      else if (text.includes("robusta") || text.includes("conilon")) {
        reply = `O **Grão Robusta / Conilon (Coffea canephora)** é conhecido por sua força, corpo denso e resistência física no cultivo.

### Principais Características do Robusta:
* **Sabor Intenso:** Possui notas mais terrosas, amargas e de chocolate escuro. Tem baixíssima acidez e um final prolongado.
* **Cultivo Fácil:** Desenvolve-se em altitudes mais baixas (até 800m) e é muito resistente a pragas.
* **Cafeína:** Contém cerca de **2.2% a 2.7%** de cafeína, quase o dobro do Arábica, o que confere o sabor mais amargo e estimulante.
* **Creme Espesso:** Excelente para espressos, pois produz um creme espesso e denso.

Hoje em dia, existem **Robustas Finos** que passam por processos de fermentação especiais, trazendo notas sensoriais surpreendentes de chocolate e castanhas. Gostaria de saber como preparar um blend com ele?`;
      } 
      
      else if (text.includes("torra")) {
        reply = `O nível de **Torra** do grão de café altera drasticamente o sabor que chega à sua xícara:

1. **Torra Clara:**
   * **Cor:** Marrom canela.
   * **Perfil:** Preserva os sabores originais do grão (frutados, florais), tem acidez acentuada e quase nenhum óleo na superfície. Excelente para cafés especiais coados.
2. **Torra Média:**
   * **Cor:** Marrom médio.
   * **Perfil:** É a mais equilibrada. Desenvolve notas de caramelo e chocolate, balanceando a acidez e o amargor natural.
3. **Torra Escura:**
   * **Cor:** Marrom muito escuro, quase preto, às vezes com superfície oleosa.
   * **Profile:** Baixa acidez e muito corpo. Destaca notas de chocolate amargo, cacau e torrado. Se passar do ponto, pode apresentar um amargor de cinzas desagradável.

Qual tipo de torra você costuma preferir no seu dia a dia?`;
      } 
      
      else if (text.includes("preparo") || text.includes("prensa") || text.includes("filtrado") || text.includes("v60") || text.includes("chemex") || text.includes("espresso") || text.includes("moka") || text.includes("filtro")) {
        reply = `Cada método de preparo de café exige um tipo específico de **Moagem** para extrair a melhor bebida:

* **Prensa Francesa (French Press):** Moagem **Grossa** (como sal grosso). Como o café fica em infusão por 4 minutos, uma moagem fina passaria pelo filtro de metal e deixaria a bebida super amarga e arenosa.
* **Café Filtrado (Hario V60 / Melitta):** Moagem **Média** (como areia). Permite um fluxo de água constante que equilibra acidez e doçura.
* **Cafeteira Italiana (Moka):** Moagem **Média-Fina** (como sal refinado). A água sobe sob pressão e precisa de alguma resistência, mas sem entupir os filtros.
* **Espresso:** Moagem **Fina** (como farinha de trigo). O tempo de extração é muito curto (25 a 30s), então o pó precisa estar bem fino para extrair os óleos essenciais sob alta pressão.

Qual método você gostaria de explorar em detalhe agora? Posso te passar uma receita passo a passo!`;
      } 
      
      else if (text.includes("escolher") || text.includes("grão") || text.includes("grao") || text.includes("comprar")) {
        reply = `Para escolher um excelente grão de café e ter uma experiência superior, siga estas dicas essenciais:

1. **Procure grãos 100% Arábica (ou Robustas Especiais):** Eles possuem maior complexidade sensorial.
2. **Cheque a data da torra:** O café ideal deve ser consumido preferencialmente entre **10 a 40 dias** após a torra. Evite cafés que não mostram essa data na embalagem.
3. **Compre em grãos (se puder):** Moer na hora preserva todos os aromas voláteis. O café moído oxida muito rápido e perde a maior parte do sabor em poucos dias.
4. **Prefira cafés de Origem Única ou Blends Assinados:** Cafés de marcas de cafés especiais geralmente indicam o produtor, a região e a variedade do grão, garantindo rastreabilidade e qualidade superior.

Você tem um moedor em casa ou costuma comprar o café já moído?`;
      } 
      
      else if (text.includes("receita") || text.includes("preparar")) {
        reply = `Aqui está uma receita clássica e infalível para o **Método Coado (Proporção 1:15)**:

### Ingredientes & Utensílios:
* **20g** de café de boa qualidade (moagem média).
* **300ml** de água filtrada aquecida (cerca de 93°C - desligue logo após começar a ferver).
* Filtro de papel e suporte (como V60 ou Melitta).

### Passo a Passo:
1. **Escalde o filtro:** Despeje um pouco de água quente sobre o filtro de papel posicionado no suporte e descarte essa água. Isso elimina o gosto de papel.
2. **Adicione o pó:** Coloque as 20g de café moído no filtro e nivele o pó.
3. **Pré-infusão:** Despeje cerca de **50ml** de água, molhando todo o pó. Aguarde **30 a 40 segundos**. Você verá o café "florescer" (liberar gases).
4. **Primeiro ataque:** Despeje mais **120ml** de água em círculos suaves do centro para as bordas.
5. **Segundo ataque:** Despeje os **130ml** restantes de forma constante.
6. **Tempo total:** O processo deve durar entre 2:30 e 3:00 minutos. Sirva imediatamente!

Gostaria de uma receita específica para outro método, como Prensa Francesa ou Espresso?`;
      } 
      
      else {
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
> 1. Vá para o painel do seu projeto no **Vercel** > **Settings** > **Environment Variables**.
> 2. Adicione as seguintes variáveis:
>    * \`AZURE_OPENAI_API_KEY\`: Sua chave de API.
>    * \`AZURE_OPENAI_ENDPOINT\`: URL do recurso (ex: \`https://recurso.openai.azure.com/\`).
>    * \`AZURE_OPENAI_DEPLOYMENT_NAME\`: Nome da implantação do modelo (ex: \`gpt-4o\`).
>    * \`AZURE_OPENAI_API_VERSION\`: \`2024-02-15-preview\` (ou outra desejada).
> 3. Faça um novo deploy ou reinicie o servidor do projeto.

Como posso ajudar você no mundo do café hoje? Tente me perguntar sobre *"como escolher grãos"* ou *"diferença entre Arábica e Robusta"*!`;
      }

      // Simulate a small delay for realistic typing feeling in demo mode
      await new Promise((resolve) => setTimeout(resolve, 800));

      return NextResponse.json({
        content: reply,
        isDemo: true,
      });
    }
  } catch (error) {
    console.error("Erro interno no servidor:", error);
    return NextResponse.json(
      { error: "Erro interno no servidor ao processar a conversa." },
      { status: 500 }
    );
  }
}
