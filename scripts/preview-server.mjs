import { createPreviewServer } from "../src/preview/server.mjs";

const port = Number(process.env.PORT || 4310);
const host = process.env.HOST || "127.0.0.1";

const server = createPreviewServer();

server.listen(port, host, () => {
  console.log(`Preview server running at http://${host}:${port}`);
});
