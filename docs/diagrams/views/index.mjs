import core from './core.mjs';
import essential from './essential.mjs';
import flows from './flows.mjs';
import tables from './tables.mjs';
import product from './product.mjs';

const plates = () => [...core, ...essential, ...flows, ...tables, ...product].sort((a, b) => a.plate - b.plate);
export default plates;
