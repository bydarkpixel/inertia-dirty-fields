/** A tiny stand-in for a Laravel app: one user, one page for Vue and one for React. */
export function inertiaServer() {
    const user = { name: 'Ada Lovelace', email: 'ada@example.com', address: { city: 'London', zip: 'N1' } };
    let received = null;

    function createPage(adapter, errors = {}) {
        return { component: 'EditUser', props: { user, received, errors }, url: `/${adapter}`, version: '1' };
    }

    async function handle(request, response, next) {
        const [, adapter] = request.url.match(/^\/(vue|react)$/) ?? [];

        if (!adapter) {
            next();

            return;
        }

        if (request.method === 'GET' && !request.headers['x-inertia']) {
            const html = await this.transformIndexHtml(request.url, renderHtml(adapter, createPage(adapter)));

            response.setHeader('content-type', 'text/html').end(html);

            return;
        }

        let errors = {};

        if (request.method === 'PATCH') {
            received = JSON.parse(await readBody(request));
            errors = received.name === '' ? { name: 'The name is required.' } : {};

            if (!errors.name) {
                Object.assign(user, received);
            }
        }

        response.setHeader('content-type', 'application/json').setHeader('x-inertia', 'true');
        response.end(JSON.stringify(createPage(adapter, errors)));
    }

    return {
        name: 'inertia-server',
        configureServer(server) {
            server.middlewares.use((request, response, next) => {
                handle.call(server, request, response, next).catch(next);
            });
        },
    };
}

function renderHtml(adapter, page) {
    const json = JSON.stringify(page).replaceAll('<', '\\u003c');

    return `<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>inertia-dirty-fields: ${adapter}</title>
        <link rel="stylesheet" href="/style.css" />
    </head>
    <body>
        <script data-page="app" type="application/json">${json}</script>
        <div id="app"></div>
        <script type="module" src="/main-${adapter}.js"></script>
    </body>
</html>`;
}

async function readBody(request) {
    const chunks = [];

    for await (const chunk of request) {
        chunks.push(chunk);
    }

    return Buffer.concat(chunks).toString();
}
