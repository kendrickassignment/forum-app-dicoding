import createServer from './Infrastructures/http/createServer.js';
import container from './Infrastructures/container.js';
import config from './Commons/config.js';

const app = await createServer(container);
export default app.listen(config.app.port, config.app.host);
