import React, { useState } from "react";
import { 
  Flame, 
  Droplets, 
  Calculator, 
  AlertCircle, 
  Calendar, 
  Upload, 
  Users, 
  CheckCircle2, 
  Info, 
  Sparkles,
  Download,
  Plus,
  Minus,
  RefreshCw,
  Clock
} from "lucide-react";

export default function App() {
  // Configuración de accesibilidad para adultos mayores: tamaño de letras
  const [fontScale, setFontScale] = useState<"normal" | "grande" | "enorme">("grande");

  // Estados del Servicio
  const [selectedService, setSelectedService] = useState<"gas" | "agua">("gas");

  // Estados de Entradas de Datos
  const [totalPagar, setTotalPagar] = useState<string>("");
  const [periodoFacturado, setPeriodoFacturado] = useState<string>("Abr 10 - May 09");
  
  // Parámetros específicos de Gas
  const [diasTotales, setDiasTotales] = useState<number>(30);
  const [diasInquilino, setDiasInquilino] = useState<number>(9);

  // Simulación de carga de archivos (PDF/Imagen)
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);

  // Estado que almacena el cálculo realizado
  const [calculado, setCalculado] = useState<boolean>(false);
  const [resultadoCalculo, setResultadoCalculo] = useState<{
    periodo: string;
    valorUnitario: number;
    piso1: number;
    piso2: number;
    tipo: "gas" | "agua";
  } | null>(null);

  const [validationError, setValidationError] = useState<string | null>(null);

  // Manejo de la carga ficticia de archivo
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFileName(e.target.files[0].name);
      setValidationError(null);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFileName(e.dataTransfer.files[0].name);
      setValidationError(null);
    }
  };

  // Restablecer calculadora al cambiar de servicio
  const handleServiceChange = (service: "gas" | "agua") => {
    setSelectedService(service);
    setCalculado(false);
    setResultadoCalculo(null);
    setValidationError(null);
    setFileName(null);
    setTotalPagar("");
    if (service === "gas") {
      setPeriodoFacturado("Abr 10 - May 09");
      setDiasTotales(30);
      setDiasInquilino(9);
    } else {
      setPeriodoFacturado("Mar 05 - May 04");
    }
  };

  // Función principal para ejecutar los cálculos (Backend en React)
  const realizarCalculo = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const valorTotal = parseFloat(totalPagar.replace(/[$,.]/g, ""));
    if (isNaN(valorTotal) || valorTotal <= 0) {
      setValidationError("⚠️ Por favor ingrese un 'Valor Total a Pagar' válido y mayor a 0.");
      return;
    }

    if (selectedService === "gas") {
      if (diasTotales <= 0) {
        setValidationError("⚠️ Los días totales facturados deben ser mayores a 0.");
        return;
      }
      if (diasInquilino < 0 || diasInquilino > diasTotales) {
        setValidationError(`⚠️ Los días habitados por el inquilino deben estar entre 0 y los días totales (${diasTotales}).`);
        return;
      }

      // Regla de Oro Gas
      const valorDiario = valorTotal / diasTotales;
      const piso1Gas = valorDiario * diasInquilino;
      const piso2Gas = valorTotal - piso1Gas;

      setResultadoCalculo({
        periodo: periodoFacturado || "No especificado",
        valorUnitario: valorDiario,
        piso1: piso1Gas,
        piso2: piso2Gas,
        tipo: "gas"
      });
      setCalculado(true);

    } else {
      // Regla de Oro Agua
      // Habitantes fijos: Primer piso (2) y Segundo piso (3) -> total 5
      const valorPersona = valorTotal / 5;
      const piso1Agua = valorPersona * 2;
      const piso2Agua = valorPersona * 3;

      setResultadoCalculo({
        periodo: periodoFacturado || "No especificado",
        valorUnitario: valorPersona,
        piso1: piso1Agua,
        piso2: piso2Agua,
        tipo: "agua"
      });
      setCalculado(true);
    }
  };

  // Formateadores de Pesos Colombianos
  const formatCOP = (num: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
      maximumFractionDigits: 1
    }).format(num);
  };

  // Tamaños de fuente basados en las preferencias del usuario mayor
  const getFontSizeClasses = () => {
    switch (fontScale) {
      case "normal":
        return {
          title: "text-2xl md:text-3xl font-extrabold tracking-tight",
          subtitle: "text-base md:text-lg",
          body: "text-sm md:text-base",
          label: "text-sm font-semibold",
          inputDesc: "text-xs",
          button: "text-base py-3 px-6",
          resultValue: "text-xl font-bold",
          explanation: "text-xs italic"
        };
      case "grande":
        return {
          title: "text-3xl md:text-4xl font-black tracking-tight",
          subtitle: "text-lg md:text-xl",
          body: "text-base md:text-lg",
          label: "text-base md:text-lg font-bold",
          inputDesc: "text-xs md:text-sm",
          button: "text-lg md:text-xl py-4 px-8",
          resultValue: "text-2xl md:text-3xl font-black",
          explanation: "text-sm md:text-base italic"
        };
      case "enorme":
        return {
          title: "text-4xl md:text-5xl font-black tracking-tight",
          subtitle: "text-xl md:text-2xl",
          body: "text-lg md:text-xl",
          label: "text-lg md:text-xl font-black",
          inputDesc: "text-sm md:text-base",
          button: "text-xl md:text-2xl py-5 px-10",
          resultValue: "text-3xl md:text-4xl font-extrabold",
          explanation: "text-base md:text-lg italic"
        };
    }
  };

  const fSize = getFontSizeClasses();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] font-sans antialiased pb-12 transition-all duration-300">
      
      {/* Barra de cabecera emulando a Streamlit con línea decorativa */}
      <div className="w-full h-1.5 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-400" id="decorator_bar" />
      
      {/* Menú de control superior (Accesibilidad / Controles Especiales) */}
      <header className="max-w-4xl mx-auto px-4 pt-6 pb-2 flex flex-wrap justify-between items-center gap-4" id="header_controls">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-slate-400" />
          <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-1 rounded">
            Hora Local: 2026-05-21 02:10 UTC
          </span>
        </div>
        
        {/* Selector de Tamaño de Letra especialmente diseñado para adultos mayores */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            👓 Tamaño de Letra:
          </span>
          <div className="flex gap-1">
            <button 
              onClick={() => setFontScale("normal")}
              className={`px-2 py-0.5 rounded text-xs font-bold transition-all ${
                fontScale === "normal" 
                  ? "bg-slate-700 text-white" 
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              }`}
              id="font_normal"
            >
              Normal
            </button>
            <button 
              onClick={() => setFontScale("grande")}
              className={`px-2 py-0.5 rounded text-xs font-bold transition-all ${
                fontScale === "grande" 
                  ? "bg-[#2B6CB0] text-white" 
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              }`}
              id="font_grande"
            >
              Grande
            </button>
            <button 
              onClick={() => setFontScale("enorme")}
              className={`px-2 py-0.5 rounded text-xs font-bold transition-all ${
                fontScale === "enorme" 
                  ? "bg-red-700 text-white animate-pulse" 
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              }`}
              id="font_enorme"
            >
              Muy Grande 👵👨
            </button>
          </div>
        </div>
      </header>

      {/* Contenedor Principal de la Aplicación */}
      <main className="max-w-3xl mx-auto px-4 mt-4" id="main_container">
        
        {/* Título Principal */}
        <div className="text-center mb-8 bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-xs" id="main_title_section">
          <h1 className={`${fSize.title} text-[#1A365D] mb-2`}>
            🏡 Distribución de Facturas
          </h1>
          <p className={`${fSize.subtitle} text-slate-600 max-w-2xl mx-auto font-medium`}>
            Cálculo interactivo y transparente para la vivienda de dos pisos (Primer Piso Arrendado y Segundo Piso Propietarios).
          </p>
        </div>

        {/* Sección 1: Selección de Servicio */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-xs mb-6" id="service_selection_block">
          <h2 className={`${fSize.subtitle} text-[#2B6CB0] font-bold mb-4 flex items-center gap-2`}>
            <span>👉 Selector de Factura:</span>
          </h2>
          <p className={`${fSize.body} text-slate-700 mb-6 font-medium`}>
            Seleccione la factura de servicio público a calcular:
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" id="service_cards_container">
            {/* Opción Gas */}
            <button
              onClick={() => handleServiceChange("gas")}
              className={`flex flex-col items-center justify-center p-6 rounded-xl border-3 transition-all duration-200 text-left ${
                selectedService === "gas"
                  ? "border-[#E2E8F0] bg-orange-50/40 outline-none ring-3 ring-orange-300"
                  : "border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-200"
              }`}
              style={{ minHeight: "140px" }}
              id="select_gas_card"
            >
              <span className="text-4xl mb-2">🔥</span>
              <span className={`font-black tracking-tight text-[#1A365D] ${fSize.subtitle}`}>
                Gas Natural (Vanti)
              </span>
              <span className="text-xs text-orange-600 font-bold mt-1 uppercase tracking-wider">
                Distribución por días habitados
              </span>
            </button>

            {/* Opción Agua */}
            <button
              onClick={() => handleServiceChange("agua")}
              className={`flex flex-col items-center justify-center p-6 rounded-xl border-3 transition-all duration-200 text-left ${
                selectedService === "agua"
                  ? "border-[#E2E8F0] bg-blue-50/40 outline-none ring-3 ring-blue-300"
                  : "border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-200"
              }`}
              style={{ minHeight: "140px" }}
              id="select_agua_card"
            >
              <span className="text-4xl mb-2">💧</span>
              <span className={`font-black tracking-tight text-[#1A365D] ${fSize.subtitle}`}>
                Agua (Acueducto)
              </span>
              <span className="text-xs text-blue-600 font-bold mt-1 uppercase tracking-wider">
                Distribución fija (2 vs 3 personas)
              </span>
            </button>
          </div>

          {/* Caja de Información de Luz no Incluida */}
          <div className="mt-6 bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg flex gap-3" id="light_service_info">
            <Info className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className={`${fSize.body} font-bold text-amber-900`}>
                Nota sobre Energía Eléctrica:
              </p>
              <p className={`${fSize.body} text-amber-800`}>
                El servicio de luz eléctrica no está incluido en la calculadora ya que cuenta con contadores independientes para cada piso.
              </p>
            </div>
          </div>
        </div>

        {/* Formulario de Entrada */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-xs mb-6" id="data_input_block">
          
          {/* Nombre de Servicio Fijado Superior */}
          <div className="pb-4 mb-6 border-b border-slate-100 flex items-center justify-between" id="fixed_header_service">
            <div className="flex items-center gap-3">
              <span className="p-3 bg-slate-100 rounded-xl text-3xl">
                {selectedService === "gas" ? "🔥" : "💧"}
              </span>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  Servicio Activo
                </span>
                <h3 className="text-xl font-bold text-slate-800 leading-tight">
                  {selectedService === "gas" ? "Gas Natural (Vanti)" : "Agua (Acueducto y Alcantarillado)"}
                </h3>
              </div>
            </div>
            
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
              selectedService === "gas" ? "bg-orange-100 text-orange-800" : "bg-blue-100 text-blue-800"
            }`}>
              Cálculo Factura
            </span>
          </div>

          {/* Componente st.file_uploader Simulado */}
          <div className="mb-8" id="file_uploader_sim">
            <label className={`block ${fSize.label} text-[#1E293B] mb-2`}>
              📸 Subir factura de servicio público (Imagen o PDF)
            </label>
            <p className={`${fSize.inputDesc} text-slate-500 mb-3`}>
              Inyecte o arrastre aquí su factura física para su procesamiento, o ingrese los valores manualmente abajo.
            </p>
            
            <div 
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
                dragActive ? "border-blue-500 bg-blue-50/20" : "border-slate-300 hover:border-slate-400 bg-slate-50/50"
              }`}
            >
              <input 
                type="file" 
                id="invoice_picker" 
                className="hidden" 
                accept="image/*,application/pdf"
                onChange={handleFileUpload}
              />
              <label htmlFor="invoice_picker" className="cursor-pointer">
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="p-3 bg-white rounded-full shadow-xs border border-slate-100">
                    <Upload className="w-6 h-6 text-slate-500" />
                  </div>
                  <span className={`${fSize.body} font-bold text-slate-700`}>
                    Haz clic para subir o arrastra tu archivo aquí
                  </span>
                  <span className="text-xs text-slate-400">
                    Soporta formatos PDF, PNG, JPG o JPEG (Opcional)
                  </span>
                </div>
              </label>
            </div>

            {fileName && (
              <div className="mt-3 flex items-center gap-2 bg-emerald-50 text-emerald-800 p-3 rounded-lg border border-emerald-200" id="file_success_indicator">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className={`font-bold ${fSize.body} truncate`}>
                  Factura cargada correctamente: {fileName}
                </span>
                <button 
                  onClick={() => setFileName(null)}
                  className="ml-auto text-xs text-emerald-700 underline font-bold hover:text-emerald-900"
                >
                  Cambiar
                </button>
              </div>
            )}
          </div>

          {/* Campos de Entrada Numéricos y de Fechas */}
          <form onSubmit={realizarCalculo} className="space-y-6" id="input_form">
            <h4 className={`${fSize.body} font-bold text-[#2B6CB0] border-b border-blue-50 pb-2`}>
              ✍️ Por favor complete los siguientes campos:
            </h4>

            {/* Fila 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div>
                <label htmlFor="total_pagar_input" className={`block ${fSize.label} text-[#1E293B] mb-2`}>
                  💰 Valor Total a Pagar ($ COP)
                </label>
                <div className="relative mt-1">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500 font-bold text-lg">
                    $
                  </span>
                  <input
                    type="text"
                    id="total_pagar_input"
                    className="w-full pl-9 pr-4 py-3 border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:ring-3 focus:ring-blue-100 text-lg font-bold"
                    placeholder="Ej. 120.000"
                    value={totalPagar}
                    onChange={(e) => {
                      // Limpiar caracteres no numéricos
                      const raw = e.target.value.replace(/\D/g, "");
                      if (raw) {
                        setTotalPagar(Number(raw).toLocaleString("es-CO"));
                      } else {
                        setTotalPagar("");
                      }
                    }}
                    required
                  />
                </div>
                <p className={`${fSize.inputDesc} text-slate-500 mt-1.5`}>
                  Neto total de la factura sin desglosar seguros, subsidios ni ajustes adicionales.
                </p>
              </div>

              <div>
                <label htmlFor="periodo_input" className={`block ${fSize.label} text-[#2D3748] mb-2`}>
                  📅 Periodo facturado
                </label>
                <input
                  type="text"
                  id="periodo_input"
                  className="w-full mt-1 px-4 py-3 border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:ring-3 focus:ring-blue-100 text-lg font-bold"
                  value={periodoFacturado}
                  onChange={(e) => setPeriodoFacturado(e.target.value)}
                  placeholder={selectedService === "gas" ? "Ej. Abr 10 - May 09" : "Ej. Mar 05 - May 04"}
                  required
                />
                <p className={`${fSize.inputDesc} text-slate-500 mt-1.5`}>
                  Rango de fechas correspondiente al consumo facturado.
                </p>
              </div>

            </div>

            {/* Inputs Condicionales para Gas */}
            {selectedService === "gas" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-orange-50/30 rounded-xl border border-orange-200/50" id="gas_params_subform">
                
                <div>
                  <label htmlFor="dias_totales_input" className={`block ${fSize.label} text-slate-700 mb-1`}>
                    📅 Días Totales Facturados
                  </label>
                  <div className="flex items-center mt-1">
                    <button
                      type="button"
                      onClick={() => setDiasTotales(prev => Math.max(1, prev - 1))}
                      className="px-3 py-3 bg-white border-2 border-slate-300 rounded-l-xl text-slate-600 font-black hover:bg-slate-50"
                    >
                      <Minus className="w-5 h-5" />
                    </button>
                    <input
                      type="number"
                      id="dias_totales_input"
                      className="w-full text-center py-3 border-y-2 border-slate-300 text-lg font-bold focus:outline-none"
                      value={diasTotales}
                      onChange={(e) => setDiasTotales(Math.max(1, parseInt(e.target.value) || 1))}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setDiasTotales(prev => prev + 1)}
                      className="px-3 py-3 bg-white border-2 border-slate-300 rounded-r-xl text-slate-600 font-black hover:bg-slate-50"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                  <p className={`${fSize.inputDesc} text-slate-500 mt-1.5`}>
                    Suele ser de 30 días normalmente.
                  </p>
                </div>

                <div>
                  <label htmlFor="dias_inquilino_input" className={`block ${fSize.label} text-slate-700 mb-1`}>
                    👦 Días que el inquilino habitó
                  </label>
                  <div className="flex items-center mt-1">
                    <button
                      type="button"
                      onClick={() => setDiasInquilino(prev => Math.max(0, prev - 1))}
                      className="px-3 py-3 bg-white border-2 border-slate-300 rounded-l-xl text-slate-600 font-black hover:bg-slate-50"
                    >
                      <Minus className="w-5 h-5" />
                    </button>
                    <input
                      type="number"
                      id="dias_inquilino_input"
                      className="w-full text-center py-3 border-y-2 border-slate-300 text-lg font-bold focus:outline-none"
                      value={diasInquilino}
                      onChange={(e) => setDiasInquilino(Math.max(0, parseInt(e.target.value) || 0))}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setDiasInquilino(prev => Math.min(diasTotales, prev + 1))}
                      className="px-3 py-3 bg-white border-2 border-slate-300 rounded-r-xl text-slate-600 font-black hover:bg-slate-50"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                  <p className={`${fSize.inputDesc} text-slate-500 mt-1.5`}>
                    <strong>Por defecto: 9 días</strong> (referencia ingreso el 01 de mayo de 2026).
                  </p>
                </div>

              </div>
            )}

            {/* Inputs de Agua (Habitantes estáticos) */}
            {selectedService === "agua" && (
              <div className="p-4 bg-blue-50/30 rounded-xl border border-blue-200/50 flex gap-4 items-start" id="agua_params_info">
                <Users className="w-8 h-8 text-blue-600 shrink-0 mt-1" />
                <div>
                  <h5 className={`${fSize.body} font-bold text-blue-900`}>
                    Habitantes registrados en el sistema para Agua:
                  </h5>
                  <ul className="list-disc list-inside mt-2 text-slate-700 space-y-1 font-medium">
                    <li><strong>Primer Piso (Inquilinos):</strong> 2 personas</li>
                    <li><strong>Segundo Piso (Propietarios):</strong> 3 personas</li>
                    <li><strong>Total habitantes de la casa:</strong> 5 personas</li>
                  </ul>
                  <p className="text-xs text-blue-600 font-bold mt-2 uppercase tracking-wide">
                    Distribución de agua será calculada proporcionalmente (2/5 para inquilino, 3/5 para propietario).
                  </p>
                </div>
              </div>
            )}

            {/* Mensajes de Validación */}
            {validationError && (
              <div className="p-4 bg-red-50 text-red-800 rounded-lg border border-red-200 flex gap-2 items-center" id="validation_alert">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <span className="font-bold">{validationError}</span>
              </div>
            )}

            {/* Botón de calcular: Fondo azul oscuro con letras blancas, garantizando un alto contraste */}
            <button
              type="submit"
              className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-black rounded-xl transition-all duration-150 active:scale-95 flex items-center justify-center gap-3 shadow-md border-2 border-[#0F172A] cursor-pointer"
              style={{
                backgroundColor: "#0F172A",
                color: "#FFFFFF",
                fontSize: fontScale === "enorme" ? "1.5rem" : fontScale === "grande" ? "1.25rem" : "1.1rem",
                padding: fontScale === "enorme" ? "20px" : fontScale === "grande" ? "16px" : "14px"
              }}
              id="btn_calcular_distribucion"
            >
              <span>🧮 Calcular Distribución</span>
            </button>
          </form>

        </div>

        {/* Sección 3: Resultados (Structured Output Structure) */}
        {calculado && resultadoCalculo && (
          <div className="bg-white p-6 md:p-8 rounded-2xl border-2 border-slate-300 shadow-md animate-fade-in" id="results_block">
            
            <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3" id="results_title_hdr">
              <span className="text-3xl">📋</span>
              <h3 className="text-xl md:text-2xl font-black text-slate-800">
                Resultados de la Distribución
              </h3>
            </div>

            {/* Contenedor de Formato Exacto Solicitado */}
            <div className="bg-slate-50 border-l-6 border-[#2B6CB0] rounded-r-xl p-6 shadow-inner text-slate-800" id="structured_output_container">
              
              <div className="space-y-4">
                
                {/* -> Periodo facturado */}
                <p className={`${fSize.body} font-bold text-slate-800 flex items-center gap-2`}>
                  <span className="text-blue-600">➔</span>
                  <span>Periodo facturado: <span className="bg-slate-100 px-3 py-1 rounded text-blue-900 border border-slate-200">{resultadoCalculo.periodo}</span></span>
                </p>

                {/* -> Valor por unidad (Condicionado por servicio) */}
                {resultadoCalculo.tipo === "gas" ? (
                  <p className={`${fSize.body} font-bold text-slate-800 flex items-center gap-2`}>
                    <span className="text-blue-600">➔</span>
                    <span>Valor por día: <span className="text-[#2B6CB0] font-black">{formatCOP(resultadoCalculo.valorUnitario)}</span> COP</span>
                  </p>
                ) : (
                  <p className={`${fSize.body} font-bold text-slate-800 flex items-center gap-2`}>
                    <span className="text-blue-600">➔</span>
                    <span>Valor por persona: <span className="text-[#2B6CB0] font-black">{formatCOP(resultadoCalculo.valorUnitario)}</span> COP</span>
                  </p>
                )}

                <div className="border-t border-slate-200 my-4" />

                {/* -> Total Correspondiente a pagar */}
                <p className={`${fSize.body} font-black text-[#1A365D] uppercase tracking-wide text-lg`}>
                  ➔ Total Correspondiente a pagar:
                </p>

                {/* Bloque Primer Piso */}
                <div className="ml-6 pl-4 border-l-3 border-blue-400 py-1 bg-white p-4 rounded-r-lg border border-slate-100 mb-4 shadow-2xs">
                  <p className={`${fSize.body} font-black text-[#1E293B] flex justify-between items-center`}>
                    <span>🔸 Primer Piso (Inquilino):</span>
                    <span className={`text-[#2B6CB0] bg-blue-50 px-3 py-1 rounded ${fSize.resultValue}`}>
                      {formatCOP(resultadoCalculo.piso1)} COP
                    </span>
                  </p>
                  
                  {/* Fórmula Dinámica Texto Plano Solicitada */}
                  <p className={`${fSize.explanation} text-slate-500 font-semibold mt-2 bg-slate-50 p-2.5 rounded border border-slate-100`}>
                    Fórmula aplicada: Valor unitario día/persona * cantidad = Total correspondiente primer piso
                  </p>
                </div>

                {/* Bloque Segundo Piso */}
                <div className="ml-6 pl-4 border-l-3 border-slate-400 py-1 bg-slate-100/50 p-4 rounded-r-lg border border-slate-100 shadow-2xs">
                  <p className={`${fSize.body} font-black text-slate-700 flex justify-between items-center`}>
                    <span>🔸 Segundo Piso (Propietarios):</span>
                    <span className={`text-[#1E293B] bg-slate-200/80 px-3 py-1 rounded ${fSize.resultValue}`}>
                      {formatCOP(resultadoCalculo.piso2)} COP
                    </span>
                  </p>
                  <p className={`${fSize.explanation} text-slate-500 mt-2`}>
                    Fórmula aplicada: Valor Total a pagar - Total Primer Piso = Remanente correspondiente segundo piso
                  </p>
                </div>

              </div>

            </div>

            {/* Resumen explicativo de la metodología de cálculo */}
            <div className="mt-6 p-4 bg-emerald-50 rounded-xl border border-emerald-100 text-emerald-900" id="calculation_guarantee">
              <p className="text-xs font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1.5 mb-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                Matemáticas Transparentes y Seguras:
              </p>
              <p className="text-xs font-medium leading-relaxed">
                {resultadoCalculo.tipo === "gas" ? (
                  <span>
                    El valor del gas se divide por los <strong>{diasTotales} días totales</strong> facturados, obteniendo una cuota fija de <strong>{formatCOP(resultadoCalculo.valorUnitario)} al día</strong>. El Primer Piso paga exactamente los <strong>{diasInquilino} días</strong> que habitó ({formatCOP(resultadoCalculo.valorUnitario)} × {diasInquilino} días = {formatCOP(resultadoCalculo.piso1)}). El Segundo Piso asume el restante ({formatCOP(resultadoCalculo.piso2)}).
                  </span>
                ) : (
                  <span>
                    El valor del acueducto se divide en partes iguales entre los <strong>5 habitantes habitando la casa</strong>, asignando <strong>{formatCOP(resultadoCalculo.valorUnitario)} por habitante</strong>. El Primer Piso (con 2 habitantes) cubre 2 cuotas ({formatCOP(resultadoCalculo.valorUnitario)} × 2 personas = {formatCOP(resultadoCalculo.piso1)}). El Segundo Piso (con 3 habitantes) cubre 3 cuotas ({formatCOP(resultadoCalculo.piso2)}).
                  </span>
                )}
              </p>
            </div>

            {/* Acción para Limpiar / recalcular */}
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => {
                  setCalculado(false);
                  setResultadoCalculo(null);
                }}
                className="flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm font-bold bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg transition-colors cursor-pointer"
                id="btn_limpiar"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Limpiar y Recalcular</span>
              </button>
            </div>

          </div>
        )}

        {/* Sección de exportación del código fuente de Streamlit solicitado */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 md:p-8 border border-slate-800 shadow-xl mt-8" id="export_code_block">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 bg-sky-500 text-slate-900 text-[10px] font-black rounded font-mono uppercase">
                  Código Python Listo
                </span>
                <span className="text-xs text-slate-400 font-mono">app.py</span>
              </div>
              <h4 className="text-lg font-black text-white">
                🐍 ¿Quiere ejecutar la aplicación con Streamlit?
              </h4>
              <p className="text-sm text-slate-400 mt-1 max-w-lg">
                Se ha generado el archivo <code>app.py</code> original solicitado con Streamlit en este mismo espacio. Puede descargarlo u obtenerlo directamente para su entorno de Python local.
              </p>
            </div>

            <a
              href="/app.py"
              download="app.py"
              className="bg-sky-500 hover:bg-sky-450 text-slate-950 font-black rounded-lg py-2.5 px-4 text-center transition-all inline-flex items-center justify-center gap-2 shrink-0 self-start md:self-center text-sm"
              id="btn_download_app_py"
            >
              <Download className="w-4 h-4" />
              <span>Descargar app.py</span>
            </a>
          </div>

          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-300 leading-relaxed">
            <p className="text-emerald-400 font-bold mb-1"># Instrucciones de ejecución en Python local:</p>
            <p className="text-slate-500"># 1. Instale la dependencia requerida:</p>
            <p className="text-sky-300">pip install streamlit</p>
            <p className="text-slate-500 mt-1"># 2. Inicie el servidor local interactivo:</p>
            <p className="text-sky-300">streamlit run app.py</p>
          </div>
        </div>

      </main>

      {/* Footer minimalista sin datos ruidosos */}
      <footer className="text-center mt-12 text-xs text-slate-400 font-medium" id="page_footer">
        <p>Vivienda Bifamiliar • División de Facturas Transparente para Adultos Mayores</p>
        <p className="mt-1">Bogotá D.C., Colombia • 2026</p>
      </footer>

    </div>
  );
}
