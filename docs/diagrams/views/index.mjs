import core from './core.mjs';

export default () => [...core].sort((a, b) => a.plate - b.plate);
