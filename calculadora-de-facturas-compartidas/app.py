import streamlit as st

# Configuración de página de Streamlit
st.set_page_config(
    page_title="Calculadora de Facturas Compartidas",
    page_icon="📅",
    layout="centered",
    initial_sidebar_state="collapsed"
)

# Estilización personalizada para mejorar legibilidad y contraste (ideal para adultos mayores)
st.markdown("""
    <style>
    /* Estilos generales para fuentes más grandes y legibles */
    html, body, [class*="css"] {
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        font-size: 110%;
        color: #2D3748;
    }
    
    /* Configuración de la paleta clara y limpia para el fondo */
    .stApp {
        background-color: #F7FAFC;
    }
    
    /* Estilo general para los títulos principales */
    h1 {
        font-size: 2.3rem !important;
        font-weight: 800 !important;
        color: #1A365D !important;
        margin-bottom: 0.5rem !important;
    }
    
    h2, h3 {
        font-size: 1.6rem !important;
        color: #2B6CB0 !important;
        font-weight: 700 !important;
    }
    
    /* Estilo especial para los contenedores y tarjetas */
    .service-card {
        background-color: #FFFFFF;
        border: 2px solid #E2E8F0;
        border-radius: 16px;
        padding: 24px;
        text-align: center;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
        cursor: pointer;
        transition: all 0.2s ease-in-out;
    }
    .service-card:hover {
        border-color: #3182CE;
        transform: translateY(-2px);
    }
    
    /* Botón principal de calcular: Fondo azul oscuro y letras blancas para alto contraste */
    div.stButton > button {
        background-color: #0F172A !important;  /* Azul oscuro / Slate negro elegante (alto contraste) */
        color: #FFFFFF !important;             /* Letras blancas */
        font-size: 1.35rem !important;
        font-weight: 700 !important;
        padding: 14px 28px !important;
        border-radius: 12px !important;
        border: 2px solid #0F172A !important;
        width: 100% !important;
        box-shadow: 0 4px 10px rgba(15, 23, 42, 0.2) !important;
        transition: all 0.2s ease;
    }
    
    div.stButton > button:hover {
        background-color: #1E293B !important;
        border-color: #1E293B !important;
        transform: scale(1.01);
    }
    
    /* Etiquetas de entradas más visibles */
    label {
        font-size: 1.2rem !important;
        font-weight: 600 !important;
        color: #1E293B !important;
        margin-bottom: 6px !important;
    }
    
    /* Modificación de Inputs y cajas grandes */
    .stNumberInput input, .stTextInput input {
        font-size: 1.25rem !important;
        padding: 10px 14px !important;
        border-radius: 8px !important;
    }
    
    /* Estilo del contenedor de resultados */
    .resultado-container {
        background-color: #F8FAFC;
        border-left: 6px solid #2B6CB0;
        border-radius: 8px;
        padding: 22px;
        margin-top: 20px;
        box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.02);
    }
    
    /* Badges o etiquetas explicativas */
    .badge-piso {
        font-weight: bold;
        color: #2D3748;
        font-size: 1.15rem;
    }
    
    /* Alerta/Texto explicativo inferior */
    .formula-texto {
        font-size: 0.95rem;
        color: #4A5568 !important;
        margin-top: 2px;
        margin-bottom: 12px;
        font-style: italic;
    }
    </style>
""", unsafe_allow_html=True)

# Encabezado Principal
st.title("🏡 Distribución de Facturas")
st.markdown("<p style='font-size: 1.15rem; color: #4A5568; margin-bottom: 24px;'>Cálculo interactivo y transparente para la vivienda de dos pisos (Primer Piso Arrendado y Segundo Piso Propietarios).</p>", unsafe_allow_html=True)

# Sección 1: Selección de Servicio
st.subheader("Seleccione la factura de servicio público a calcular")

# Selector visual con botones grandes alineados horizontalmente
col_gas, col_agua = st.columns(2)

# Inicializar sesión de Streamlit para el servicio seleccionado
if 'selected_service' not in st.session_state:
    st.session_state.selected_service = "Gas"

with col_gas:
    if st.button("🔥 Gas Natural (Vanti)", key="btn_gas", use_container_width=True):
        st.session_state.selected_service = "Gas"

with col_agua:
    if st.button("💧 Agua (Acueducto)", key="btn_agua", use_container_width=True):
        st.session_state.selected_service = "Agua"

# Mensaje informativo sobre luz
st.info("ℹ️ **Nota:** El servicio de luz eléctrica no está incluido en la calculadora ya que cuenta con contadores independientes para cada piso.")

