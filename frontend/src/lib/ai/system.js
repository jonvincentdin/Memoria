// AI keys stay on the Spring server; the bundle only learns which sources are usable.
import { read } from '@/integration/spring';
export const aiStatus = () => read('/api/ai/status');
export async function hasSystemAiConnection() { return (await aiStatus().catch(() => null))?.systemAvailable ?? false; }
