export async function resolveDiagramImages(input, _ownerId) {
    const images = {};
    if ('nodes' in input && input.nodes.some(node => 'imageRef' in node && node.imageRef))
        throw new Error('Embedded image export is not available for this diagram yet.');
    return images;
}
