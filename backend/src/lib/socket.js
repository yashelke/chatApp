// // import { Server }   from 'socket.io';

// // import http from 'http';

// // import express from 'express';


// // const app  = express();

// // const server = http.createServer(app);

// // const io = new Server(server, {
// //     cors: {
// //         origin:["http://localhost:5173"]
    
// //     }
// // });


// // io.on("connection",(socket) =>{
// //     console.log("A user connected: ", socket.id);



// //     socket.on("disconnect", () => {
// //         console.log("A user disconnected: ", socket.id);
// //     });


// // });


// // export { io, app, server };


// import { Server } from "socket.io";
// import http from "http";
// import express from "express";

// const app = express();
// const server = http.createServer(app);

// const io = new Server(server, {
//   cors: {
//     origin: ["http://localhost:5173"],
//     credentials: true,
//   },
// });



// io.engine.on("connection_error", (err) => {
//   console.log("Socket connection error:", err.code, err.message);
// });

// // used to store online users
// // Map<userId, Set<socketId>> to support multiple tabs/devices per user.
// const userSocketMap = new Map();

// const emitOnlineUsers = () => {
//   io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
// };

// export function getReceiverSocketId(userId) {
//   const sockets = userSocketMap.get(String(userId));
//   if (!sockets || sockets.size === 0) return null;
//   return Array.from(sockets)[0];
// }

// io.on("connection", (socket) => {
//   console.log("A user connected: ", socket.id);

//   const userId = socket.handshake.query.userId;
//   const normalizedUserId = typeof userId === "string" ? userId : null;

//   if (normalizedUserId) {
//     const sockets = userSocketMap.get(normalizedUserId) || new Set();
//     sockets.add(socket.id);
//     userSocketMap.set(normalizedUserId, sockets);
//     emitOnlineUsers();
//   }

//   socket.on("disconnect", () => {
//     console.log("A user disconnected: ", socket.id);

//     if (normalizedUserId) {
//       const sockets = userSocketMap.get(normalizedUserId);
//       if (sockets) {
//         sockets.delete(socket.id);
//         if (sockets.size === 0) {
//           userSocketMap.delete(normalizedUserId);
//         } else {
//           userSocketMap.set(normalizedUserId, sockets);
//         }
//       }
//       emitOnlineUsers();
//     }
//   });
// });

// export { io, app, server };



import { Server } from "socket.io";
import http from "http";
import express from "express";
import Message from "../models/message.model.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173"],
    credentials: true,
  },
});

// Map<userId, Set<socketId>> for multi-tab/device support.
const userSocketMap = new Map();

export function getReceiverSocketId(userId) {
  const socketIds = userSocketMap.get(String(userId));
  if (!socketIds || socketIds.size === 0) return null;

  return Array.from(socketIds)[0];
}

export function getUserSocketIds(userId) {
  return Array.from(userSocketMap.get(String(userId)) || []);
}

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  const userId = typeof socket.handshake.query.userId === "string"
    ? socket.handshake.query.userId
    : null;

  if (userId) {
    const socketIds = userSocketMap.get(userId) || new Set();
    socketIds.add(socket.id);
    userSocketMap.set(userId, socketIds);
  }

  // io.emit() is used to send events to all the connected clients
  io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));

  socket.on("message:delivered", async ({ messageId } = {}) => {
    if (!userId || !messageId) return;

    try {
      const message = await Message.findById(messageId);
      if (!message) return;

      if (String(message.receiverId) !== String(userId)) return;
      if (message.status === "seen" || message.status === "delivered") return;

      message.status = "delivered";
      message.deliveredAt = new Date();
      await message.save();

      const payload = {
        messageId: String(message._id),
        status: message.status,
        deliveredAt: message.deliveredAt,
        seenAt: message.seenAt,
      };

      getUserSocketIds(message.senderId).forEach((socketId) => {
        io.to(socketId).emit("messageStatusUpdated", payload);
      });

      getUserSocketIds(message.receiverId).forEach((socketId) => {
        io.to(socketId).emit("messageStatusUpdated", payload);
      });
    } catch (error) {
      console.log("Error in message:delivered socket handler", error.message);
    }
  });

  socket.on("message:seen", async ({ messageId } = {}) => {
    if (!userId || !messageId) return;

    try {
      const message = await Message.findById(messageId);
      if (!message) return;

      if (String(message.receiverId) !== String(userId)) return;
      if (message.status === "seen") return;

      const now = new Date();
      message.status = "seen";
      message.seenAt = now;
      if (!message.deliveredAt) {
        message.deliveredAt = now;
      }
      await message.save();

      const payload = {
        messageId: String(message._id),
        status: message.status,
        deliveredAt: message.deliveredAt,
        seenAt: message.seenAt,
      };

      getUserSocketIds(message.senderId).forEach((socketId) => {
        io.to(socketId).emit("messageStatusUpdated", payload);
      });

      getUserSocketIds(message.receiverId).forEach((socketId) => {
        io.to(socketId).emit("messageStatusUpdated", payload);
      });
    } catch (error) {
      console.log("Error in message:seen socket handler", error.message);
    }
  });

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.id);

    if (userId) {
      const socketIds = userSocketMap.get(userId);
      if (socketIds) {
        socketIds.delete(socket.id);

        if (socketIds.size === 0) {
          userSocketMap.delete(userId);
        } else {
          userSocketMap.set(userId, socketIds);
        }
      }
    }

    io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
  });
});

export { io, app, server };