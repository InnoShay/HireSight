import core from './core.mjs';
import essential from './essential.mjs';
import flows from './flows.mjs';

const plates = () => [...core, ...essential, ...flows].sort((a, b) => a.plate - b.plate);
export default plates;
