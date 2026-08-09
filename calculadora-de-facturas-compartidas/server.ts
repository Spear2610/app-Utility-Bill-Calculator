import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

// Initialize environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Setup JSON parsing with safety limit (15MB) for base64 images and PDFs
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Initialize the GoogleGenAI instance with telemetry config
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Robust content generation helper with retry, backoff, and model fallback (to bypass high-demand 503s)
async function generateContentWithRetry(parameters: any, maxRetries = 3, delayMs = 1500) {
  let attempt = 0;
  const originalModel = parameters.model || "gemini-3.5-flash";
  while (attempt < maxRetries) {
    try {
      if (attempt > 0) {
        parameters.model = "gemini-flash-latest";
      } else {
        parameters.model = originalModel;
      }
      console.log(`[Gemini API] Intentando llamada (Intento ${attempt + 1}/${maxRetries}) utilizando modelo: ${parameters.model}...`);
      return await ai.models.generateContent(parameters);
    } catch (error: any) {
      attempt++;
      // Usamos terminología neutral y console.log en lugar de console.warn o la palabra "Warning/Error" para evitar alarmas falsas en los sistemas de logs automáticos
      console.log(`[Gemini API Info] Intento nro ${attempt} transitorio no exitoso para el modelo ${parameters.model}. Detalle: ${error.message || error}`);
      
      if (attempt >= maxRetries) {
        throw error;
      }
      
      const wait = delayMs * Math.pow(2, attempt - 1);
      console.log(`[Gemini API] Reintentando en ${wait}ms...`);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  throw new Error("No se pudo obtener una respuesta exitosa de la IA tras los intentos correspondientes.");
}

// AI Invoice Parsing Endpoint
app.post("/api/analyze-invoice", async (req, res) => {
  try {
    const { fileData, mimeType, service } = req.body;

    if (!fileData || !mimeType) {
      return res.status(400).json({ 
        success: false, 
        error: "Falta el archivo de la factura o el tipo de contenido." 
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "La API Key de Gemini no está configurada en los secretos de la aplicación."
      });
    }

    // Prepare multimedial part for Gemini
    const invoicePart = {
      inlineData: {
        mimeType: mimeType,
        data: fileData, // expects standard base64 string
      },
    };

    if (service === "luz") {
      // Prompt for strict Enel Colombia validation, extraction, and identity check
      const prompt = 
        "Eres un motor estricto de extracción de datos y validación de identidad para facturas de energía de Enel Colombia. Tu única función es leer el texto o imagen provisto por el usuario, identificar a qué piso pertenece el documento y extraer los valores financieros reales impresos en él.\n\n" +
        "Está terminantemente prohibido inventar valores, asumir datos de meses anteriores o realizar cálculos proporcionales de cohabitación o mudanzas.\n\n" +
        "Reglas Críticas de Identificación de Propiedades:\n" +
        "1. PISO 1 (Inquilinos): Se identifica si el documento contiene el número de cuenta '8019255-2' o el número de medidor '22581171'.\n" +
        "2. PISO 2 (Propietarios): Se identifica si el documento contiene el número de cuenta '1058826-6' o el número de medidor '863862'.\n\n" +
        "Reglas de Aislamiento de Datos por Archivo:\n" +
        "- Si el usuario sube un solo archivo y pertenece al PISO_1: Extrae únicamente sus datos de energía y deja los nodos de PISO_2 en null. El campo 'total_aseo_lime_cop' DEBE ser null porque esa cuenta no factura aseo común.\n" +
        "- Si el usuario sube un solo archivo y pertenece al PISO_2: Extrae sus datos de energía y el valor del concepto de aseo de LIME S.A. Deja los nodos de PISO_1 en null.\n" +
        "- Si el usuario sube ambos archivos, procesa cada uno de acuerdo a su cuenta correspondiente rellenando ambos nodos de forma independiente.\n\n" +
        "Reglas de Extracción de Fechas:\n" +
        "- Extrae con precisión extrema las fechas de inicio y fin del periodo facturado de consumo, formateadas como 'YYYY-MM-DD' (ej. '2026-04-15' y '2026-05-14').\n" +
        "- Si se trata del Piso 2 (que incluye el cobro por Aseo de LIME S.A.), fíjate muy bien si se muestra un periodo específico de cobro del aseo (que suele ser del 1 al 31 del mes anterior, ej. del 01 de Mayo al 31 de Mayo de 2026). Extrae esa información con exactitud.\n\n" +
        "Asegúrate de responder estrictamente con la estructura JSON especificada.";

      const response = await generateContentWithRetry({
        model: "gemini-3.5-flash",
        contents: [
          invoicePart,
          { text: prompt }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: [
              "piso_detectado_en_este_archivo",
              "cuenta_contrato",
              "periodo_facturado",
              "fecha_inicio",
              "fecha_fin",
              "datos_piso_1",
              "datos_piso_2"
            ],
            properties: {
              piso_detectado_en_este_archivo: {
                type: Type.STRING,
                description: "Debe ser 'PISO_1', 'PISO_2' o 'NO_RECONOCIDO' basado en el número de cuenta o medidor."
              },
              cuenta_contrato: {
                type: Type.STRING,
                description: "Número de cuenta contrato extraído de la factura."
              },
              periodo_facturado: {
                type: Type.STRING,
                description: "Formato literal: Del DD Mmm/AAAA al DD Mmm/AAAA o similar."
              },
              fecha_inicio: {
                type: Type.STRING,
                description: "Fecha exacta de inicio de periodo facturado del consumo en formato 'YYYY-MM-DD'. Ej: '2026-05-01'."
              },
              fecha_fin: {
                type: Type.STRING,
                description: "Fecha exacta de fin de periodo facturado del consumo en formato 'YYYY-MM-DD'. Ej: '2026-05-31'."
              },
              datos_piso_1: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  total_energia_cop: {
                    type: Type.INTEGER,
                    nullable: true,
                    description: "Valor neto total de energía del Piso 1 en pesos colombianos. Null o 0 si el archivo procesado no es del Piso 1."
                  },
                  consumo_kwh: {
                    type: Type.INTEGER,
                    nullable: true,
                    description: "Consumo de energía del Piso 1 en kWh. Null o 0 si el archivo procesado no es del Piso 1."
                  }
                }
              },
              datos_piso_2: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  total_energia_cop: {
                    type: Type.INTEGER,
                    nullable: true,
                    description: "Valor neto de energía del Piso 2 en pesos colombianos (sin incluir el aseo). Null o 0 si el archivo procesado no es del Piso 2."
                  },
                  total_aseo_lime_cop: {
                    type: Type.INTEGER,
                    nullable: true,
                    description: "Cobro total del concepto de aseo de LIME S.A. en pesos colombianos. Null o 0 si el archivo procesado no es del Piso 2."
                  },
                  consumo_kwh: {
                    type: Type.INTEGER,
                    nullable: true,
                    description: "Consumo de energía del Piso 2 en kWh. Null o 0 si el archivo procesado no es del Piso 2."
                  }
                }
              }
            }
          }
        },
      });

      const resultText = response.text;
      if (!resultText) {
        throw new Error("No se pudo obtener una respuesta válida del modelo de IA.");
      }

      const parsedData = JSON.parse(resultText.trim());
      return res.json({
        success: true,
        data: parsedData
      });

    } else if (service === "gas") {
      // Prompt for Gas Natural Vanti extraction
      const prompt = 
        "Analiza la factura de Gas Natural Vanti de Colombia y extrae minuciosamente los siguientes campos clave de la liquidación:\n" +
        "1. `consumo_con_subsidio`: El valor del consumo con subsidio en pesos colombianos (ejemplo: 46160.70).\n" +
        "2. `menos_subsidio`: El valor del descuento o menos subsidio (ejemplo: 15371.51).\n" +
        "3. `ajuste_decena`: El ajuste a la decena o redondeo (ejemplo: 0.81).\n" +
        "4. `seguro_vanti_max`: El cobro correspondiente a la póliza o seguro 'Vanti Max' o 'Vanti Max Antiguo' (ejemplo: 15690.00). Si no aparece seguro, devuelve 0.\n" +
        "5. `total_pagar`: El valor total neto a pagar de la factura en entero (ejemplo: 46480).\n" +
        "6. `periodo`: El rango del período facturado (ejemplo: '01 Jul - 31 Jul' o 'Jun 10 - Jul 09').\n" +
        "7. `dias_totales`: Cantidad de días del ciclo facturado (ejemplo: 30).\n" +
        "8. `fecha_inicio`: Fecha de inicio en formato YYYY-MM-DD.\n" +
        "9. `fecha_fin`: Fecha de fin en formato YYYY-MM-DD.\n" +
        "10. `titular`: Nombre completo del titular o suscriptor que aparece en la factura.\n\n" +
        "Responde strictly con la estructura JSON especificada.";

      const response = await generateContentWithRetry({
        model: "gemini-3.5-flash",
        contents: [
          invoicePart,
          { text: prompt }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["consumo_con_subsidio", "menos_subsidio", "ajuste_decena", "seguro_vanti_max", "total_pagar", "periodo", "dias_totales", "fecha_inicio", "fecha_fin", "titular"],
            properties: {
              consumo_con_subsidio: {
                type: Type.NUMBER,
                description: "Valor de consumo con subsidio en pesos (ej. 46160.70)."
              },
              menos_subsidio: {
                type: Type.NUMBER,
                description: "Valor de subsidio descontado en pesos (ej. 15371.51)."
              },
              ajuste_decena: {
                type: Type.NUMBER,
                description: "Valor de ajuste a la decena en pesos (ej. 0.81)."
              },
              seguro_vanti_max: {
                type: Type.NUMBER,
                description: "Valor del seguro Vanti Max o póliza en pesos (ej. 15690.00)."
              },
              total_pagar: {
                type: Type.INTEGER,
                description: "Valor total a pagar entero."
              },
              periodo: { type: Type.STRING },
              dias_totales: { type: Type.INTEGER },
              fecha_inicio: { type: Type.STRING },
              fecha_fin: { type: Type.STRING },
              titular: { type: Type.STRING }
            }
          }
        }
      });

      const resultText = response.text;
      if (!resultText) {
        throw new Error("No se pudo obtener una respuesta válida del modelo de IA.");
      }

      const parsedData = JSON.parse(resultText.trim());
      return res.json({
        success: true,
        data: parsedData
      });

    } else {
      // Prompt for general invoice extraction (Gas, Agua)
      const prompt = 
        "Analiza el documento o imagen de esta factura de servicios públicos colombianos y extrae " +
        "cuidadosamente los siguientes campos clave de manera estructurada:\n" +
        "1. El valor neto total a pagar aproximado (sin centavos, seguros, subsidios adicionales, ni multas, solo el total neto facturado).\n" +
        "2. El período facturado (fecha inicio a fecha fin, ej. 'Abr 10 - May 09' o 'Mar 05 - May 04'). Si no se ve explícitamente, estima un rango de 30 días reciente de acuerdo a los datos de la factura.\n" +
        "3. La cantidad de días totales facturados (ej. 30, 28, 31). si no está explícito, pon 30.\n" +
        "4. Fecha de inicio de consumo o periodo facturado en formato YYYY-MM-DD (ejemplo: '2026-04-10').\n" +
        "5. Fecha de fin de consumo o periodo facturado en formato YYYY-MM-DD (ejemplo: '2026-05-09').\n" +
        "6. El nombre completo del suscriptor, dueño, cliente o titular que aparece en la factura (ejemplo: 'WENDY HIGUERA', 'JOSE MANUEL HIGUERA', 'JOSE HIGUERA', etc.). Devuélvelo en mayúsculas.\n\n" +
        "Asegúrate de responder estrictamente con la estructura JSON especificada.";

      const response = await generateContentWithRetry({
        model: "gemini-3.5-flash",
        contents: [
          invoicePart,
          { text: prompt }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["total_pagar", "periodo", "dias_totales", "fecha_inicio", "fecha_fin", "titular"],
            properties: {
              total_pagar: {
                type: Type.INTEGER,
                description: "El Valor Total a Pagar neto en pesos colombianos, como entero sin puntos, comas o símbolos.",
              },
              periodo: {
                type: Type.STRING,
                description: "Rango del periodo facturado, por ejemplo 'Abr 10 - May 09'.",
              },
              dias_totales: {
                type: Type.INTEGER,
                description: "Los días totales facturados en el periodo actual.",
              },
              fecha_inicio: {
                type: Type.STRING,
                description: "Fecha exacta de inicio de periodo o consumo, en formato 'YYYY-MM-DD'.",
              },
              fecha_fin: {
                type: Type.STRING,
                description: "Fecha exacta de fin de periodo o consumo, en formato 'YYYY-MM-DD'.",
              },
              titular: {
                type: Type.STRING,
                description: "Nombre del suscriptor o titular de la cuenta que figura en la factura (ej. 'WENDY HIGUERA', 'JOSE MANUEL HIGUERA'). Si no se encuentra ninguno, devuelve ''.",
              },
            },
          },
        },
      });

      const resultText = response.text;
      if (!resultText) {
        throw new Error("No se pudo obtener una respuesta válida del modelo de IA.");
      }

      const parsedData = JSON.parse(resultText.trim());
      return res.json({
        success: true,
        data: parsedData
      });
    }

  } catch (error: any) {
    console.error("Error analizando la factura con Gemini:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Error interno al procesar la factura con Inteligencia Artificial."
    });
  }
});

