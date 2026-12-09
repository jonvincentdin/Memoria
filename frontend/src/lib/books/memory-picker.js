/**
 * ============================================================================
 * FILE: src/lib/books/memory-picker.js
 * PURPOSE:
 *   Shared Books utility/domain module for Memory Picker (memoryKey, findPickerMemories).
 * ============================================================================
 */
export const memoryKey = (memory) => memory.resourceType + ":" + memory.id;
export function findPickerMemories(memories, options) {
    const terms = options.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return memories.filter(memory => {
        const text = [memory.title, memory.description, ...(memory.tags ?? [])].join(" ").toLocaleLowerCase();
        return (options.type === "ALL" || memory.resourceType === options.type) && (!options.favorites || memory.isFavorite) && (!options.tag || memory.tags?.includes(options.tag)) && (options.archived || !memory.archived) && terms.every(term => text.includes(term));
    }).sort((a, b) => options.sort === "title" ? a.title.localeCompare(b.title) : (Date.parse(b.updatedAt ?? "") || 0) - (Date.parse(a.updatedAt ?? "") || 0) || a.title.localeCompare(b.title));
}
