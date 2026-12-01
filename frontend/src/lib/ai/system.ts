// AI keys stay on the Spring server; the bundle only learns which sources are usable.
import { read } from '@/integration/spring'

export type AiStatus = { systemAvailable: boolean; personalAvailable: boolean; defaults: Record<'OPENAI' | 'ANTHROPIC' | 'GEMINI', string> }

export const aiStatus = () => read<AiStatus>('/api/ai/status')
export async function hasSystemAiConnection() { return (await aiStatus().catch(() => null))?.systemAvailable ?? false }