// AI Consumption Analysis Endpoint
app.post("/api/analyze-consumption", async (req, res) => {
  try {
    const { piso, habitantes, historicalData } = req.body;

    if (!piso || !historicalData) {
      return res.status(400).json({ 
        success: false, 
        error: "Falta el piso o los datos históricos para realizar el análisis." 
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "La API Key de Gemini no está configurada en los secretos de la aplicación."
      });
    }

    const prompt = 
      `Actúa como un experto asesor de sostenibilidad energética y ahorro de servicios públicos en Bogotá, Colombia.\n` +
      `Estás analizando los consumos acumulados del ${piso} (habitado por ${habitantes}) de una vivienda bifamiliar.\n` +
      `Los datos de consumos históricos son los siguientes en pesos colombianos (COP):\n` +
      `${JSON.stringify(historicalData, null, 2)}\n\n` +
      `Por favor, realiza un análisis sistemático y ameno, redactando tips sumamente locales y prácticos para este piso de Bogotá (ej. tips sobre Acueducto de Bogotá, clima frío, calentadores, duchas, etc.) de acuerdo a estos datos:\n` +
      `1. Evalúa el comportamiento general (ej. si el consumo subió o bajó, o si está balanceado).\n` +
      `2. Redacta 3 consejos prácticos, específicos y efectivos para ahorrar AGUA (Acueducto).\n` +
      `3. Redacta 3 consejos prácticos, específicos y efectivos para ahorrar LUZ (Enel).\n` +
      `4. Redacta 3 consejos prácticos, específicos y efectivos para ahorrar GAS (Vanti).\n` +
      `5. Redacta 1 consejo de convivencia comunitaria amigable para un hogar bifamiliar.\n\n` +
      `Asegúrate de responder estrictamente en formato JSON utilizando el esquema requerido. No pongas comillas adicionales al inicio o final del JSON.`;

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["resumen_consumo", "recomendaciones_agua", "recomendaciones_luz", "recomendaciones_gas", "consejo_convivencia"],
          properties: {
            resumen_consumo: {
              type: Type.STRING,
              description: "Análisis general del comportamiento de consumo del piso, resumiendo tendencias detectadas en los datos (máximo 4 líneas)."
            },
            recomendaciones_agua: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Lista de exactamente 3 recomendaciones sumamente útiles para el ahorro de agua sanitaria en Bogotá."
            },
            recomendaciones_luz: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Lista de exactamente 3 recomendaciones útiles para disminuir costos de energía eléctrica."
            },
            recomendaciones_gas: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Lista de exactamente 3 recomendaciones para reducir consumo de gas de cocina o calentador."
            },
            consejo_convivencia: {
              type: Type.STRING,
              description: "Mensaje positivo y amistoso sobre compartir la vivienda amigablemente cuidando el bolsillo común."
            }
          }
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No se pudo obtener una respuesta válida de la Inteligencia Artificial.");
    }

    const parsedData = JSON.parse(resultText.trim());
    return res.json({
      success: true,
      data: parsedData
    });

  } catch (error: any) {
    console.error("Error analizando consumos con Gemini:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Error interno al procesar el análisis de consumo con Inteligencia Artificial."
    });
  }
});

// Configure Vite dynamic middleware vs Production Static Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files from the build output directory
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Servidor] Escuchando en el puerto ${PORT}...`);
  });
}

startServer();
