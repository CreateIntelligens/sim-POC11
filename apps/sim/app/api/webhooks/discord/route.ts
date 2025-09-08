import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { z } from 'zod'
import crypto from 'crypto'
import { generateAIResponse, sendDiscordResponse } from '@/lib/ai-response'

// Discord webhook event schema
const DiscordWebhookSchema = z.object({
  type: z.number(),
  data: z
    .object({
      id: z.string(),
      type: z.number(),
      content: z.string().optional(),
      channel_id: z.string(),
      author: z.object({
        id: z.string(),
        username: z.string(),
        discriminator: z.string(),
        avatar: z.string().nullable(),
        bot: z.boolean().optional(),
      }),
      attachments: z.array(z.any()).default([]),
      embeds: z.array(z.any()).default([]),
      mentions: z.array(z.any()).default([]),
      mention_roles: z.array(z.string()).default([]),
      pinned: z.boolean().default(false),
      mention_everyone: z.boolean().default(false),
      tts: z.boolean().default(false),
      timestamp: z.string(),
      edited_timestamp: z.string().nullable(),
      flags: z.number().optional(),
      components: z.array(z.any()).default([]),
      guild_id: z.string().optional(),
    })
    .optional(),
  guild_id: z.string().optional(),
  channel_id: z.string().optional(),
  member: z.any().optional(),
  user: z.any().optional(),
})

// Verify Discord signature
async function verifyDiscordSignature(
  body: string,
  signature: string,
  publicKey: string
): Promise<boolean> {
  try {
    const headersList = await headers()
    const timestamp = headersList.get('x-signature-timestamp')
    if (!timestamp) return false

    const message = timestamp + body
    const isValid = crypto.verify(
      'ed25519',
      Buffer.from(message),
      publicKey,
      Buffer.from(signature, 'hex')
    )
    return isValid
  } catch (error) {
    console.error('Discord signature verification error:', error)
    return false
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const headersList = await headers()
    const signature = headersList.get('x-signature-ed25519')
    const publicKey = process.env.DISCORD_PUBLIC_KEY

    // Verify Discord signature if public key is configured
    if (publicKey && signature) {
      if (!(await verifyDiscordSignature(body, signature, publicKey))) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
      }
    }

    const webhookData = JSON.parse(body)
    const parsedData = DiscordWebhookSchema.parse(webhookData)

    // Handle Discord interaction types
    switch (parsedData.type) {
      case 1: // PING
        return NextResponse.json({ type: 1 })

      case 2: // APPLICATION_COMMAND
        // Handle slash commands
        return NextResponse.json({
          type: 4,
          data: {
            content: 'Hello from SIM bot! 🤖',
          },
        })

      case 0: // MESSAGE_CREATE (if using gateway events)
        if (parsedData.data && !parsedData.data.author.bot && parsedData.data.content) {
          // Process user message for AI response
          const messageContent = parsedData.data.content
          const channelId = parsedData.data.channel_id
          const userId = parsedData.data.author.id
          const guildId = parsedData.data.guild_id
          const username = parsedData.data.author.username

          console.log('Discord message received:', {
            content: messageContent,
            channelId,
            userId,
            guildId,
            username,
            timestamp: parsedData.data.timestamp,
          })

          // Trigger AI response workflow
          try {
            const botToken = process.env.DISCORD_BOT_TOKEN
            if (!botToken) {
              console.error('DISCORD_BOT_TOKEN environment variable not set')
              return NextResponse.json({ error: 'Bot token not configured' }, { status: 500 })
            }

            const aiConfig = {
              provider: (process.env.AI_PROVIDER as 'openai' | 'groq' | 'perplexity') || 'perplexity',
              model: process.env.AI_MODEL || 'sonar',
              apiKey: process.env.AI_API_KEY || '',
              systemPrompt: process.env.AI_SYSTEM_PROMPT,
              maxTokens: process.env.AI_MAX_TOKENS ? parseInt(process.env.AI_MAX_TOKENS) : 1000,
              temperature: process.env.AI_TEMPERATURE ? parseFloat(process.env.AI_TEMPERATURE) : 0.7,
            }

            if (!aiConfig.apiKey) {
              console.error('AI_API_KEY environment variable not set')
              return NextResponse.json({ error: 'AI API key not configured' }, { status: 500 })
            }

            // Generate AI response
            const aiResponse = await generateAIResponse(
              {
                content: messageContent,
                channelId,
                userId,
                guildId,
                username,
              },
              aiConfig
            )

            // Send response back to Discord
            const success = await sendDiscordResponse(channelId, aiResponse, botToken)

            if (success) {
              console.log('AI response sent successfully')
              return NextResponse.json({ status: 'processed', response_sent: true })
            } else {
              console.error('Failed to send AI response to Discord')
              return NextResponse.json({ status: 'processed', response_sent: false })
            }
          } catch (error) {
            console.error('AI workflow execution error:', error)
            return NextResponse.json({ status: 'processed', error: 'AI response failed' })
          }
        }
        break

      default:
        console.log('Unknown Discord interaction type:', parsedData.type)
    }

    return NextResponse.json({ status: 'ok' })
  } catch (error) {
    console.error('Discord webhook error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'Discord webhook endpoint is active',
    timestamp: new Date().toISOString(),
  })
}