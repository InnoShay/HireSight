import core from './core.mjs';
import essential from './essential.mjs';
import flows from './flows.mjs';
import tables from './tables.mjs';
import product from './product.mjs';
import setpieces from './setpieces.mjs';

const plates = () => [...core, ...essential, ...flows, ...tables, ...product, ...setpieces()].sort((a, b) => a.plate - b.plate);
export default plates;
