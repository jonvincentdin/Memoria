/**
 * ============================================================================
 * FILE: src/compat/image.jsx
 * PURPOSE:
 *   Compatibility adapter module for Image (Image), bridging framework imports to React + Vite.
 * ============================================================================
 */
export default function Image({ fill, priority: _priority, unoptimized: _unoptimized, quality: _quality, ...props }) {
    return <img {...props} alt={props.alt || ''} style={fill ? { position: 'absolute', width: '100%', height: '100%', inset: 0, ...props.style } : props.style}/>;
}
