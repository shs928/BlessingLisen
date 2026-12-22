export interface OpenAiProviderPreset {
	id: string
	name: string
	baseUrl: string
	model: string
	contextTokens: number
	docsUrl: string
}

/**
 * One-click presets for popular OpenAI-compatible LLM providers (especially Chinese & global endpoints).
 * Picking one populates Base URL, recommended model name, and context size while keeping the user's key editable.
 */
export const OPENAI_PROVIDER_PRESETS: OpenAiProviderPreset[] = [
	{
		id: 'deepseek',
		name: 'DeepSeek',
		baseUrl: 'https://api.deepseek.com/v1',
		model: 'deepseek-chat',
		contextTokens: 65_536,
		docsUrl: 'https://platform.deepseek.com/api_keys',
	},
	{
		id: 'qwen',
		name: '通义千问',
		baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
		model: 'qwen-plus',
		contextTokens: 131_072,
		docsUrl: 'https://bailian.console.aliyun.com/',
	},
	{
		id: 'zhipu',
		name: '智谱 GLM',
		baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
		model: 'glm-4-flash',
		contextTokens: 131_072,
		docsUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
	},
	{
		id: 'moonshot',
		name: 'Kimi',
		baseUrl: 'https://api.moonshot.cn/v1',
		model: 'moonshot-v1-auto',
		contextTokens: 131_072,
		docsUrl: 'https://platform.moonshot.cn/console/api-keys',
	},
	{
		id: 'siliconflow',
		name: '硅基流动',
		baseUrl: 'https://api.siliconflow.cn/v1',
		model: 'Qwen/Qwen2.5-72B-Instruct',
		contextTokens: 32_768,
		docsUrl: 'https://cloud.siliconflow.cn/account/ak',
	},
	{
		id: 'openrouter',
		name: 'OpenRouter',
		baseUrl: 'https://openrouter.ai/api/v1',
		model: 'anthropic/claude-sonnet-4',
		contextTokens: 131_072,
		docsUrl: 'https://openrouter.ai/keys',
	},
	{
		id: 'openai',
		name: 'OpenAI',
		baseUrl: 'https://api.openai.com/v1',
		model: 'gpt-4o-mini',
		contextTokens: 128_000,
		docsUrl: 'https://platform.openai.com/api-keys',
	},
]
