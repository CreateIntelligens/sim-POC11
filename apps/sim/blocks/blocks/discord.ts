import type { BlockConfig } from "@/blocks/types";
import { DiscordIcon } from "@/components/icons";
import type { DiscordResponse } from "@/tools/discord/types";

export const DiscordBlock: BlockConfig<DiscordResponse> = {
	type: "discord",
	name: "Discord",
	description: "Interact with Discord",
	longDescription:
		"Connect to Discord to send messages, manage channels, and interact with servers. Automate notifications, community management, and integrate Discord into your workflows.",
	category: "tools",
	bgColor: "#E0E0E0",
	icon: DiscordIcon,
	subBlocks: [
		{
			id: "operation",
			title: "Operation",
			type: "dropdown",
			layout: "full",
			options: [
				{ label: "Send Message", id: "discord_send_message" },
				{ label: "Get Channel Messages", id: "discord_get_messages" },
				{ label: "Get Server Information", id: "discord_get_server" },
				{ label: "Get User Information", id: "discord_get_user" },
			],
			value: () => "discord_send_message",
		},
		{
			id: "botToken",
			title: "Bot Token",
			type: "short-input",
			layout: "full",
			placeholder: "Enter Discord bot token",
			password: true,
			required: true,
		},
		// Server ID input
		{
			id: "serverId",
			title: "Server ID",
			type: "short-input",
			layout: "full",
			placeholder: "Enter Discord server ID",
			condition: {
				field: "operation",
				value: [
					"discord_send_message",
					"discord_get_messages",
					"discord_get_server",
				],
			},
		},
		// Channel ID input
		{
			id: "channelId",
			title: "Channel ID",
			type: "short-input",
			layout: "full",
			placeholder: "Enter Discord channel ID (e.g., 1099045602983161950)",
			condition: {
				field: "operation",
				value: ["discord_send_message", "discord_get_messages"],
			},
		},
		{
			id: "userId",
			title: "User ID",
			type: "short-input",
			layout: "full",
			placeholder: "Enter Discord user ID",
			condition: { field: "operation", value: "discord_get_user" },
		},
		{
			id: "limit",
			title: "Message Limit",
			type: "short-input",
			layout: "half",
			placeholder: "Number of messages (default: 10, max: 100)",
			value: () => "10",
			condition: { field: "operation", value: "discord_get_messages" },
		},
		{
			id: "keyword",
			title: "Keyword Filter",
			type: "short-input",
			layout: "half",
			placeholder: "Filter messages containing keyword (optional)",
			condition: { field: "operation", value: "discord_get_messages" },
		},
		{
			id: "mentionFilter",
			title: "Mention Filter",
			type: "short-input",
			layout: "half",
			placeholder: "Filter messages mentioning user (@username or user ID)",
			condition: { field: "operation", value: "discord_get_messages" },
		},
		{
			id: "excludeBots",
			title: "Exclude Bot Messages",
			type: "toggle",
			layout: "half",
			value: () => true,
			condition: { field: "operation", value: "discord_get_messages" },
		},
		{
			id: "content",
			title: "Message Content",
			type: "long-input",
			layout: "full",
			placeholder: "Leave empty to use previous node's output...",
			condition: { field: "operation", value: "discord_send_message" },
		},
	],
	tools: {
		access: [
			"discord_send_message",
			"discord_get_messages",
			"discord_get_server",
			"discord_get_user",
		],
		config: {
			tool: (params) => {
				switch (params.operation) {
					case "discord_send_message":
						return "discord_send_message";
					case "discord_get_messages":
						return "discord_get_messages";
					case "discord_get_server":
						return "discord_get_server";
					case "discord_get_user":
						return "discord_get_user";
					default:
						return "discord_send_message";
				}
			},
			params: (params) => {
				const commonParams: Record<string, any> = {};

				if (!params.botToken)
					throw new Error("Bot token is required for this operation");
				commonParams.botToken = params.botToken;

				switch (params.operation) {
					case "discord_send_message":
						if (!params.serverId?.trim()) {
							throw new Error("Server ID is required for sending messages");
						}
						if (!params.channelId?.trim()) {
							throw new Error("Channel ID is required for sending messages");
						}
						return {
							...commonParams,
							serverId: params.serverId.trim(),
							channelId: params.channelId.trim(),
							content: params.content || "Hello from SIM! 🤖",
						};
					case "discord_get_messages":
						if (!params.serverId?.trim()) {
							throw new Error("Server ID is required for getting messages");
						}
						if (!params.channelId?.trim()) {
							throw new Error("Channel ID is required for getting messages");
						}
						return {
							...commonParams,
							serverId: params.serverId.trim(),
							channelId: params.channelId.trim(),
							limit: params.limit
								? Math.min(Math.max(1, Number(params.limit)), 100)
								: 10,
							keyword: params.keyword?.trim() || undefined,
							mentionFilter: params.mentionFilter?.trim() || undefined,
							excludeBots: params.excludeBots !== false,
						};
					case "discord_get_server":
						if (!params.serverId?.trim()) {
							throw new Error(
								"Server ID is required for getting server information",
							);
						}
						return {
							...commonParams,
							serverId: params.serverId.trim(),
						};
					case "discord_get_user":
						if (!params.userId?.trim()) {
							throw new Error(
								"User ID is required for getting user information",
							);
						}
						return {
							...commonParams,
							userId: params.userId.trim(),
						};
					default:
						return commonParams;
				}
			},
		},
	},
	inputs: {
		operation: { type: "string", description: "Operation to perform" },
		botToken: { type: "string", description: "Discord bot token" },
		serverId: { type: "string", description: "Discord server identifier" },
		channelId: { type: "string", description: "Discord channel identifier" },
		content: { type: "string", description: "Message content" },
		limit: { type: "number", description: "Message limit" },
		userId: { type: "string", description: "Discord user identifier" },
		keyword: { type: "string", description: "Keyword to filter messages" },
		mentionFilter: { type: "string", description: "User mention to filter" },
		excludeBots: { type: "boolean", description: "Exclude bot messages" },
	},
	outputs: {
		message: { type: "string", description: "Message content" },
		data: { type: "json", description: "Response data" },
	},
};