st.markdown("---")

# Obtener servicio actual
servicio = st.session_state.selected_service

# Título de carga de datos dinamizado
if servicio == "Gas":
    st.markdown("### 🔥 Gas Natural (Vanti)")
    st.markdown("#### Cálculo factura de servicio público")
else:
    st.markdown("### 💧 Agua (Acueducto y Alcantarillado)")
    st.markdown("#### Cálculo factura de servicio público")

# Carga de archivos opcional
uploaded_file = st.file_uploader(
    "📸 Subir factura de servicio público (Imagen o PDF)", 
    type=["pdf", "png", "jpg", "jpeg"],
    help="Opcional. Puede procesar el cálculo ingresando los datos manualmente a continuación si no sube ningún archivo."
)

if uploaded_file is not None:
    st.success(f"✔️ Archivo cargado correctamente: {uploaded_file.name}")

# Formulario de entrada de datos
st.markdown("<p style='font-size: 1.1rem; font-weight: bold; color: #2B6CB0; margin-top:10px;'>Por favor complete los siguientes campos:</p>", unsafe_allow_html=True)

if servicio == "Gas":
    # Entradas para GAS
    col1, col2 = st.columns(2)
    with col1:
        total_pagar = st.number_input(
            "💰 Valor Total a Pagar ($ COP)", 
            min_value=0.0, 
            value=0.0, 
            step=100.0,
            help="Neto de la factura, sin desglosar seguros, subsidios ni ajustes adicionales."
        )
        periodo = st.text_input("📅 Periodo facturado (ej. Abr 10 - May 09)", value="Abr 10 - May 09")
        
    with col2:
        dias_totales = st.number_input("📅 Días Totales Facturados", min_value=1, value=30, step=1)
        dias_inquilino = st.number_input(
            "👦 Días que el inquilino habitó en el periodo", 
            min_value=0, 
            max_value=int(dias_totales) if dias_totales > 0 else 100, 
            value=9, 
            step=1,
            help="Por defecto 9 días, tomando como referencia el ingreso el 01 de mayo de 2026."
        )
        
    # Botón Calcular Gas
    calcular = st.button("🧮 Calcular Distribución")
    
    if calcular:
        if total_pagar <= 0:
            st.error("⚠️ Por favor, ingrese un Valor Total a Pagar superior a $0 o complete los campos.")
        else:
            # Lógica de Cálculo Gas (Línea de Tiempo Compartida)
            # 1. Valor Diario Total = Valor Total a Pagar / Días Totales Facturados
            valor_diario_total = total_pagar / dias_totales
            # 2. Valor Periodo Compartido (Mitad y Mitad) = (Valor Diario Total * Días que el Inquilino Habitó) / 2
            valor_periodo_compartido = (valor_diario_total * dias_inquilino) / 2
            # 3. Valor Periodo Solo (100% Segundo Piso) = Valor Diario Total * (Días Totales Facturados - Días que el Inquilino Habitó)
            valor_periodo_solo = valor_diario_total * (dias_totales - dias_inquilino)
            
            # Resultados Finales:
            total_primer_piso = valor_periodo_compartido
            total_segundo_piso = valor_periodo_solo + valor_periodo_compartido
            
            # Detalle de costo compartido total
            costo_compartido_total = valor_diario_total * dias_inquilino
            
            # Mostrar resultados exacta como solicita la estructura de salida de plantilla
            st.markdown("---")
            st.markdown("### 📋 Resultados de la Distribución")
            
            st.markdown(f"""
            <div class="resultado-container">
                <p style="font-size: 1.15rem; margin-bottom: 8px;"><strong>-> Periodo facturado:</strong> {periodo}</p>
                <p style="font-size: 1.15rem; margin-bottom: 8px;"><strong>-> Valor total de la factura por día:</strong> ${valor_diario_total:,.2f} COP</p>
                <p style="font-size: 1.15rem; margin-bottom: 8px;"><strong>-> Costo del tiempo compartido ({int(dias_inquilino)} días):</strong> ${costo_compartido_total:,.2f} COP <span style="font-size: 0.95rem; color: #718096; font-style: italic;">(A cada piso le corresponde la mitad, es decir, ${valor_periodo_compartido:,.2f} COP)</span></p>
                <hr style="border: 0; border-top: 1px solid #CBD5E0; margin: 15px 0;">
                <p style="font-size: 1.35rem; font-weight: bold; color: #1A365D; margin-bottom: 12px;">-> Total Correspondiente a pagar:</p>
                
                <div style="margin-left: 20px; display: flex; flex-direction: column; gap: 16px;">
                    <div>
                        <p class="badge-piso">🔸 Primer Piso: <span style="font-size: 1.45rem; color: #2B6CB0; font-weight: 800;">${total_primer_piso:,.2f} COP</span></p>
                        <p class="formula-texto" style="font-size: 1rem; color: #4A5568;">Fórmula: Se cobra el 50% de los días habitados conjuntamente.</p>
                    </div>
                    
                    <div>
                        <p class="badge-piso">🔸 Segundo Piso: <span style="font-size: 1.45rem; color: #2D3748; font-weight: 800;">${total_segundo_piso:,.2f} COP</span></p>
                        <p class="formula-texto" style="font-size: 1rem; color: #4A5568;">Fórmula: Se cobra el 100% de los días que estuvo solo + el 50% de los días compartidos.</p>
                    </div>
                </div>
            </div>
            """, unsafe_allow_html=True)

