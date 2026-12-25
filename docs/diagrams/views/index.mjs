import core from './core.mjs';

const plates = () => [...core].sort((a, b) => a.plate - b.plate);
export default plates;
