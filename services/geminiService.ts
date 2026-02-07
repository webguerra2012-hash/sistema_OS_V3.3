
import { GoogleGenAI, Type } from "@google/genai";
import { ServiceOrder, TollInfo, GroundingLink } from "../types";

const osSchema = {
  type: Type.OBJECT,
  properties: {
    orderNumber: { type: Type.STRING },
    date: { type: Type.STRING },
    clientName: { type: Type.STRING },
    clientPhone: { type: Type.STRING, description: "Número de telefone ou WhatsApp extraído. Formatos esperados: (XX) 9XXXX-XXXX, XX9XXXXXXXX, 9XXXX-XXXX." },
    pickupAddress: { type: Type.STRING },
    deliveryAddress: { type: Type.STRING },
    serviceDate: { type: Type.STRING, description: "Data no formato YYYY-MM-DD" },
    serviceTime: { type: Type.STRING, description: "Hora no formato HH:mm" },
    combinedValue: { type: Type.NUMBER },
    paymentMethod: { type: Type.STRING },
    notes: { type: Type.STRING },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING },
          quantity: { type: Type.NUMBER },
          unit: { type: Type.STRING }
        },
        required: ["description", "quantity", "unit"]
      }
    }
  }
};

/**
 * Função utilitária para executar chamadas com Retry e Backoff Exponencial
 */
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3, initialDelay = 1500): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const isRateLimit = error?.status === 429 || error?.message?.includes("429") || error?.message?.includes("Too Many Requests");
      
      if (isRateLimit && i < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, i);
        console.warn(`Atingido limite de cota (429). Tentativa ${i + 1} de ${maxRetries}. Aguardando ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

/**
 * Helper para lidar com erros de chave de API e sinalizar a necessidade de re-seleção.
 */
async function handleAiError(error: any): Promise<never> {
  const errorMessage = error?.message || "";
  const statusCode = error?.status;
  
  console.error("Erro na IA:", error);
  
  if (statusCode === 429 || errorMessage.includes("429")) {
    alert("Limite de requisições excedido (Erro 429). O sistema tentou recuperar automaticamente, mas a cota da sua chave Google AI no nível gratuito é limitada. \n\nSugestão: Aguarde 60 segundos ou vincule sua chave a um projeto com faturamento ativo no Google Cloud.");
  } else if (errorMessage.includes("Requested entity was not found") || errorMessage.includes("API key")) {
    if (typeof window !== 'undefined' && (window as any).aistudio?.openSelectKey) {
      alert("Sua chave de API parece inválida ou não foi encontrada. Por favor, selecione novamente.");
      await (window as any).aistudio.openSelectKey();
    }
  }
  
  throw error;
}

export async function parseTextToOS(text: string): Promise<Partial<ServiceOrder>> {
  const today = new Date().toISOString().split('T')[0];
  
  const callAi = async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview', // Mudança para o Flash: muito mais resiliente a 429 e mais rápido
      contents: `Analise cuidadosamente e extraia os dados deste pedido: "${text}"`,
      config: {
        systemInstruction: `Você é um assistente especializado em logística de mudanças e fretes no Brasil. 
        Sua tarefa é converter mensagens de texto informais em JSON estruturado de alta precisão.
        
        REGRAS CRÍTICAS PARA TELEFONE:
        1. Identifique o número do cliente (WhatsApp/Telefone) em qualquer parte do texto.
        2. Formatos esperados: "21988887777", "21 98888-7777", "(21) 98888-7777", "988887777".
        3. Se encontrar múltiplos números, use o do solicitante.
        4. O campo 'clientPhone' é OBRIGATÓRIO se houver qualquer número de contato.
        
        REGRAS DE LOGÍSTICA:
        - HOJE É: ${today}. Calcule datas relativas ("amanhã", "segunda-feira", etc) corretamente.
        - Veículos mencionados (HR, VUC, 3/4, Bau, Caminhão) devem ir para o campo 'notes'.
        - Liste todos os móveis e caixas no array 'items'.
        
        Retorne estritamente o JSON solicitado.`,
        responseMimeType: "application/json",
        responseSchema: osSchema,
      }
    });
    return JSON.parse(response.text || '{}');
  };

  try {
    return await withRetry(callAi);
  } catch (error: any) {
    return await handleAiError(error);
  }
}

export async function enrichRouteData(
  pickup: string, 
  delivery: string, 
  coords?: { latitude: number, longitude: number }
): Promise<{ distanceKm: number, tolls: TollInfo[], groundingLinks: GroundingLink[] }> {
  
  const callAi = async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Qual a distância rodoviária aproximada entre ${pickup} e ${delivery}? Informe o valor numérico em KM.`,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });

    let fullText = response.text || "";
    let distanceKm = 0;
    const match = fullText.match(/([\d.,]+)\s*km/i);
    if (match) distanceKm = parseFloat(match[1].replace(',', '.'));

    const groundingLinks: GroundingLink[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web) {
          groundingLinks.push({ title: chunk.web.title || "Maps Link", uri: chunk.web.uri });
        }
      });
    }

    return { distanceKm, tolls: [], groundingLinks };
  };

  try {
    return await withRetry(callAi);
  } catch (error: any) {
    return await handleAiError(error);
  }
}
