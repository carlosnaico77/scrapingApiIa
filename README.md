# 🤖 Multi API IA

> **Puente de automatización entre los navegadores web de Inteligencias Artificiales (Gemini, DeepSeek, ChatGPT, etc.) y cualquier aplicación externa a través de una API REST.**

Este proyecto levanta un servidor Express que, al mismo tiempo, abre un navegador Chromium con Playwright. El navegador se conecta a las interfaces web de diferentes IAs (actualmente implementado y funcionando con **Gemini** como primera integración) y, mediante la automatización del DOM, convierte cada petición HTTP de tu API en una interacción real con la interfaz web: escribir prompts, cambiar modelos, generar imágenes, analizar archivos, etc.

---

## 📋 Tabla de Contenidos

- [Requisitos Previos](#-requisitos-previos)
- [Instalación](#-instalación)
- [Variables de Entorno](#-variables-de-entorno)
- [Inicio Rápido](#-inicio-rápido)
- [Arquitectura del Proyecto](#-arquitectura-del-proyecto)
- [Estructura de Directorios](#-estructura-de-directorios)
- [Formato de Respuesta de la API](#-formato-de-respuesta-de-la-api)
- [Endpoints de la API](#-endpoints-de-la-api)
  - [Health Check](#1--health-check)
  - [Listar Modelos](#2--listar-modelos-disponibles)
  - [Listar Conversaciones](#3--listar-historial-de-conversaciones)
  - [Cambiar Modelo](#4--cambiar-modelo-o-nivel-de-pensamiento)
  - [Chat (Texto)](#5--enviar-prompt-de-chat)
  - [Crear Imagen (solo texto)](#5--crear-imagen-desde-texto)
  - [Analizar Imagen](#6--analizar-imagen)
  - [Generar Imagen desde Imagen](#7--generar-imagen-desde-imagen-de-referencia)
- [Servicios Internos](#-servicios-internos)
- [Selectores del DOM (Mapa)](#-selectores-del-dom-mapa)
- [Schemas de Validación (Zod)](#-schemas-de-validación-zod)
- [Tecnologías Utilizadas](#-tecnologías-utilizadas)

---

## 🔧 Requisitos Previos

| Requisito | Versión Mínima |
|-----------|---------------|
| **Node.js** | 18+ |
| **Redis** | 6+ (corriendo localmente o en red) |
| **Navegador Chromium** | Incluido con Playwright |

> [!IMPORTANT]
> La primera vez que se ejecute el proyecto, **el navegador Chromium se abrirá y necesitarás iniciar sesión manualmente en tu cuenta de Google** dentro de `https://gemini.google.com/app`. El perfil del navegador se persiste en la carpeta `.browser-profile/` para que no tengas que volver a hacerlo.

---

## 📦 Instalación

```bash
# Clonar el repositorio
git clone <url-del-repositorio>
cd multi_Api_Ia

# Instalar dependencias
npm install

# Instalar Playwright y su navegador Chromium
npx playwright install chromium
```

---

## 🌍 Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto con el siguiente contenido:

```env
PORT=3500
URLGEMINI=https://gemini.google.com/app
REDIS_URL=redis://localhost:6379
HEADLESS_MODE=false
SINGLE_REQUEST_MODE=true
```

| Variable | Descripción | Valor por Defecto |
|----------|-------------|-------------------|
| `PORT` | Puerto en el que escuchará la API | `3500` |
| `URLGEMINI` | URL base del servicio de Gemini | `https://gemini.google.com/app` |
| `REDIS_URL` | URL de conexión a Redis | `redis://localhost:6379` |
| `HEADLESS_MODE` | Ejecutar navegador de forma oculta (`true`) o visible (`false`) | `false` |
| `SINGLE_REQUEST_MODE` | Encolar peticiones para procesar de una en una (`true`) | `true` |

---

## 🚀 Inicio Rápido

```bash
# Asegúrate de tener Redis corriendo
redis-server

# Iniciar el servidor en modo desarrollo
npm run dev
```

Al ejecutar este comando:
1. Se conecta a Redis y limpia la caché de modelos.
2. Se inicia el servidor Express en el puerto configurado (`3500`).
3. Se lanza un navegador Chromium visible (no headless).
4. El navegador navega a `https://gemini.google.com/app`.
5. Se inicializa el proveedor de Gemini (carga de modelos disponibles y apertura del panel lateral).
6. La API queda lista para recibir peticiones.

---

## 🏗 Arquitectura del Proyecto

```
┌─────────────────┐     HTTP      ┌──────────────┐     Playwright    ┌───────────────────┐
│  App Externa    │ ──────────▶   │  API REST    │  ───────────────▶ │  Navegador        │
│  (tu cliente)   │ ◀──────────   │  Express     │  ◀─────────────── │  Gemini Web       │
└─────────────────┘   JSON        └──────────────┘   DOM / Eventos   └───────────────────┘
                                        │
                                        │ Caché
                                        ▼
                                  ┌──────────────┐
                                  │    Redis     │
                                  └──────────────┘
```

### Flujo de una Petición

```mermaid
sequenceDiagram
    participant Cliente
    participant Router
    participant Controller
    participant Service
    participant Helpers
    participant Navegador as Navegador (Gemini Web)

    Cliente->>Router: POST /api/gemini/chat
    Router->>Router: Middleware validate(Zod)
    Router->>Controller: chat(req, res)
    Controller->>Service: sendPrompt(prompt)
    Service->>Helpers: cerrarModoImagen()
    Service->>Helpers: configurarEditor(prompt)
    Service->>Helpers: enviarPrompt()
    Service->>Helpers: esperarRespuestaCompleta()
    Helpers->>Navegador: Interacción DOM (click, type, wait)
    Navegador-->>Helpers: HTML de la respuesta
    Helpers-->>Service: Contenedor de respuesta
    Service->>Service: Convertir HTML → Markdown (Turndown)
    Service-->>Controller: { markdown, textoPlano }
    Controller-->>Cliente: JSON { success, data }
```

---

## 📁 Estructura de Directorios

```
multi_Api_Ia/
├── .browser-profile/          # Perfil persistente del navegador Chromium
├── .env                       # Variables de entorno
├── package.json
├── tsconfig.json
└── src/
    ├── server.ts              # Punto de entrada: conecta Redis e inicia el servidor
    ├── app.ts                 # Configuración de Express, middlewares y rutas
    │
    ├── router/
    │   ├── index.ts           # MasterRouter: monta /api/health y /api/gemini
    │   └── gemini/
    │       └── geminiRouter.ts    # Rutas específicas de Gemini
    │
    ├── controller/
    │   ├── healthController.ts    # Controlador de Health Check
    │   └── gemini/
    │       └── geminiController.ts # Controlador de Gemini
    │
    ├── services/
    │   ├── servicesNavegator.ts    # Servicio del navegador (Playwright)
    │   ├── redisService.ts        # Servicio de caché con Redis
    │   ├── healthService.ts       # Servicio de salud del servidor
    │   └── gemini/
    │       ├── geminiServices.ts      # Fachada principal de Gemini
    │       ├── geminiChatService.ts    # Servicio de chat (texto)
    │       ├── geminiModelService.ts   # Servicio de modelos y thinking levels
    │       ├── geminiImageService.ts   # Servicio de imágenes
    │       └── geminiHelpers.ts       # Helpers de interacción con el DOM
    │
    ├── maps/
    │   └── gemini/
    │       └── geminiSelectors.ts  # Selectores CSS del DOM de Gemini
    │
    ├── schemas/
    │   └── gemini/
    │       └── geminiSchemas.ts    # Schemas de validación con Zod
    │
    ├── middlewares/
    │   └── validate.ts            # Middleware de validación genérico con Zod
    │
    └── types/
        ├── apiResponse.ts         # Tipos e interfaz de respuesta estándar
        ├── providertypes.ts       # Interfaz base para proveedores de IA
        └── env.d.ts               # Tipado de variables de entorno
```

---

## 📡 Formato de Respuesta de la API

Todas las respuestas siguen un formato estándar:

### ✅ Respuesta Exitosa

```json
{
  "success": true,
  "status": "ok",
  "message": "Operación exitosa",
  "data": { ... }
}
```

### ❌ Respuesta de Error

```json
{
  "success": false,
  "status": "validation_error | internal_error | not_found | ...",
  "message": "Descripción del error",
  "data": { }
}
```

### Códigos de Estado Disponibles

| Código | Significado |
|--------|-------------|
| `ok` | Operación exitosa |
| `created` | Recurso creado |
| `validation_error` | Error de validación en los datos de entrada |
| `not_found` | Recurso no encontrado |
| `unauthorized` | No autenticado |
| `forbidden` | Sin permisos |
| `internal_error` | Error interno del servidor |
| `rate_limit_exceeded` | Límite de peticiones alcanzado |

---

## 📚 Endpoints de la API

> [!NOTE]
> La URL base de todos los endpoints es `http://localhost:3500/api`. El prefijo `/api` se monta en `app.ts` y las rutas de Gemini están bajo `/gemini`.

---

### 1. 💚 Health Check

Verifica que el servidor esté operativo. Retorna el nombre, versión y tiempo activo del servidor.

| Propiedad | Valor |
|-----------|-------|
| **Método** | `GET` |
| **Ruta** | `/api/health` |
| **Autenticación** | Ninguna |
| **Body** | N/A |

#### Ejemplo cURL

```bash
curl -X GET http://localhost:3500/api/health
```

#### Respuesta Exitosa (200)

```json
{
  "success": true,
  "status": "ok",
  "message": "Servidor operativo",
  "data": {
    "name": "multi_api_ia",
    "version": "1.0.0",
    "uptime": "00h 05m 23s"
  }
}
```

---

### 2. 📋 Listar Modelos Disponibles

Obtiene la lista de modelos de IA y niveles de pensamiento disponibles en la interfaz de Gemini. Los resultados se cachean en Redis durante 1 hora.

| Propiedad | Valor |
|-----------|-------|
| **Método** | `GET` |
| **Ruta** | `/api/gemini/models` |
| **Autenticación** | Ninguna |
| **Body** | N/A |

#### Ejemplo cURL

```bash
curl -X GET http://localhost:3500/api/gemini/models
```

#### Respuesta Exitosa (200)

```json
{
  "success": true,
  "status": "ok",
  "message": "Operación exitosa",
  "data": {
    "models": [
      {
        "name": "2.5 Pro",
        "description": "Nuestro modelo más capaz",
        "isActive": true
      },
      {
        "name": "2.5 Flash",
        "description": "Nuestro modelo más rápido",
        "isActive": false
      }
    ],
    "thinkingLevels": [
      {
        "name": "Desactivado",
        "description": "",
        "isActive": false
      },
      {
        "name": "Presupuesto bajo",
        "description": "",
        "isActive": true
      }
    ]
  }
}
```

---

### 3. 📜 Listar Historial de Conversaciones

Obtiene la lista completa de conversaciones previas (su ID y título). Esta información se extrae automáticamente del panel lateral al arrancar la aplicación y se cachea en Redis.

| Propiedad | Valor |
|-----------|-------|
| **Método** | `GET` |
| **Ruta** | `/api/gemini/conversations` |
| **Autenticación** | Ninguna |
| **Body** | N/A |

#### Ejemplo cURL

```bash
curl -X GET http://localhost:3500/api/gemini/conversations
```

#### Respuesta Exitosa (200)

```json
{
  "success": true,
  "status": "ok",
  "message": "Operación exitosa",
  "data": {
    "conversations": [
      {
        "id": "9a2839c7ea31cb5d",
        "title": "Con Audífonos: Una Visualización"
      },
      {
        "id": "247a699712663792",
        "title": "necesito que le coloque un titulo por dentro a esta imagen en letras blancas grandes que diga : bienvenido a fibex telecom"
      }
    ]
  }
}
```

---

### 4. 🔄 Cambiar Modelo o Nivel de Pensamiento

Cambia el modelo activo y/o el nivel de pensamiento en la interfaz de Gemini. Debe proporcionar al menos uno de los dos parámetros.

| Propiedad | Valor |
|-----------|-------|
| **Método** | `POST` |
| **Ruta** | `/api/gemini/models/select` |
| **Content-Type** | `application/json` |
| **Body** | JSON con `modelName` y/o `thinkingLevelName` |

#### Parámetros del Body

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `modelName` | `string` | Al menos uno | Nombre exacto del modelo (tal como aparece en `GET /models`) |
| `thinkingLevelName` | `string` | Al menos uno | Nombre exacto del nivel de pensamiento |

#### Ejemplo cURL — Cambiar solo el modelo

```bash
curl -X POST http://localhost:3500/api/gemini/models/select \
  -H "Content-Type: application/json" \
  -d '{
    "modelName": "2.5 Flash"
  }'
```

#### Ejemplo cURL — Cambiar modelo y nivel de pensamiento

```bash
curl -X POST http://localhost:3500/api/gemini/models/select \
  -H "Content-Type: application/json" \
  -d '{
    "modelName": "2.5 Pro",
    "thinkingLevelName": "Presupuesto alto"
  }'
```

#### Ejemplo cURL — Cambiar solo el nivel de pensamiento

```bash
curl -X POST http://localhost:3500/api/gemini/models/select \
  -H "Content-Type: application/json" \
  -d '{
    "thinkingLevelName": "Presupuesto bajo"
  }'
```

#### Respuesta Exitosa (200)

```json
{
  "success": true,
  "status": "ok",
  "message": "Operación exitosa",
  "data": {}
}
```

#### Error de Validación (400)

```json
{
  "success": false,
  "status": "validation_error",
  "message": "Error de validación en los datos de entrada",
  "data": {
    "errors": [
      {
        "path": "modelName",
        "message": "Debe proveer al menos modelName o thinkingLevelName"
      }
    ]
  }
}
```

---

### 4. 💬 Enviar Prompt de Chat

Envía un prompt de texto a Gemini y recibe la respuesta en formato Markdown y texto plano.

| Propiedad | Valor |
|-----------|-------|
| **Método** | `POST` |
| **Ruta** | `/api/gemini/chat` |
| **Content-Type** | `application/json` |
| **Body** | JSON con `prompt` |

#### Parámetros del Body

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `prompt` | `string` | ✅ Sí | El texto del prompt a enviar |
| `conversationId` | `string` | ❌ No | ID de la conversación existente. Si no se envía, crea una nueva |

#### Ejemplo cURL

```bash
curl -X POST http://localhost:3500/api/gemini/chat \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Explícame qué es la computación cuántica en 3 párrafos"
  }'
```

#### Respuesta Exitosa (200)

```json
{
  "success": true,
  "status": "ok",
  "message": "Operación exitosa",
  "data": {
    "conversationId": "5cd8554a00b9a890",
    "respuesta": {
      "markdown": "## Computación Cuántica\n\nLa computación cuántica es un paradigma...",
      "textoPlano": "Computación Cuántica\n\nLa computación cuántica es un paradigma..."
    }
  }
}
```

---

### 5. 🎨 Crear Imagen desde Texto

Genera una o más imágenes en Gemini a partir de un prompt descriptivo. Activa el modo de creación de imágenes automáticamente.

| Propiedad | Valor |
|-----------|-------|
| **Método** | `POST` |
| **Ruta** | `/api/gemini/create-image` |
| **Content-Type** | `application/json` |
| **Body** | JSON con `prompt` |

#### Parámetros del Body

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `prompt` | `string` | ✅ Sí | Descripción de la imagen a generar |
| `conversationId` | `string` | ❌ No | ID de la conversación existente. Si no se envía, crea una nueva |

#### Ejemplo cURL

```bash
curl -X POST http://localhost:3500/api/gemini/create-image \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Un gato astronauta flotando en el espacio con la tierra de fondo, estilo realista"
  }'
```

#### Respuesta Exitosa (200)

```json
{
  "success": true,
  "status": "ok",
  "data": {
    "conversationId": "5cd8554a00b9a890",
    "imagenes": [
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
    ]
  }
}
```

> [!TIP]
> Las imágenes se devuelven como cadenas **Base64 con prefijo data URI** (`data:image/png;base64,...`). Puedes usarlas directamente en una etiqueta `<img src="...">` de HTML o decodificarlas y guardarlas como archivo.

---

### 6. 🔍 Analizar Imagen

Sube una imagen a Gemini para que la analice. Opcionalmente incluye un prompt con instrucciones específicas de análisis. El modo de creación de imágenes se desactiva automáticamente.

| Propiedad | Valor |
|-----------|-------|
| **Método** | `POST` |
| **Ruta** | `/api/gemini/analyze-image` |
| **Content-Type** | `multipart/form-data` |
| **Body** | Archivo `imagen` + campo `prompt` (opcional) |

#### Parámetros del Body (form-data)

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `imagen` | `file` | ✅ Sí | Archivo de imagen (jpg, png, webp, etc.) |
| `prompt` | `string` | ❌ No | Instrucciones para el análisis. Si no se envía, se usa `"Analiza esta imagen"` |
| `conversationId` | `string` | ❌ No | ID de la conversación existente. Si no se envía, crea una nueva |

#### Ejemplo cURL — Sin prompt personalizado

```bash
curl -X POST http://localhost:3500/api/gemini/analyze-image \
  -F "imagen=@/ruta/a/tu/foto.jpg"
```

#### Ejemplo cURL — Con prompt personalizado

```bash
curl -X POST http://localhost:3500/api/gemini/analyze-image \
  -F "imagen=@/ruta/a/tu/foto.jpg" \
  -F "prompt=Describe todos los objetos que ves en esta imagen y sus colores"
```

#### Respuesta Exitosa (200)

```json
{
  "success": true,
  "status": "ok",
  "message": "Operación exitosa",
  "data": {
    "conversationId": "5cd8554a00b9a890",
    "resultado": {
      "markdown": "## Análisis de la Imagen\n\nEn la imagen se observa...",
      "textoPlano": "Análisis de la Imagen\n\nEn la imagen se observa..."
    }
  }
}
```

#### Error — Sin imagen adjunta (400)

```json
{
  "success": false,
  "status": "validation_error",
  "message": "No se ha proporcionado ninguna imagen en la petición.",
  "data": {}
}
```

---

### 7. 🖼️ Generar Imagen desde Imagen de Referencia

Envía una imagen base junto con un prompt para que Gemini genere una nueva imagen basada en ella (edición, transformación de estilo, etc.). Activa el modo de creación de imágenes automáticamente.

| Propiedad | Valor |
|-----------|-------|
| **Método** | `POST` |
| **Ruta** | `/api/gemini/generate-image-from-image` |
| **Content-Type** | `multipart/form-data` |
| **Body** | Archivo `imagen` + campo `prompt` (obligatorio) |

#### Parámetros del Body (form-data)

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `imagen` | `file` | ✅ Sí | Imagen de referencia (jpg, png, webp, etc.) |
| `prompt` | `string` | ✅ Sí | Instrucción de qué hacer con la imagen |
| `conversationId` | `string` | ❌ No | ID de la conversación existente. Si no se envía, crea una nueva |

#### Ejemplo cURL — Transformar estilo

```bash
curl -X POST http://localhost:3500/api/gemini/generate-image-from-image \
  -F "imagen=@/ruta/a/tu/foto.jpg" \
  -F "prompt=Transforma esta imagen a un estilo de pintura al óleo renacentista"
```

#### Ejemplo cURL — Editar contenido de la imagen

```bash
curl -X POST http://localhost:3500/api/gemini/generate-image-from-image \
  -F "imagen=@/ruta/a/tu/foto.png" \
  -F "prompt=Elimina el fondo y reemplázalo por una playa tropical al atardecer"
```

#### Ejemplo cURL — Generar variaciones

```bash
curl -X POST http://localhost:3500/api/gemini/generate-image-from-image \
  -F "imagen=@/ruta/a/tu/logo.png" \
  -F "prompt=Genera una versión cyberpunk de este logo con colores neón"
```

#### Respuesta Exitosa (200)

```json
{
  "success": true,
  "status": "ok",
  "data": {
    "conversationId": "5cd8554a00b9a890",
    "imagenes": [
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
    ]
  }
}
```

#### Error — Sin imagen adjunta (400)

```json
{
  "success": false,
  "status": "validation_error",
  "message": "No se ha proporcionado ninguna imagen base en la petición.",
  "data": {}
}
```

#### Error — Sin prompt (400)

```json
{
  "success": false,
  "status": "validation_error",
  "message": "El parámetro \"prompt\" es obligatorio y debe ser un texto.",
  "data": {}
}
```

---

## 🔩 Servicios Internos

### NavigatorService (`servicesNavegator.ts`)

Es el corazón de la automatización. Gestiona el ciclo de vida completo del navegador:

- **Lanza Chromium** con un perfil persistente (`.browser-profile/`) para mantener la sesión de Google.
- Se ejecuta en modo **headless: false** (visible) para permitir el login manual la primera vez.
- **Abre una pestaña por proveedor** y navega a la URL correspondiente.
- Expone el método `getPaginaPorProveedor('gemini')` que devuelve la instancia `Page` de Playwright para ese proveedor.
- Al apagar el servidor (`SIGTERM` / `SIGINT`), cierra el navegador limpiamente.

### RedisService (`redisService.ts`)

Servicio de caché simple con Redis:

- **`setCache(key, value, ttlSeconds)`**: Almacena un valor serializado en JSON con expiración.
- **`getCache<T>(key)`**: Recupera y deserializa un valor.
- **`deleteCache(key)`**: Elimina una clave de la caché.
- Se usa para cachear la lista de modelos disponibles (`gemini:models`) durante 1 hora.

### GeminiHelpers (`geminiHelpers.ts`)

Clase estática con métodos utilitarios para interactuar con el DOM de Gemini:

| Método | Descripción |
|--------|-------------|
| `cerrarModoImagen()` | Cierra el modo de creación de imágenes si está activo |
| `configurarEditor()` | Limpia el editor y escribe el prompt carácter por carácter |
| `esperarRespuestaCompleta()` | Espera a que Gemini termine de generar la respuesta de texto |
| `obtenerUltimaRespuesta()` | Obtiene el contenedor DOM de la última respuesta |
| `enviarPrompt()` | Hace clic en el botón de envío |
| `esperarImagenCompleta()` | Espera a que las imágenes generadas estén completamente cargadas |
| `activarModoImagen()` | Activa el modo de creación de imágenes |
| `obtenerContadorRespuestas()` | Cuenta las respuestas actuales en el chat |
| `esperarCargaArchivo()` | Espera a que un archivo adjunto termine de subirse |
| `pegarImagenEnEditor()` | Simula un evento de pegado (`ClipboardEvent`) para adjuntar una imagen |

---

## 🗺 Selectores del DOM (Mapa)

Los selectores CSS que se usan para localizar elementos en la interfaz de Gemini están centralizados en `src/maps/gemini/geminiSelectors.ts`:

| Grupo | Selector | Descripción |
|-------|----------|-------------|
| **Menu** | `Button` | Botón para abrir el menú de modelos |
| **Menu** | `ModelItems` | Elementos del menú con `data-mode-id` |
| **Menu** | `ModelLabel` / `ModelSublabel` | Nombre y descripción de cada modelo |
| **Menu** | `ThinkingLevelHoverItem` | Elemento que muestra niveles de pensamiento al hacer hover |
| **Chat** | `InputEditor` | Editor de texto (Quill) donde se escribe el prompt |
| **Chat** | `SendButton` | Botón de enviar mensaje |
| **Response** | `Container` | Contenedor `<response-container>` de cada respuesta |
| **Response** | `Text` | Panel Markdown de la respuesta |
| **Response** | `ActionButtons` | Botones de acción debajo de la respuesta |
| **Response** | `Images` | Imágenes dentro de la respuesta |
| **Sidenav** | `CollapsedContainer` | Panel lateral colapsado |
| **Tools** | `MenuButton` / `CreateImageOption` | Botón de herramientas y opción de crear imagen |
| **Uploader** | `Preview` | Vista previa de archivos adjuntos |
| **Drawer** | `ActiveDrawerButton` | Botón activo del drawer (modo imagen) |

> [!WARNING]
> Estos selectores dependen de la estructura actual del DOM de `gemini.google.com`. Si Google actualiza la interfaz, será necesario actualizar este mapa de selectores.

---

## ✅ Schemas de Validación (Zod)

El middleware `validate.ts` usa schemas de Zod para validar el body de las peticiones antes de que lleguen al controlador.

### `SelectModelSchema`

```typescript
{
  modelName?: string,          // Nombre del modelo (opcional si se envía thinkingLevelName)
  thinkingLevelName?: string   // Nivel de pensamiento (opcional si se envía modelName)
}
// Regla: al menos uno de los dos debe estar presente
```

### `SendPromptSchema`

```typescript
{
  prompt: string   // Texto del prompt (obligatorio, mínimo 1 carácter)
}
```

---

## 🛠 Tecnologías Utilizadas

| Tecnología | Uso |
|-----------|-----|
| **TypeScript** | Lenguaje principal |
| **Express 5** | Framework del servidor HTTP |
| **Playwright** | Automatización del navegador Chromium |
| **Redis** | Caché de datos (modelos disponibles) |
| **Zod** | Validación de schemas de entrada |
| **Turndown** | Conversión de HTML → Markdown |
| **Multer** | Manejo de archivos `multipart/form-data` |
| **Morgan** | Logger de peticiones HTTP |
| **TSX** | Ejecución directa de TypeScript sin compilar |

---

## 📝 Resumen de Rutas

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/health` | Estado del servidor |
| `GET` | `/api/gemini/models` | Listar modelos disponibles |
| `GET` | `/api/gemini/conversations` | Listar historial de conversaciones |
| `POST` | `/api/gemini/models/select` | Cambiar modelo / nivel de pensamiento |
| `POST` | `/api/gemini/chat` | Enviar prompt de texto |
| `POST` | `/api/gemini/create-image` | Crear imagen desde texto |
| `POST` | `/api/gemini/analyze-image` | Analizar una imagen |
| `POST` | `/api/gemini/generate-image-from-image` | Generar imagen desde imagen de referencia |

---

> **Autor:** Carlos Lozano
