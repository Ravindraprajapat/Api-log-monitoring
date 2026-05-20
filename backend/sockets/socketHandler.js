export const setupSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('subscribe', (apiId) => {
      socket.join(`api_${apiId}`);
    });

    socket.on('unsubscribe', (apiId) => {
      socket.leave(`api_${apiId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });
};
