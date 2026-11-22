// Keep a rejected asynchronous handler local to its request, including late failures.
export function protectRequest(handler, onError = console.error) {
  return (request, response) => {
    Promise.resolve().then(() => handler(request, response)).catch(error => {
      onError(error);
      if (response.destroyed || response.writableEnded) return;
      if (response.headersSent) {
        response.destroy();
        return;
      }
      response.writeHead(500, { "content-type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ error: "Internal server error" }));
    });
  };
}
