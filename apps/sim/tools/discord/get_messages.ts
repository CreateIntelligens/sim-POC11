import type {
	DiscordGetMessagesParams,
	DiscordGetMessagesResponse,
} from "@/tools/discord/types";
import type { ToolConfig } from "@/tools/types";

export const discordGetMessagesTool: ToolConfig<
	DiscordGetMessagesParams,
	DiscordGetMessagesResponse
> = {
	id: "discord_get_messages",
	name: "Discord Get Messages",
	description: "Retrieve messages from a Discord channel",
	version: "1.0.0",

	params: {
		botToken: {
			type: "string",
			required: true,
			visibility: "user-only",
			description: "The bot token for authentication",
		},
		channelId: {
			type: "string",
			required: true,
			visibility: "user-only",
			description: "The Discord channel ID to retrieve messages from",
		},
		limit: {
			type: "number",
			required: false,
			visibility: "user-only",
			description:
				"Maximum number of messages to retrieve (default: 10, max: 100)",
		},
		keyword: {
			type: "string",
			required: false,
			visibility: "user-only",
			description: "Filter messages containing this keyword",
		},
		mentionFilter: {
			type: "string",
			required: false,
			visibility: "user-only",
			description: "Filter messages mentioning this user (username or ID)",
		},
		excludeBots: {
			type: "boolean",
			required: false,
			visibility: "user-only",
			description: "Exclude messages from bot accounts",
		},
	},

	request: {
		url: (params: DiscordGetMessagesParams) => {
			const limit = Math.min(params.limit || 10, 100);
			return `https://discord.com/api/v10/channels/${params.channelId}/messages?limit=${limit}`;
		},
		method: "GET",
		headers: (params) => {
			const headers: Record<string, string> = {
				"Content-Type": "application/json",
			};

			if (params.botToken) {
				headers.Authorization = `Bot ${params.botToken}`;
			}

			return headers;
		},
	},

	transformResponse: async (response, params) => {
		const allMessages = await response.json();
		let filteredMessages = [...allMessages];

		// Apply filters
		if (params?.keyword) {
			const keyword = params.keyword.toLowerCase();
			filteredMessages = filteredMessages.filter((msg: any) =>
				msg.content.toLowerCase().includes(keyword),
			);
		}

		if (params?.mentionFilter) {
			const mention = params.mentionFilter;
			filteredMessages = filteredMessages.filter((msg: any) => {
				// Check if message mentions the user (either by username or ID)
				return msg.mentions.some(
					(user: any) =>
						user.username === mention ||
						user.id === mention ||
						msg.content.includes(`<@${mention}>`) ||
						msg.content.includes(`@${mention}`),
				);
			});
		}

		if (params?.excludeBots !== false) {
			filteredMessages = filteredMessages.filter((msg: any) => !msg.author.bot);
		}

		return {
			success: true,
			output: {
				message: `Retrieved ${filteredMessages.length} messages from Discord channel (filtered from ${allMessages.length} total)`,
				data: {
					messages: filteredMessages,
					channel_id: allMessages.length > 0 ? allMessages[0].channel_id : "",
					total_messages: allMessages.length,
					filtered_messages: filteredMessages.length,
				},
			},
		};
	},

	outputs: {
		message: { type: "string", description: "Success or error message" },
		data: {
			type: "object",
			description: "Discord messages data",
			properties: {
				messages: {
					type: "array",
					description: "Array of Discord messages with full metadata",
					items: {
						type: "object",
						properties: {
							id: { type: "string", description: "Message ID" },
							content: { type: "string", description: "Message content" },
							channel_id: { type: "string", description: "Channel ID" },
							author: {
								type: "object",
								description: "Message author information",
								properties: {
									id: { type: "string", description: "Author user ID" },
									username: { type: "string", description: "Author username" },
									avatar: { type: "string", description: "Author avatar hash" },
									bot: {
										type: "boolean",
										description: "Whether author is a bot",
									},
								},
							},
							timestamp: { type: "string", description: "Message timestamp" },
							edited_timestamp: {
								type: "string",
								description: "Message edited timestamp",
							},
							embeds: { type: "array", description: "Message embeds" },
							attachments: {
								type: "array",
								description: "Message attachments",
							},
							mentions: {
								type: "array",
								description: "User mentions in message",
							},
							mention_roles: {
								type: "array",
								description: "Role mentions in message",
							},
							mention_everyone: {
								type: "boolean",
								description: "Whether message mentions everyone",
							},
						},
					},
				},
				channel_id: { type: "string", description: "Channel ID" },
				total_messages: {
					type: "number",
					description: "Total number of messages retrieved",
				},
				filtered_messages: {
					type: "number",
					description: "Number of messages after filtering",
				},
			},
		},
	},
};
