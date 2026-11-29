import type { PersistedDiagramData } from './schema'
import type { DiagramImages } from './svg-v2'
export async function resolveDiagramImages(input: PersistedDiagramData, _ownerId: string): Promise<DiagramImages> {
  const images: DiagramImages = {}
  if ('nodes' in input && input.nodes.some(node => 'imageRef' in node && node.imageRef)) throw new Error('Embedded image export is not available for this diagram yet.')
  return images
}