else:
    # Entradas para AGUA
    col1, col2 = st.columns(2)
    with col1:
        total_pagar = st.number_input(
            "💰 Valor Total a Pagar ($ COP)", 
            min_value=0.0, 
            value=0.0, 
            step=100.0,
            help="Neto de la factura directamente recibido, sin desglosar ajustes ni subsidios."
        )
    with col2:
        periodo = st.text_input("📅 Periodo facturado (ej. Mar 05 - May 04)", value="Mar 05 - May 04")
        
    # Explicación fija de los habitantes para Agua
    st.info("👥 **Información de habitantes fija:**\n"
            "- **Primer Piso (Arrendado):** 2 personas\n"
            "- **Segundo Piso (Propietarios):** 3 personas\n"
            "- **Total ocupantes de la casa:** 5 personas")
            
    # Botón Calcular Agua
    calcular = st.button("🧮 Calcular Distribución")
    
    if calcular:
        if total_pagar <= 0:
            st.error("⚠️ Por favor, ingrese un Valor Total a Pagar superior a $0 o complete los campos.")
        else:
            # Lógica de Cálculo Agua
            # 1. Habitantes Totales = 5 (2 del Primer Piso + 3 del Segundo Piso).
            # 2. Valor Unitario por Persona = Valor Total a Pagar / 5
            valor_persona = total_pagar / 5
            # 3. Total Primer Piso = Valor Unitario por Persona * 2 personas
            piso1_agua = valor_persona * 2
            # 4. Total Segundo Piso = Valor Unitario por Persona * 3 personas
            piso2_agua = valor_persona * 3
            
            # Mostrar resultados exacta como solicita la estructura de salida de plantilla
            st.markdown("---")
            st.markdown("### 📋 Resultados de la Distribución")
            
            st.markdown(f"""
            <div class="resultado-container">
                <p style="font-size: 1.15rem; margin-bottom: 8px;"><strong>-> Periodo facturado:</strong> {periodo}</p>
                <p style="font-size: 1.15rem; margin-bottom: 8px;"><strong>-> Valor unitario por persona:</strong> ${valor_persona:,.2f} COP por cada habitante</p>
                <hr style="border: 0; border-top: 1px solid #CBD5E0; margin: 15px 0;">
                <p style="font-size: 1.35rem; font-weight: bold; color: #1A365D; margin-bottom: 12px;">-> Total Correspondiente a pagar:</p>
                
                <div style="margin-left: 20px; display: flex; flex-direction: column; gap: 16px;">
                    <div>
                        <p class="badge-piso">🔸 Primer Piso (2 personas): <span style="font-size: 1.45rem; color: #2B6CB0; font-weight: 800;">${piso1_agua:,.2f} COP</span></p>
                        <p class="formula-texto" style="font-size: 1rem; color: #4A5568;">Fórmula aplicada: Valor por persona * 2 habitantes = Total correspondiente primer piso.</p>
                    </div>
                    
                    <div>
                        <p class="badge-piso">🔸 Segundo Piso (3 personas): <span style="font-size: 1.45rem; color: #2D3748; font-weight: 800;">${piso2_agua:,.2f} COP</span></p>
                        <p class="formula-texto" style="font-size: 1rem; color: #4A5568;">Fórmula aplicada: Valor por persona * 3 habitantes = Total correspondiente segundo piso.</p>
                    </div>
                </div>
            </div>
            """, unsafe_allow_html=True)
