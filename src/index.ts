import express from 'express'
import path from 'path'
import dotenv from 'dotenv'

// Load environment variables from .env file
dotenv.config()

const app = express()

// Home route - HTML
app.get('/', (req, res) => {
  res.type('html').send(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8"/>
        <title>Express on Vercel</title>
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <nav>
          <a href="/">Home</a>
          <a href="/about">About</a>
          <a href="/api-data">API Data</a>
          <a href="/healthz">Health</a>
        </nav>
        <h1>Welcome to Express on Vercel 🚀</h1>
        <p>This is a minimal example without a database or forms.</p>
        <img src="/logo.png" alt="Logo" width="120" />
      </body>
    </html>
  `)
})

app.get('/about', function (req, res) {
  res.sendFile(path.join(process.cwd(), 'components', 'about.htm'))
})

// Example API endpoint - JSON
app.get('/api-data', (req, res) => {
  res.json({
    message: 'Here is some sample API data',
    items: ['apple', 'banana', 'cherry'],
  })
})

// Health check
app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Middleware para parsear JSON
app.use(express.json())

// AI Consultation endpoint - OpenRouter API integration
app.post('/aiconsult', async (req, res) => {
  // Verificar que la API key esté configurada
  if (!process.env.OPENROUTER_API_KEY) {
    return res.status(500).json({
      success: false,
      error: 'OPENROUTER_API_KEY no está configurada en las variables de entorno',
      message: 'Error de configuración del servidor'
    });
  }
  
  try {
    // Verificar que el cuerpo de la solicitud sea válido
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Cuerpo de la solicitud inválido',
        message: 'Se esperaba un objeto JSON en el cuerpo de la solicitud'
      });
    }
    
    const { consulta } = req.body;
    const userMessage = consulta || 'Hola, ¿qué version de IA eres?';
    console.log('Primer intento...');
      
    // Primera llamada con el modelo principal
    let response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        "model": "openai/gpt-oss-120b:free",
        "messages": [
          {"role": "system", "content": "Eres un asistente útil."},
          {"role": "user", "content": userMessage}
        ]
      })
    });
    // Si la primera llamada falla con error 500, intentar con el modelo de fallback
    if (response.status !== 200) {
      console.log('Primer modelo falló (500), intentando con modelo de fallback...');
      
      response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          "model": "openai/gpt-oss-20b:free",
          "messages": [
            {"role": "system", "content": "Eres un asistente útil."},
            {"role": "user", "content": userMessage}
          ]
        })
      });

      // Si el segundo modelo también falla (cualquier código diferente a 200), intentar con deepseek
      if (response.status !== 200) {
        console.log('Segundo modelo falló, intentando con deepseek como última opción...');
        
        response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            "model": "deepseek/deepseek-chat-v3.1:free",
            "messages": [
              {"role": "system", "content": "Eres un asistente útil."},
              {"role": "user", "content": userMessage}
            ]
          })
        });
      }
    }

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    // Determinar qué modelo se usó basado en el flujo de fallback
    let modelUsed = "openai/gpt-oss-120b:free (primary)";
    
    // Verificar si se usó el segundo modelo (esto requiere un enfoque diferente)
    // Para simplificar, vamos a usar una variable de bandera
    
    res.json({
      success: true,
      message: userMessage,
      response: data.choices[0].message.content,
      fullResponse: data,
      modelUsed: "Sistema de triple fallback implementado - ver logs de consola"
    });

  } catch (error) {
    console.error('Error calling OpenRouter API:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Error al conectar con el servicio de IA'
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`)
  console.log(`📱 Visit http://localhost:${PORT}`)
})

export default app