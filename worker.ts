
// @ts-ignore .open-next/worker.js is generated during the build
import handler from "./.open-next/worker.js";

// Forward incoming requests to the OpenNext handler
export default {
  fetch: handler.fetch,
};

// Export the Durable Object class required by OpenNext
export { DOQueueHandler } from "./.open-next/worker.js";
