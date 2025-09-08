// Direct API calls without using the problematic block system

interface AIResponseConfig {
  provider: 'openai' | 'groq' | 'perplexity'
  model: string
  apiKey: string
  systemPrompt?: string
  maxTokens?: number
  temperature?: number
}

interface DiscordMessage {
  content: string
  channelId: string
  userId: string
  guildId?: string
  username: string
}

export async function generateAIResponse(
  message: DiscordMessage,
  config: AIResponseConfig
): Promise<string> {
  try {
    const systemPrompt = config.systemPrompt || `You are a helpful AI assistant integrated with Discord. 
You are responding to a message from ${message.username} in a Discord channel.
Be conversational, helpful, and concise. Keep responses under 2000 characters to fit Discord's message limit.`

    // 直接調用 AI API，避開 block 系統
    const response = await callAIAPI(message.content, config, systemPrompt)
    return response
  } catch (error) {
    console.error('AI response generation error:', error)
    return 'Sorry, I encountered an error while processing your message. Please try again later.'
  }
}

async function callAIAPI(
  userMessage: string,
  config: AIResponseConfig,
  systemPrompt: string
): Promise<string> {
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userMessage },
  ]

  let apiUrl: string
  let headers: Record<string, string>
  let body: any

  switch (config.provider) {
    case 'openai':
      apiUrl = 'https://api.openai.com/v1/chat/completions'
      headers = {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      }
      body = {
        model: config.model || 'gpt-3.5-turbo',
        messages,
        max_tokens: config.maxTokens || 1000,
        temperature: config.temperature || 0.7,
      }
      break

    case 'groq':
      apiUrl = 'https://api.groq.com/openai/v1/chat/completions'
      headers = {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      }
      body = {
        model: config.model || 'llama-3.1-8b-instant',
        messages,
        max_tokens: config.maxTokens || 1000,
        temperature: config.temperature || 0.7,
      }
      break

    case 'perplexity':
      apiUrl = 'https://api.perplexity.ai/chat/completions'
      headers = {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      }
      body = {
        model: config.model || 'sonar',
        messages,
        max_tokens: config.maxTokens || 1000,
        temperature: config.temperature || 0.7,
      }
      break

    default:
      throw new Error(`Unsupported AI provider: ${config.provider}`)
  }

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const errorData = await response.text()
    console.error(`${config.provider} API error:`, errorData)
    throw new Error(`${config.provider} API request failed`)
  }

  const data = await response.json()
  return data.choices[0].message.content
}


export async function sendDiscordResponse(
  channelId: string,
  content: string,
  botToken: string
): Promise<boolean> {
  try {
    // 直接調用 Discord API，避開有問題的 block 系統
    const response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bot ${botToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: content,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error('Discord API error:', errorData)
      return false
    }

    console.log('Discord message sent successfully')
    return true
  } catch (error) {
    console.error('Discord response sending error:', error)
    return false
  }
}